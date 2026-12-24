// Copies the NPC maker from the Rapid NPC Maker project into public/npcs/, replacing what is there.
//   npm run update-npcs                 looks for rapid_npc_maker beside this project
//   npm run update-npcs -- ../elsewhere uses that folder
import { cpSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const target = join(root, 'public', 'npcs');

/** Beside this folder or any above it, as a git worktree sits inside the project it belongs to. */
function findProject() {
  for (let folder = resolve(root); folder !== dirname(folder); folder = dirname(folder)) {
    const project = join(dirname(folder), 'rapid_npc_maker');
    if (existsSync(project)) return project;
  }
  return null;
}

const project = process.argv[2] ? resolve(process.argv[2]) : findProject();
const source = project && join(project, 'public', 'npcs');
if (!source || !existsSync(join(source, 'npc.js'))) {
  console.error('Couldn’t find the NPC maker. Say where it is: npm run update-npcs -- path/to/rapid_npc_maker');
  process.exit(1);
}

const list = (folder) => (existsSync(folder) ? readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => relative(folder, join(f.parentPath, f.name))) : []);
const text = (folder, name) => (existsSync(join(folder, name)) ? readFileSync(join(folder, name), 'utf8').replaceAll('\r\n', '\n') : null);
const changed = [...new Set([...list(source), ...list(target)])].filter((name) => text(source, name) !== text(target, name));
for (const name of changed) {
  if (existsSync(join(source, name))) cpSync(join(source, name), join(target, name));
  else rmSync(join(target, name));
}
console.log(changed.length ? `Updated from ${project}: ${changed.join(', ')}.` : 'Already up to date.');
