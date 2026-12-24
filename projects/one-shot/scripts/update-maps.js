// Copies the map maker from the Rapid Map Maker project into public/maps/, replacing what is there.
// Also the parts of its toolbox that read and draw a map, into public/toolbox/, for maps saved there.
//   npm run update-maps                 looks for rapid_map_maker beside this project
//   npm run update-maps -- ../elsewhere uses that folder
import { cpSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const DRAWING = ['draw.js', 'floor.js', 'map-file.js', 'things.js'];

/** Beside this folder or any above it, as a git worktree sits inside the project it belongs to. */
function findProject() {
  for (let folder = resolve(root); folder !== dirname(folder); folder = dirname(folder)) {
    const project = join(dirname(folder), 'rapid_map_maker');
    if (existsSync(project)) return project;
  }
  return null;
}

const project = process.argv[2] ? resolve(process.argv[2]) : findProject();
if (!project || !existsSync(join(project, 'public', 'maps', 'panel.js'))) {
  console.error('Couldn’t find the map maker. Say where it is: npm run update-maps -- path/to/rapid_map_maker');
  process.exit(1);
}

const list = (folder) => (existsSync(folder) ? readdirSync(folder) : []);
const text = (folder, name) => (existsSync(join(folder, name)) ? readFileSync(join(folder, name), 'utf8').replaceAll('\r\n', '\n') : null);
const changed = ['maps', 'toolbox'].flatMap((folder) => {
  const [source, target] = [join(project, 'public', folder), join(root, 'public', folder)];
  const wanted = folder === 'toolbox' ? DRAWING : list(source);
  const different = [...new Set([...wanted, ...list(target)])].filter((name) => !wanted.includes(name) || text(source, name) !== text(target, name));
  for (const name of different) {
    if (wanted.includes(name)) cpSync(join(source, name), join(target, name));
    else rmSync(join(target, name));
  }
  return different.map((name) => `${folder}/${name}`);
});
console.log(changed.length ? `Updated from ${project}: ${changed.join(', ')}.` : 'Already up to date.');
