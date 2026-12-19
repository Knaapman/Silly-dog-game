import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { publish, readLink } from './scripts/play-stats-github.mjs';
import type { SyncState } from './src/game/playStatsSchema';

// The browser replays its latest validated totals when the game starts. A clear
// needs a separate durable marker because it removes the totals themselves.
export function playStatsSync(folder: string, root: string, send = publish) {
  const link = readLink(folder, root);
  const marker = resolve(folder, 'github-clear.json');
  let clearing = false;
  let paused = false;
  let stopped = false;
  let running = false;
  let latest: string | undefined;
  let confirmed: string | null | undefined;
  let nextAttempt = 0;
  let lastWrite = 0;
  let retry = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (link && existsSync(marker)) {
    try { clearing = readFileSync(marker, 'utf8') === link.id; }
    catch { stopped = true; }
  }

  function state(): SyncState {
    if (!link) return 'local';
    if (paused && !clearing) return confirmed === null ? 'cleared' : 'paused';
    if (stopped || retry) return 'blocked';
    if (clearing) return 'clearing';
    if (latest !== confirmed && latest !== undefined) return 'pending';
    if (confirmed === null) return 'cleared';
    return confirmed === undefined ? 'linked' : 'synced';
  }

  function target() {
    if (clearing) return null;
    if (!paused && latest !== confirmed) return latest;
  }

  function schedule() {
    clearTimeout(timer);
    if (!link || stopped || running || target() === undefined) return;
    timer = setTimeout(upload, Math.max(0, nextAttempt - Date.now()));
    timer.unref();
  }

  async function upload() {
    const body = target();
    if (stopped || running || body === undefined) return;
    running = true;
    const current = () => !stopped && target() === body && readLink(folder, root)?.id === link.id;
    try {
      if (!current()) throw Error();
      const result = await send(link, body, current);
      if (!result) return;
      if (body === null) {
        rmSync(marker, { force: true });
        clearing = false;
      }
      // A newer batch, pause or clear may have arrived during either GitHub call.
      if (body === null || current()) confirmed = body;
      retry = 0;
      if (result === 'written') lastWrite = Date.now();
      nextAttempt = result === 'written' && body !== null && !clearing ? lastWrite + 300_000 : 0;
    } catch {
      if (clearing && body !== null) nextAttempt = 0;
      else {
        retry = Math.min(900_000, retry ? retry * 2 : 60_000);
        nextAttempt = Date.now() + retry;
      }
    } finally {
      running = false;
      schedule();
    }
  }

  schedule();
  return {
    state,
    update(body: string | null) {
      if (!link) return;
      if (body === null) {
        latest = undefined;
        clearing = true;
        retry = nextAttempt = 0;
        writeFileSync(marker, link.id, { mode: 0o600 });
      } else if (!paused) latest = body;
      schedule();
    },
    flush() {
      // A departing player needn't leave the server running another five minutes.
      // Keep at least 30 seconds between writes. Never bypass an offline backoff.
      if (!retry && !paused && !clearing) {
        nextAttempt = Math.min(nextAttempt, lastWrite + 30_000);
        schedule();
      }
    },
    pause(value: boolean) {
      paused = value;
      if (paused) latest = undefined;
      schedule();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    }
  };
}
