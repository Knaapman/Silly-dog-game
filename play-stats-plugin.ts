import type { Plugin } from 'vite';
import { mkdirSync, renameSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { statsFolder } from './scripts/play-stats-github.mjs';
import { playStatsSync } from './play-stats-sync';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { BUILD, STATS_PATH, labels, events } from './src/game/playStatsSchema';

const maxBody = 48 * 1024;
const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 1e10;
const triplet = (n: unknown) => Array.isArray(n) && n.length === 3 && n.every(count);
const keys = (value: unknown, fields: string[]) =>
  !!value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).length === fields.length &&
  fields.every((f) => Object.hasOwn(value, f));

// Reject unknown fields and free text. The server never accepts filenames, paths,
// coordinates, machine details, usernames, sessions or a client-chosen revision.
export function snapshot(body: string) {
  const value = JSON.parse(body);
  if (keys(value, ['clear']) && value.clear === true) return null;
  if (
    !keys(value, ['version', 'build', 'activities']) ||
    value.version !== 1 ||
    value.build !== BUILD ||
    !Array.isArray(value.activities) ||
    !value.activities.length ||
    value.activities.length > labels.size
  )
    throw Error();
  const seen = new Set<string>();
  for (const a of value.activities) {
    if (
      !keys(a, ['key', 'counts', 'retries', 'checkpoints']) ||
      !labels.has(a.key) ||
      seen.has(a.key) ||
      !triplet(a.retries) ||
      !triplet(a.checkpoints) ||
      !a.counts ||
      typeof a.counts !== 'object' ||
      Array.isArray(a.counts)
    )
      throw Error();
    seen.add(a.key);
    if (Object.keys(a.counts).some((k) => !events.some((e) => e === k) || !count(a.counts[k]))) throw Error();
  }
  return JSON.stringify(value, null, 2);
}
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
export function playStatsPlugin(): Plugin {
  return {
    name: 'silly-park-local-totals',
    configurePreviewServer(server) {
      const folder = statsFolder();
      const sync = playStatsSync(folder, server.config.root);
      server.httpServer?.once('close', sync.stop);
      const output = resolve(server.config.root, server.config.build.outDir);
      const file = resolve(folder, 'speeloverzicht.json');
      let last: string | undefined;
      server.middlewares.use((req, res, next) => {
        if (req.url !== STATS_PATH) return next();
        const end = (code: number) => {
          res.statusCode = code;
          if (code === 204) res.setHeader('X-Play-Sync', sync.state());
          res.setHeader('Cache-Control', 'no-store');
          res.end();
        };
        const { host, origin } = req.headers;
        const port = req.socket.localPort;
        if (req.method !== 'POST') return end(405);
        if (
          !loopback.has(req.socket.remoteAddress ?? '') ||
          ![`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`].includes(host ?? '') ||
          origin !== 'http://' + host
        )
          return end(403);
        if (req.headers['content-type'] !== 'application/json') return end(415);
        if (Number(req.headers['content-length']) > maxBody) return end(413);
        const chunks: Buffer[] = [];
        let size = 0;
        req.on('data', (chunk: Buffer) => {
          if (size > maxBody) return;
          size += chunk.length;
          if (size > maxBody) return end(413);
          chunks.push(chunk);
        });
        req.on('end', () => {
          if (size > maxBody) return;
          let body;
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const control = JSON.parse(raw);
            if (keys(control, ['status']) && control.status === true) return end(204);
            if (keys(control, ['flush']) && control.flush === true) {
              sync.flush();
              return end(204);
            }
            if (keys(control, ['paused']) && typeof control.paused === 'boolean') {
              sync.pause(control.paused);
              return end(204);
            }
            body = snapshot(raw);
          } catch {
            return end(400);
          }
          try {
            mkdirSync(folder, { recursive: true, mode: 0o700 });
            const rel = relative(realpathSync(output), realpathSync(folder));
            if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep)) return end(403);
            if (body === null) {
              rmSync(file, { force: true });
              last = undefined;
            } else if (last !== body) {
              const temp = file + '.' + process.pid + '.tmp';
              writeFileSync(temp, body, { mode: 0o600, flag: 'wx' });
              try {
                renameSync(temp, file);
              } finally {
                rmSync(temp, { force: true });
              }
              last = body;
            }
            sync.update(body);
            end(204);
          } catch {
            end(500);
          }
        });
      });
    }
  };
}
