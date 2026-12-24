// The front page: every tool, with what has been saved in it. The tools share one address, so this page can read
// what they keep in the browser. It never changes any of it.
import { el, recall, say, section, setupMode, setupShortcuts } from '../kit/kit.js';
import { TOOLS } from './tools.js';

const text = (value) => (typeof value === 'string' ? value : '');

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
    return href && el('li', {}, el('a', { href }, el('b', { textContent: text(entry.name) || 'Untitled' }), el('span', { textContent: text(entry.summary) })));
  }));
  return items.filter(Boolean);
}

async function draw() {
  const lists = await Promise.all(TOOLS.map(savedIn));
  document.getElementById('tools').replaceChildren(...TOOLS.map((tool, i) => {
    const box = section(tool.name,
      el('a', { className: 'about', href: `/${tool.id}/` }, el('img', { src: `/${tool.id}/favicon.svg`, alt: '' }), el('span', { textContent: tool.summary })),
      lists[i].length ? el('div', { className: 'saved' }, el('p', { textContent: `Saved: ${lists[i].length}` }), el('ul', {}, ...lists[i])) : null);
    box.classList.add('tool');
    return box;
  }));
  const count = lists.flat().length;
  say(count ? `Welcome back. You have ${count} ${count === 1 ? 'thing' : 'things'} saved in this browser.` : 'Choose a tool. Whatever you save in one is listed here too.');
}

setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupShortcuts(() => ({ m: 'mode' }));
draw();
// Something may have been saved since, in another tab or before coming Back.
window.addEventListener('storage', draw);
window.addEventListener('pageshow', (event) => { if (event.persisted) draw(); });
