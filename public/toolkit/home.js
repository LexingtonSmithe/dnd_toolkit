// The front page: every tool, and everything that has been saved in any of them. The tools share one address, so this
// page can read what they keep in the browser. It never changes any of it.
import { countSaved, el, recall, say, setupShortcuts } from '../kit/kit.js';
import { TOOLS } from './tools.js';

const text = (value) => (typeof value === 'string' ? value : '');
const icon = (tool) => el('img', { src: `/${tool.id}/favicon.svg`, alt: '' });

function drawTools() {
  const kinds = [...new Set(TOOLS.map(({ kind }) => kind))];
  document.getElementById('tools').replaceChildren(...kinds.map((kind) => el('section', { className: 'window kind' }, el('h2', { textContent: kind }),
    ...TOOLS.filter((tool) => tool.kind === kind).map((tool) => el('a', { className: 'pick', href: `/${tool.id}/` },
      icon(tool), el('span', {}, el('b', { textContent: tool.name }), tool.summary))))));
}

// ---------- Saved ----------

async function linkTo(tool, { path = '', hash }, entry) {
  const page = `/${tool.id}/${path}`;
  if (!hash) return entry.query && typeof entry.query === 'object' ? `${page}?${new URLSearchParams(entry.query)}` : null;
  if (typeof entry[hash.field] !== 'string') return null;
  const module = await import(`/${tool.id}/${hash.module}`);
  return `${page}${await module[hash.call](entry[hash.field])}`;
}

async function savedIn(tool) {
  const entries = (tool.saved ?? []).flatMap((source) => {
    const list = recall(source.key);
    return Array.isArray(list) ? list.filter((entry) => entry && typeof entry === 'object').map((entry) => [source, entry]) : [];
  });
  const items = await Promise.all(entries.map(async ([source, entry]) => {
    const href = await linkTo(tool, source, entry).catch(() => null);
    return href && { tool, href, name: text(entry.name) || 'Untitled', summary: text(entry.summary) };
  }));
  return items.filter(Boolean);
}

let items = [];
let shown = null; // the id of the only tool to list, if it isn't all of them

function drawSaved() {
  const used = TOOLS.map((tool) => [tool, items.filter((item) => item.tool === tool).length]).filter(([, count]) => count);
  if (!used.some(([{ id }]) => id === shown)) shown = null;
  const filter = (id, label) => {
    const button = el('button', { type: 'button', textContent: label, 'aria-pressed': id === shown });
    button.addEventListener('click', () => {
      shown = id;
      drawSaved();
      document.querySelector('#filters [aria-pressed="true"]').focus();
    });
    return button;
  };
  const filters = document.getElementById('filters');
  filters.hidden = !items.length;
  filters.replaceChildren(filter(null, `All ${items.length}`), ...used.map(([{ id, plural }, count]) => filter(id, `${plural} ${count}`)));
  const list = items.filter(({ tool }) => !shown || tool.id === shown).map(({ tool, href, name, summary }) => el('li', {},
    el('a', { href }, icon(tool), el('b', { textContent: name }), el('span', { textContent: summary }))));
  document.getElementById('saved-list').replaceChildren(...(list.length ? list
    : [el('li', { textContent: 'Nothing yet. Save something in any tool and it will be here to open again. If you have a backup, Restore is below.' })]));
  countSaved(items.length);
}

async function readAll() {
  items = (await Promise.all(TOOLS.map(savedIn))).flat();
  drawSaved();
}

setupShortcuts(() => ({ b: 'backup', r: 'restore', m: 'mode' }));
drawTools();
await readAll();
say(items.length ? 'Welcome back. What do you need?' : 'What do you need?');
if (location.hash === '#saved') document.getElementById('saved').scrollIntoView();
// Something may have been saved since, in another tab or before coming Back.
window.addEventListener('storage', readAll);
window.addEventListener('pageshow', (event) => { if (event.persisted) readAll(); });
