// The Back up and Restore buttons at the foot of a page. What goes in a backup is in backup.js.
import { recall, saveFile, say, store } from '../kit/kit.js';
import { newSeed } from '../kit/random.js';
import { BACKUP_MOST, BackupError, mergeBackup, readBackup, writeBackup } from './backup.js';
import { TOOLS } from './tools.js';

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

async function restore(file) {
  try {
    if (file.size > BACKUP_MOST * 3) throw new BackupError('That file is too big to be a backup.'); // a character can be 3 bytes
    const { changes, added, same, damaged } = mergeBackup(TOOLS, readBackup(await file.text()), recall, () => newSeed());
    if (!storeAll(changes)) return say('This browser hasn’t room for that backup, so nothing was changed.');
    // As if another tab had saved it, so that whatever lists it is drawn again.
    window.dispatchEvent(new StorageEvent('storage'));
    const parts = [added ? `Restored ${things(added)}.` : 'Nothing new to restore.', same && `${things(same)} already here.`, damaged && `${things(damaged)} couldn’t be read.`];
    return say(parts.filter(Boolean).join(' '));
  } catch (error) {
    if (!(error instanceof BackupError)) console.error(error);
    return say(error instanceof BackupError ? error.message : 'That file couldn’t be restored.');
  }
}

export function setupBackups() {
  const picker = document.getElementById('backup-file');
  document.getElementById('backup').addEventListener('click', backUp);
  document.getElementById('restore').addEventListener('click', () => picker.click());
  picker.addEventListener('change', async () => {
    const [file] = picker.files;
    if (file) await restore(file);
    picker.value = ''; // so that the same file can be chosen again
  });
}
