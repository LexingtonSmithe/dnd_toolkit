// The front page: every tool, with what has been saved in it. The tools share one address, so this page can read
// what they keep in the browser. It only changes any of it to add what is in a backup.
import { el, recall, saveFile, say, section, setupMode, setupShortcuts, store } from '../kit/kit.js';
import { BACKUP_MOST, BackupError, mergeBackup, readBackup, writeBackup } from './backup.js';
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

async function draw(message) {
  const lists = await Promise.all(TOOLS.map(savedIn));
  document.getElementById('tools').replaceChildren(...TOOLS.map((tool, i) => {
    const box = section(tool.name,
      el('a', { className: 'about', href: `/${tool.id}/` }, el('img', { src: `/${tool.id}/favicon.svg`, alt: '' }), el('span', { textContent: tool.summary })),
      lists[i].length ? el('div', { className: 'saved' }, el('p', { textContent: `Saved: ${lists[i].length}` }), el('ul', {}, ...lists[i])) : null);
    box.classList.add('tool');
    return box;
  }));
  const count = lists.flat().length;
  say(message ?? (count ? `Welcome back. You have ${count} ${count === 1 ? 'thing' : 'things'} saved in this browser.` : 'Choose a tool. Whatever you save in one is listed here too.'));
}

// ---------- Backups ----------

const things = (count) => `${count} ${count === 1 ? 'thing' : 'things'}`;

function backUp() {
  const { text: file, count } = writeBackup(TOOLS, recall);
  if (!count) return say('There is nothing saved in this browser to back up.');
  const today = new Date();
  const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
  saveFile(file, 'application/json', `dnd-toolkit-backup-${date}`, 'json');
  return say(`Backed up ${things(count)}. Keep the file somewhere safe. Restore adds it to any browser.`);
}

/** Stores all of it or, if there isn't room, none of it. */
function storeAll(changes) {
  const before = Object.keys(changes).map((key) => [key, localStorage.getItem(key)]);
  if (Object.entries(changes).every(([key, value]) => store(key, JSON.stringify(value)))) return true;
  for (const [key, value] of before) store(key, value);
  return false;
}

const newId = () => crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0');

async function restore(file) {
  try {
    if (file.size > BACKUP_MOST * 3) throw new BackupError('That file is too big to be a backup.'); // a character can be 3 bytes
    const { changes, added, same, damaged } = mergeBackup(TOOLS, readBackup(await file.text()), recall, newId);
    if (!storeAll(changes)) return say('This browser hasn’t room for that backup, so nothing was changed.');
    const parts = [added ? `Restored ${things(added)}.` : 'Nothing new to restore.', same && `${things(same)} already here.`, damaged && `${things(damaged)} couldn’t be read.`];
    return await draw(parts.filter(Boolean).join(' '));
  } catch (error) {
    if (!(error instanceof BackupError)) console.error(error);
    return say(error instanceof BackupError ? error.message : 'That file couldn’t be restored.');
  }
}

const picker = document.getElementById('file');
document.getElementById('backup').addEventListener('click', backUp);
document.getElementById('restore').addEventListener('click', () => picker.click());
picker.addEventListener('change', async () => {
  const [file] = picker.files;
  if (file) await restore(file);
  picker.value = ''; // so that the same file can be chosen again
});

setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupShortcuts(() => ({ b: 'backup', r: 'restore', m: 'mode' }));
draw();
// Something may have been saved since, in another tab or before coming Back.
window.addEventListener('storage', () => draw());
window.addEventListener('pageshow', (event) => { if (event.persisted) draw(); });
