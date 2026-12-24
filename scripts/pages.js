// Puts the toolkit's bar on every tool's pages, and lists the modules that each one needs. There is no other build step.
//   npm run pages            after changing public/toolkit/tools.js, or what a page's JavaScript imports
//   npm run pages -- --check only says which pages are out of date, as the tests do
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TOOLS } from '../public/toolkit/tools.js';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const RESERVED = ['kit', 'toolkit'];
const read = (name) => (existsSync(join(PUBLIC, name)) ? readFileSync(join(PUBLIC, name), 'utf8').replaceAll('\r\n', '\n') : '');

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export function bar(tools, current) {
  const link = (href, name, isCurrent) => `<a href="${href}"${isCurrent ? ' aria-current="page"' : ''}>${escape(name)}</a>`;
  return `<nav class="toolkit-bar" aria-label="Toolkit">${link('/', 'Toolkit', false)}${tools.map(({ id, name }) => link(`/${id}/`, name, id === current)).join('')}</nav>`;
}

const IMPORT = /^\s*(?:import|export)\b[^'"`;]*?from\s*'(\.[^']+)'|^\s*import\s*'(\.[^']+)'/gm;

/** Every module that one needs, itself left out. A browser only finds them a layer at a time, so a page lists them. */
export function modulesOf(start, readFile = read) {
  const found = new Set([start]);
  for (const name of found) {
    for (const [, from, alone] of readFile(name).matchAll(IMPORT)) found.add(posix.join(posix.dirname(name), from ?? alone));
  }
  found.delete(start);
  return [...found];
}

/** A tool's page with its bar and its list of modules, in place of any that it has. */
export function finish(html, id, tools, readFile = read) {
  const start = /<script type="module"[^>]* src="\/([^"]+)"/.exec(html)?.[1];
  const head = ['  <link rel="stylesheet" href="/toolkit/bar.css">\n', ...(start ? modulesOf(start, readFile) : []).map((name) => `  <link rel="modulepreload" href="/${name}">\n`)].join('');
  const page = html.replace(/^ *<link rel="(?:modulepreload" href="[^"]*|stylesheet" href="\/toolkit\/bar\.css)">\n/gm, '').replace(/\n *<nav class="toolkit-bar".*?<\/nav>/s, '')
    .replace('</head>', () => `${head}</head>`).replace(/<body[^>]*>/, (body) => `${body}\n  ${bar(tools, id)}`);
  if (!page.includes('/toolkit/bar.css') || !page.includes('class="toolkit-bar"')) throw new Error(`A page of ${id} has no <head> or <body> to put the bar in.`);
  return page;
}

export function checkTools(tools) {
  const ids = tools.map(({ id }) => id);
  for (const id of ids) {
    if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`“${id}” can’t be an id. Use lower case letters, numbers and hyphens.`);
    if (RESERVED.includes(id)) throw new Error(`“${id}” is the toolkit’s own folder, so a tool can’t use it.`);
    if (ids.indexOf(id) !== ids.lastIndexOf(id)) throw new Error(`Two tools have the id “${id}”.`);
  }
}

/** The pages that aren't as they should be, as [file, what it should hold]. */
export function outOfDate() {
  checkTools(TOOLS);
  return TOOLS.flatMap(({ id }) => readdirSync(join(PUBLIC, id), { recursive: true }).filter((name) => name.endsWith('.html'))
    .map((name) => `${id}/${name.replaceAll('\\', '/')}`).map((name) => [name, finish(read(name), id, TOOLS)]).filter(([name, wanted]) => wanted !== read(name)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const pages = outOfDate();
    const isCheck = process.argv.includes('--check');
    if (!isCheck) for (const [name, wanted] of pages) writeFileSync(join(PUBLIC, name), wanted);
    console.log(pages.length ? `${isCheck ? 'Out of date' : 'Updated'}: ${pages.map(([name]) => name).join(', ')}` : 'Already up to date.');
    if (isCheck && pages.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
