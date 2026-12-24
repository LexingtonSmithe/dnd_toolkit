// Copies every tool in public/toolkit/tools.js from its own project into public/<id>/, replacing what is there, and
// puts the toolkit's bar on its pages. Nothing in the projects is changed.
//   npm run update-tools   copies what has changed
//   npm run check-tools    only says what would change, and fails if anything would
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TOOLS } from '../public/toolkit/tools.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const KIT_FROM = 'rapid_one_shot_maker'; // the front page has the same look as the tools
const RESERVED = ['kit', 'toolkit'];
const TEXT = /\.(html|js|css|svg|txt|json)$/;
const SKIP = ['_headers']; // for a whole site, so the toolkit has its own

/** Beside this folder or any above it, as a git worktree sits inside the project it belongs to. */
function findProject(name) {
  for (let folder = resolve(ROOT); folder !== dirname(folder); folder = dirname(folder)) {
    const project = join(dirname(folder), name);
    if (existsSync(project)) return project;
  }
  return null;
}

const list = (folder) => (existsSync(folder)
  ? readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => relative(folder, join(f.parentPath ?? f.path, f.name)).replaceAll('\\', '/'))
  : []);

/** A folder's files, as { name: contents }. */
const readAll = (folder) => new Map(list(folder).map((name) => {
  const body = readFileSync(join(folder, name));
  return [name, TEXT.test(name) ? Buffer.from(body.toString('utf8').replaceAll('\r\n', '\n')) : body];
}));

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export function bar(tools, current) {
  const link = (href, name, isCurrent) => `<a href="${href}"${isCurrent ? ' aria-current="page"' : ''}>${escape(name)}</a>`;
  return `<nav class="toolkit-bar" aria-label="Toolkit">${link('/', 'Toolkit', false)}${tools.map(({ id, name }) => link(`/${id}/`, name, id === current)).join('')}</nav>`;
}

/** Moves a page from the top of its own site to /<id>/, and adds the bar. */
export function adaptPage(html, id, tools) {
  const moved = html.replace(/\b(href|src|action)="\/(?!\/)/g, `$1="/${id}/`);
  const page = moved.replace('</head>', '  <link rel="stylesheet" href="/toolkit/bar.css">\n</head>').replace(/<body[^>]*>/, (body) => `${body}\n  ${bar(tools, id)}`);
  if (!page.includes('/toolkit/bar.css') || !page.includes('class="toolkit-bar"')) throw new Error(`A page of ${id} has no <head> or <body> to put the bar in.`);
  return page;
}

/** A tool's files, ready for /<id>/. */
export function adapt(files, tool, tools) {
  const adapted = new Map([...files].filter(([name]) => !SKIP.includes(name)));
  for (const [name, from, to] of tool.replace ?? []) {
    const parts = adapted.get(name)?.toString('utf8').split(from) ?? [];
    // Its project has moved on, so somebody has to look at whether the change is still needed.
    if (parts.length !== 2) throw new Error(`${tool.id}: expected to find this once in ${name}, but found it ${Math.max(parts.length - 1, 0)} times: ${from}`);
    adapted.set(name, Buffer.from(parts.join(to)));
  }
  for (const [name, body] of adapted) if (name.endsWith('.html')) adapted.set(name, Buffer.from(adaptPage(body.toString('utf8'), tool.id, tools)));
  return adapted;
}

export function checkTools(tools) {
  const ids = tools.map(({ id }) => id);
  for (const id of ids) {
    if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`“${id}” can’t be an id. Use lower case letters, numbers and hyphens.`);
    if (RESERVED.includes(id)) throw new Error(`“${id}” is the toolkit’s own folder, so a tool can’t use it.`);
    if (ids.indexOf(id) !== ids.lastIndexOf(id)) throw new Error(`Two tools have the id “${id}”.`);
  }
}

function source(name, folder, needs) {
  const project = findProject(name);
  if (!project || !existsSync(join(project, folder, needs))) throw new Error(`Couldn’t find ${folder}/${needs} in a project called ${name} beside this one.`);
  return readAll(join(project, folder));
}

/** What should be in each folder of public/. All of it is read before anything is written, so a mistake changes nothing. */
function plan() {
  checkTools(TOOLS);
  return new Map([
    ['kit', source(KIT_FROM, 'public/kit', 'kit.js')],
    ...TOOLS.map((tool) => [tool.id, adapt(source(tool.project, 'public', 'index.html'), tool, TOOLS)]),
  ]);
}

function run(onlyCheck) {
  let isChanged = false;
  for (const [id, wanted] of plan()) {
    const target = join(ROOT, 'public', id);
    const now = readAll(target);
    const changed = [...new Set([...wanted.keys(), ...now.keys()])].filter((name) => !wanted.has(name) || !now.get(name)?.equals(wanted.get(name)));
    if (!changed.length) continue;
    isChanged = true;
    if (!onlyCheck) {
      for (const name of changed) {
        const file = join(target, name);
        if (!wanted.has(name)) rmSync(file);
        else {
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, wanted.get(name));
        }
      }
    }
    console.log(`${id}: ${changed.length > 6 ? `${changed.length} files` : changed.join(', ')}`);
  }
  const known = [...RESERVED, ...TOOLS.map(({ id }) => id)];
  const extra = readdirSync(join(ROOT, 'public'), { withFileTypes: true }).filter((f) => f.isDirectory() && !known.includes(f.name));
  if (extra.length) console.log(`Not a tool any more, so delete if unwanted: ${extra.map(({ name }) => `public/${name}`).join(', ')}`);
  if (!isChanged) console.log('Already up to date.');
  else if (onlyCheck) {
    console.log('Run npm run update-tools to copy these.');
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    run(process.argv.includes('--check'));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
