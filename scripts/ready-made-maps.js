// Writes public/one-shot/ready-made-maps.js, the maps for each setting, from the map files in ready-made-maps/.
// They are called <setting>-<number>.json, and become one script so that the page has them without waiting.
//   npm run ready-made-maps
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { groupBy } from '../public/one-shot/generator/tables.js';

const FOLDER = new URL('../ready-made-maps/', import.meta.url);
export const READY_MADE = new URL('../public/one-shot/ready-made-maps.js', import.meta.url);

export function script() {
  const maps = groupBy(readdirSync(FOLDER).filter((name) => /-\d+\.json$/.test(name)).sort(), (name) => name.replace(/-\d+\.json$/, ''));
  const lines = Object.entries(maps).map(([setting, names]) => `  '${setting}': [\n${names.map((name) => `    ${readFileSync(new URL(name, FOLDER), 'utf8').trim()},\n`).join('')}  ],\n`);
  return `// Map files for each setting, by its id. Made by \`npm run ready-made-maps\` from ready-made-maps/, so don't change it here.\nexport const READY_MADE = {\n${lines.join('')}};\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(READY_MADE, script());
