// Everything the tools keep, as one file, and back again. Restoring only ever adds: nothing already in the browser is
// replaced or removed, and doing it twice adds nothing the second time.
// `recall` gives what is kept under a key, or null. Nothing here touches the browser, so that it can be tested.

export class BackupError extends Error {}
export const BACKUP_MOST = 20_000_000; // characters, far more than a browser keeps for one site
const FORMAT = 'dnd-toolkit-backup';
const VERSION = 1;

const isText = (value) => typeof value === 'string';
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isPlain = (value) => value === null || typeof value !== 'object';
const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isId = (value) => isText(value) && /^[\w-]{1,40}$/.test(value);
const listOf = (value) => (Array.isArray(value) ? value : []);

/**
 * How each kind of thing is kept. `parts` splits what is under a key into pieces, and `isGood` checks one.
 * `add` puts a good piece in with what is there and gives the result, or null if there is nothing to add.
 */
const KINDS = {
  // [{ name, summary, query }]
  links: {
    parts: listOf,
    isGood: (entry) => isObject(entry) && isText(entry.name) && isObject(entry.query) && Object.values(entry.query).every((value) => isPlain(value) || (Array.isArray(value) && value.every(isPlain))),
    add: (now, entry) => (listOf(now).some((other) => isSame(other?.query, entry.query)) ? null : [...listOf(now), entry]),
  },
  // [{ id, name, summary, map }]. One that has been changed since is added beside the other.
  maps: {
    parts: listOf,
    isGood: (entry) => isObject(entry) && isId(entry.id) && isText(entry.name) && isText(entry.map),
    add: (now, entry, { newId }) => {
      const list = listOf(now);
      if (list.some((other) => other?.map === entry.map)) return null;
      return [...list, list.some((other) => other?.id === entry.id) ? { ...entry, id: newId(), name: `${entry.name} (from backup)` } : entry];
    },
  },
  // { seed: text }. If both have notes, they are joined.
  notes: {
    parts: (value) => (isObject(value) ? Object.entries(value) : []),
    isGood: ([, text]) => isText(text) && Boolean(text.trim()),
    add: (now, [seed, text]) => {
      const notes = isObject(now) ? now : {};
      const here = Object.hasOwn(notes, seed) && isText(notes[seed]) ? notes[seed] : '';
      return here.includes(text) ? null : { ...notes, [seed]: here ? `${here}\n\nFrom the backup:\n${text}` : text };
    },
  },
  // [[id, text]]
  files: {
    isExtra: true, // belongs to something saved, so it isn't counted
    parts: listOf,
    isGood: (file) => Array.isArray(file) && file.length === 2 && isId(file[0]) && isText(file[1]),
    add: (now, file) => (listOf(now).some((other) => other?.[0] === file[0]) ? null : [...listOf(now), file]),
  },
};

const sourcesOf = (tools) => tools.flatMap(({ saved = [], keeps = [] }) => [...saved.map(({ key, hash }) => ({ key, kind: hash ? 'maps' : 'links' })), ...keeps]);

/** The map left open in the toolbox, which may never have been saved, as an entry for the list of saved maps. */
function openMapOf(value, newId) {
  if (!isObject(value) || !isText(value.map)) return null;
  try {
    const { title } = JSON.parse(value.map);
    return { id: newId(), name: isText(title) && title ? title : 'Untitled map', summary: 'Was open when backed up', map: value.map };
  } catch {
    return null;
  }
}

/** The text of a backup, and how many things are in it. */
export function writeBackup(tools, recall, made = new Date()) {
  const kept = {};
  let count = 0;
  for (const { key, kind } of sourcesOf(tools)) {
    const value = recall(key);
    if (value === null || value === undefined) continue;
    kept[key] = value;
    if (kind === 'open') count += openMapOf(value, () => 'x') ? 1 : 0;
    else if (!KINDS[kind].isExtra) count += KINDS[kind].parts(value).filter(KINDS[kind].isGood).length;
  }
  return { text: JSON.stringify({ format: FORMAT, version: VERSION, made: made.toISOString(), kept }), count };
}

/** What a backup holds, as { key: value }. Each piece is checked later, as the file could have come from anywhere. */
export function readBackup(text) {
  let file;
  try {
    file = text.length <= BACKUP_MOST ? JSON.parse(text) : null;
  } catch {
    file = null;
  }
  if (!isObject(file) || file.format !== FORMAT || !isObject(file.kept)) throw new BackupError('That isn’t a backup from the toolkit.');
  if (!Number.isInteger(file.version) || file.version < 1) throw new BackupError('That backup is damaged.');
  if (file.version > VERSION) throw new BackupError('That backup is from a newer version of the toolkit.');
  return file.kept;
}

/** What to store to add a backup to what is here, as { changes: { key: value }, added, same, damaged }. */
export function mergeBackup(tools, kept, recall, newId) {
  const changes = {};
  const counts = { added: 0, same: 0, damaged: 0 };
  const now = (key) => (Object.hasOwn(changes, key) ? changes[key] : recall(key));
  const add = (key, kind, piece) => {
    const { isGood, add: put, isExtra } = KINDS[kind];
    const result = isGood(piece) ? put(now(key), piece, { newId }) : undefined;
    if (result) changes[key] = result;
    if (!isExtra || result === undefined) counts[result ? 'added' : result === null ? 'same' : 'damaged'] += 1;
  };
  const sources = sourcesOf(tools).filter(({ key }) => Object.hasOwn(kept, key));
  for (const { key, kind } of sources.filter((source) => source.kind !== 'open')) {
    const isRight = kind === 'notes' ? isObject(kept[key]) : Array.isArray(kept[key]);
    if (!isRight) counts.damaged += 1;
    for (const piece of KINDS[kind].parts(kept[key])) add(key, kind, piece);
  }
  // Last, as it may be one of the saved maps.
  for (const { key, into } of sources.filter((source) => source.kind === 'open')) {
    const entry = openMapOf(kept[key], newId);
    const here = recall(key);
    if (!entry) counts.damaged += 1;
    else if (here?.map === entry.map) counts.same += 1;
    else if (openMapOf(here, newId)) add(into, 'maps', entry); // another is open here, so this goes with the saved ones
    else {
      changes[key] = { map: entry.map, savedAs: isId(kept[key].savedAs) ? kept[key].savedAs : null };
      counts.added += 1;
    }
  }
  return { changes, ...counts };
}
