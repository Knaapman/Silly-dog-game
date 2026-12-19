import { mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { configPath, statsFolder, inspectRepo, readLink } from './play-stats-github.mjs';

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const folder = statsFolder();
const file = configPath(folder);
const linked = readLink(folder, root);
if (process.argv[2] === '--off') {
  if (linked) rmSync(file);
  console.log('Geen koppeling meer voor deze spelmap. Bestaande tellingen blijven staan.');
} else {
  try {
    const { id, name } = await inspectRepo();
    if (linked?.id !== id || linked?.name !== name) {
      mkdirSync(folder, { recursive: true, mode: 0o700 });
      writeFileSync(file, JSON.stringify({ root, id, name }), { flag: 'wx', mode: 0o600 });
    }
    console.log('Gekoppeld aan de privéopslag ' + name + '. Start het spel opnieuw met play.bat.');
    console.log('Alleen gezamenlijke tellingen worden gedeeld. Stoppen kan via Esc > Speeloverzicht.');
  } catch (error) {
    console.error(error.code === 'EEXIST'
      ? 'Er bestaat al een andere koppeling. Ontkoppel eerst vanuit de vorige spelmap.'
      : 'Koppelen mislukt. Controleer GitHub CLI, je aanmelding en je eigen privérepository Silly-Park-Playstats met een main-branch.');
    process.exitCode = 1;
  }
}
