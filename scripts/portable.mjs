// Bundle the regular Vite output for double-clicking on a computer with no server.
// This file must be self-contained. Fail the build when a new asset format or chunk
// needs special handling, rather than silently shipping a partly working game.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';

const [, , source = 'dist', target = 'build/Silly-Park.html'] = process.argv;
const read = (file) => readFileSync(file, 'utf8');
const readAsset = (path) => readFileSync(join(source, path));
const data = (mime, path) => 'data:' + mime + ';base64,' + readAsset(path).toString('base64');
const assets = readdirSync(join(source, 'assets'));
const entry = (ext) => {
  const files = assets.filter((f) => extname(f) === ext);
  if (files.length !== 1) throw Error('Expected exactly one ' + ext + ' entry in ' + source);
  return readAsset('assets/' + files[0]).toString('utf8');
};

let css = entry('.css');
const js = entry('.js').replace(/<\/script/gi, '<\\/script');
const types = { '.woff': 'font/woff', '.woff2': 'font/woff2', '.webp': 'image/webp' };
for (const name of assets) {
  const ext = extname(name);
  if (ext === '.js' || ext === '.css') continue;
  const mime = types[ext];
  if (!mime || !css.includes('./' + name)) throw Error('Unexpected game asset: ' + name);
  css = css.replaceAll('./' + name, () => data(mime, 'assets/' + name));
}
if (/url\(\s*["']?(?!data:)[^"')\s]/i.test(css)) throw Error('External stylesheet dependency');

// Keep notices inside the download. These three packages omit the license file
// from npm, so the text from the corresponding upstream repository is checked in.
const fallback = {
  '@react-three/fiber': 'react-three-fiber',
  '@react-three/rapier': 'react-three-rapier',
  '@dimforge/rapier3d-compat': 'rapier.js'
};
const notices = [];
for (const [dir, pkg] of Object.entries(JSON.parse(read('package-lock.json')).packages)) {
  const name = dir.split('node_modules/').pop();
  if (!dir || pkg.dev || pkg.optional || name.startsWith('@types/') || ['csstype', 'draco3d'].includes(name)) continue;
  const file = fallback[name] ? 'scripts/licenses/' + fallback[name] + '.txt' : join(dir, 'LICENSE');
  notices.push(name + ' ' + pkg.version + '\n' + read(file));
}
const credits = notices.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;');
// Optional per-installation setting. Published updates always keep progress.
const restart = process.env.SILLY_PARK_RESTART;
if (restart && !/^[0-9]{8}$/.test(restart)) throw Error('Expected YYYYMMDD for SILLY_PARK_RESTART');
const html = read(join(source, 'index.html'))
  .replace('<html ', restart ? `<html data-start-over="${restart}" ` : '<html ')
  .replace(/^\s*<(?:link\b[^>]*>|script\b[^>]*><\/script>)/gm, '')
  .replace('</head>', () => '<link rel="icon" href="' + data('image/svg+xml', 'icons/icon.svg') + '">\n<style>' + css + '</style></head>')
  .replace('</body>', () => '<pre hidden id="licenses">' + credits + '</pre>\n<script type="module">' + js + '</script></body>');
if (!html.includes('<div id="root">') || html.includes('src="./assets/')) throw Error('Unexpected Vite entry page');
if (restart && !html.includes('data-start-over="' + restart + '"')) throw Error('Missing start setting');
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, html);
console.log('Portable game: ' + target + ' (' + Buffer.byteLength(html) + ' bytes)');
