// Puts the toolkit's rail and foot on every page, and lists the modules that each one needs. There is no other build step.
//   npm run pages            after changing public/toolkit/tools.js, or what a page's JavaScript imports
//   npm run pages -- --check only says which pages are out of date, as the tests do
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PLANNED, TOOLS } from '../public/toolkit/tools.js';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const RESERVED = ['kit', 'toolkit', 'soon'];
const read = (name) => (existsSync(join(PUBLIC, name)) ? readFileSync(join(PUBLIC, name), 'utf8').replaceAll('\r\n', '\n') : '');

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** The rail: every tool under its kind, with those still to come after them, dark mode, and what is saved. `current` is the tool whose page it is for, if it is for one. */
export function rail(tools, current, { hasBox = false } = {}) {
  const here = (isCurrent) => (isCurrent ? ' aria-current="page"' : '');
  const link = ({ id, name }) => `<li><a href="/${id}/"${here(id === current)}><img src="/${id}/favicon.svg" alt="">${escape(name)}</a></li>`;
  const soon = ({ id, name }) => `<li><a class="planned" href="/soon/?for=${id}"><img src="/soon/icons/${id}.svg" alt="">${escape(name)} <i>Soon</i></a></li>`;
  const kinds = [...new Set(tools.map(({ kind }) => kind))];
  const now = tools.find(({ id }) => id === current);
  const count = '<span>Saved <span id="saved-count">0</span></span>';
  return [
    `<nav class="rail${now ? '' : ' rail-home'}" aria-label="Toolkit">`,
    `  <a class="brand" href="/"${now ? '' : ' aria-label="DnD Toolkit"'}><img src="/favicon.svg" alt=""><span>DnD Toolkit</span></a>`,
    `  <button type="button" id="tools-button" aria-expanded="false" aria-controls="tools-menu">${now ? `<span class="visually-hidden">Tools, now on </span>${escape(now.name)}` : 'Tools'}</button>`,
    '  <div id="tools-menu">',
    ...kinds.flatMap((kind) => [
      `    <p class="rail-kind" aria-hidden="true">${escape(kind)}</p>`,
      `    <ul aria-label="${escape(kind)}">${[...tools.filter((tool) => tool.kind === kind).map(link), ...PLANNED.filter((tool) => tool.kind === kind).map(soon)].join('')}</ul>`,
    ]),
    '    <button type="button" id="mode" aria-keyshortcuts="m"><span><span id="other-mode">Dark</span> <u>m</u>ode</span></button>',
    '  </div>',
    ...(!now ? [`  <a id="saved-button" href="/#saved">${count}</a>`]
      : hasBox ? [`  <button type="button" id="saved-button" aria-haspopup="dialog">${count}</button>`]
        : [
          `  <button type="button" id="saved-button" aria-expanded="false" aria-controls="saved">${count}</button>`,
          '  <section id="saved" aria-labelledby="saved-title">',
          `    <h2 id="saved-title">Saved ${escape(now.plural)}</h2>`,
          '    <ul id="saved-list"></ul>',
          '    <a class="rail-all" href="/#saved">Everything you’ve saved</a>',
          '  </section>',
        ]),
    '</nav>',
  ].map((line) => `  ${line}
`).join('');
}

const KEEP = `      <div class="keep">
        <p><b>What you save stays in this browser.</b> Back it up to keep it safe, or to move it to another one.</p>
        <p><button type="button" id="backup" class="bracketed">Back up</button><button type="button" id="restore" class="bracketed">Restore</button></p>
        <input type="file" id="backup-file" accept=".json,application/json" aria-label="Backup file" hidden>
      </div>
`;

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

/** A page with its rail, its foot and its list of modules, in place of any that it has. The front page and the one for tools still to come have no `id`. */
export function finish(html, id, tools, readFile = read) {
  const start = /<script type="module"[^>]* src="\/((?!toolkit\/rail\.js)[^"]+)"/.exec(html)?.[1];
  const modules = [...new Set([start, 'toolkit/rail.js'].filter(Boolean).flatMap((name) => modulesOf(name, readFile)))];
  const head = ['  <link rel="stylesheet" href="/toolkit/rail.css">\n', '  <script type="module" blocking="render" src="/toolkit/rail.js"></script>\n',
    ...modules.map((name) => `  <link rel="modulepreload" href="/${name}">\n`)].join('');
  const page = html.replace(/^ *<(?:link rel="(?:modulepreload" href="[^"]*|stylesheet" href="\/toolkit\/rail\.css)"|script type="module" blocking="render" src="\/toolkit\/rail\.js"><\/script)>\n/gm, '')
    .replace(/^ *<nav class="rail.*?<\/nav>\n/ms, '').replace(/^ *<div class="keep">.*?<\/div>\n/ms, '')
    .replace('</head>', () => `${head}</head>`)
    .replace(/<body[^>]*>\n?/, (body) => `${body.trimEnd()}\n${rail(tools, id, { hasBox: html.includes('<dialog id="saved"') })}`)
    .replace(/<footer>\n/, (foot) => `${foot}${KEEP}`); // the map maker fills the window, so it has none
  if (!page.includes('/toolkit/rail.css') || !page.includes('class="rail')) throw new Error(`${id ? `A page of ${id}` : 'A page of the toolkit’s own'} has no <head> or <body> to put the rail in.`);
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
  const pages = TOOLS.flatMap(({ id }) => readdirSync(join(PUBLIC, id), { recursive: true }).filter((name) => name.endsWith('.html'))
    .map((name) => [`${id}/${name.replaceAll('\\', '/')}`, id]));
  return [['index.html', null], ['soon/index.html', null], ...pages].map(([name, id]) => [name, finish(read(name), id, TOOLS)]).filter(([name, wanted]) => wanted !== read(name));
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
