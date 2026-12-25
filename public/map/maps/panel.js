// The map maker as one part of a page. The page it is in looks after the address, and gives it a title to name files after.
import { bracketButton, el, recall, saveFile, say, section, store } from '../../kit/kit.js';
import { makeEditable } from './map-editor.js';
import { MapFileError } from './map-file.js';
import { mapKey, toSvg } from './map-svg.js';
import { maxRooms, openMap, REACH, readMap } from './map.js';
import { describeMap, MAP_SCHEMA, parseMap } from './params.js';
import { newSeed } from '../../kit/random.js';

export { ParamError } from './params.js';

/** What the address can hold about a map. `file` stands for a map file opened in this browser. */
export const MAP_FIELDS = [...Object.keys(MAP_SCHEMA), 'file'];
const options = describeMap();

const INK = { fore: 'var(--fore)', back: 'var(--back)' }; // so that it follows dark mode and print
const TOOLS = {
  edit: { name: 'Edit', hint: 'Drag a wall or a room’s number to move it. Click a dotted line for a wall, then a door. Click a square for a pillar, then a boulder.' },
  stairs: { name: 'Stairs', hint: 'Drag downhill across the squares to fill, then sideways to make the stairs wider. Click stairs or a slope to turn them round, and again to remove them.' },
  slope: { name: 'Slope', hint: 'Drag downhill across the squares to fill, then sideways to make the slope wider. Click stairs or a slope to turn them round, and again to remove them.' },
};

const drawing = (svg) => document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true);
const count = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
const distance = (n) => (n === 0 ? 'off' : n === REACH.most ? 'full' : count(n, 'square'));

// ---------- Opened files ----------

// Opened files are kept in this browser, so that the address, the back button and saved links can find them.
const FILES_KEY = 'opened-maps';
const FILES_KEPT = 20;
const FILE_MOST = 1_000_000; // characters, far more than the biggest map needs
/** As [id, text], newest first, without anything damaged. */
function readFiles() {
  const files = recall(FILES_KEY);
  return Array.isArray(files) ? files.filter((one) => Array.isArray(one) && one.length === 2 && one.every((part) => typeof part === 'string')) : [];
}
let openedFiles = readFiles();

function findFile(id) {
  try {
    return readMap(openedFiles.find(([other]) => other === id)?.[1]);
  } catch {
    return null;
  }
}

/** Keeps the text of a file. Returns what to call it, and whether the browser could store it. */
function keepFile(text) {
  // Another tab may have opened something since. What only this tab has, as the browser wouldn't store it, is kept too.
  const stored = readFiles();
  openedFiles = [...stored, ...openedFiles.filter(([id]) => !stored.some(([other]) => other === id))];
  const id = openedFiles.find(([, other]) => other === text)?.[0] ?? newSeed();
  openedFiles = [[id, text], ...openedFiles.filter(([other]) => other !== id)].slice(0, FILES_KEPT);
  return { id, kept: store(FILES_KEY, JSON.stringify(openedFiles)) };
}

// ---------- The panel ----------

/**
 * Makes the map maker. `element` is what goes in the page, once `open` has been called.
 * `getTitle` gives a name for files, and `changed` is called when the address needs to follow a change made here.
 * `actions` are the buttons to show, for a page that has some of its own: 'new', 'open', 'save' and 'picture'.
 */
export function createMapPanel({ getTitle, changed, actions = ['new', 'open', 'save', 'picture'] }) {
  const element = el('div', { className: 'map-panel' });
  let query = {}; // the choices, as they are in the address
  let usualSeed; // for a map with no seed of its own
  let params; // what the map on screen was made from
  let map;
  let editor; // the rules for changing it by hand
  let voids = 0; // spaces closed off with no way in
  let cutOff = 0; // rooms that can't be reached from the way in
  let fileTitle; // the name in the file it came from
  let tool = 'edit'; // or 'stairs' or 'slope'
  let hand; // whatever is being dragged

  const summary = () => `${map.name}, ${map.settings.width} by ${map.settings.height}, ${count(map.rooms.length, 'room')}`;

  /**
   * Shows the map that some choices describe. Throws a ParamError if they don't work, and leaves everything as it was.
   * Returns { lost: true } if it came from a file this browser doesn't have, and makes a new map instead.
   */
  function open(wanted, seed = newSeed()) {
    let { file: id, ...rest } = wanted;
    const file = id ? findFile(id) : null;
    const lost = Boolean(id && !file);
    if (lost) {
      id = undefined;
      delete rest.edits;
    }
    const parsed = parseMap({ ...rest, seed: rest.seed || seed });
    const chosen = (name) => ![undefined, null, ''].includes(rest[name]) && { [name]: parsed[name] };
    const next = file ? { file, edits: parsed.edits, ...chosen('hatching'), ...chosen('shadow') } : parsed;
    ({ map, editor, voids, cutOff } = openMap(next));
    params = next;
    usualSeed = seed;
    fileTitle = file?.title;
    query = id ? { ...rest, file: id } : rest;
    element.replaceChildren(choicesBox(), mapBox());
    return { lost };
  }

  /** Shows other choices, and lets the page know. */
  function change(next, message, focus) {
    const focused = element.contains(document.activeElement) ? document.activeElement.id : '';
    open(next, usualSeed);
    changed();
    const target = focus ? element.querySelector(focus) : document.getElementById(focused);
    target?.focus({ preventScroll: true });
    say(typeof message === 'function' ? message() : message);
  }

  // ---------- Files ----------

  async function openFile(file) {
    try {
      if (file.size > FILE_MOST) throw new MapFileError('That file is too big to be a map.');
      // Written out again, so that only what was checked is kept.
      const { id, kept } = keepFile(JSON.stringify(openMap({ file: readMap(await file.text()) }).save()));
      change({ file: id }, () => `Opened ${summary()}.${kept ? '' : ' This browser can’t keep it, so open the file again next time.'}`, '#open-map');
    } catch (error) {
      say(error instanceof MapFileError ? error.message : 'That file couldn’t be read.');
    }
  }

  /** How the map is drawn now, which a slider can be part of the way through changing. */
  const shading = () => ({ hatching: map.settings.hatching, shadow: map.settings.shadow });
  const saveMap = () => saveFile(JSON.stringify(openMap({ ...params, ...shading(), title: getTitle() }).save()), 'application/json', `${getTitle()} map`, 'json');
  const savePicture = () => saveFile(toSvg(map), 'image/svg+xml', `${getTitle()} map`, 'svg');

  // ---------- Choices ----------

  /** The choices without what belongs to one particular map, for making another. */
  const choices = () => {
    const { seed, edits, file, ...rest } = query;
    return rest;
  };
  const newMap = () => change({ ...choices(), seed: newSeed() }, () => `New map. ${summary()}.`, '#new-map');

  function changeField(name, value) {
    let next = { ...query };
    const { type, label } = options[name];
    // Changes made by hand only make sense on the map they were made to, and a map from a file is already made.
    const dropped = (next.edits || next.file) && type !== 'number';
    if (dropped) {
      const { rooms, edits, ...settings } = map.settings;
      if (next.file) next = { ...settings, seed: map.seed, rooms: Math.min(options.rooms.max, Math.max(1, rooms)) };
      delete next.edits;
    }
    // A map from a file can be shaded another way to begin with, so what was chosen is always kept.
    if (value === '' || (value === String(options[name].default) && !next.file)) delete next[name];
    else next[name] = value;
    // A smaller map can have too little space for the rooms.
    const size = (key) => Number(next[key] ?? options[key].default);
    const most = Math.min(options.rooms.max, maxRooms(size('width'), size('height')));
    const cut = size('rooms') > most;
    if (cut) next.rooms = String(most);
    change(next, () => (type === 'number' ? `${label}: ${distance(map.settings[name])}.`
      : `${summary()}.${cut ? ' That is all the rooms that fit.' : ''}${dropped ? ' Your changes went with the old map.' : ''}`), `[name="${name}"]`);
  }

  /** A slider for how something is drawn. The map follows it while it moves, and the address once it stops. */
  function slider(name) {
    const { label, min, max } = options[name];
    const shown = el('span', { textContent: distance(map.settings[name]) });
    const input = el('input', { type: 'range', name, min, max, step: 0.1, 'aria-label': label });
    input.value = map.settings[name];
    input.setAttribute('aria-valuetext', shown.textContent);
    let waiting = 0;
    input.addEventListener('input', () => {
      shown.textContent = distance(Number(input.value));
      input.setAttribute('aria-valuetext', shown.textContent);
      cancelAnimationFrame(waiting);
      waiting = requestAnimationFrame(() => {
        map = { ...map, settings: { ...map.settings, [name]: Number(input.value) } };
        drawMap();
      });
    });
    input.addEventListener('change', () => {
      cancelAnimationFrame(waiting);
      changeField(name, input.value);
    });
    return el('label', {}, `${label}: `, shown, input);
  }

  function dropdown(name) {
    const { label, type, min, max, options: list } = options[name];
    const { width, height, [name]: now } = map.settings;
    const most = name === 'rooms' ? Math.min(max, maxRooms(width, height)) : max;
    const whole = type === 'integer';
    const entries = whole
      ? Array.from({ length: most - min + 1 }, (_, i) => new Option(min + i, min + i))
      : [new Option('Random', ''), ...list.map((entry) => new Option(entry.name, entry.id))];
    // A map from a file can have more rooms than would be laid out, or none.
    if (whole && (now < min || now > most)) entries.push(new Option(now, now));
    const select = el('select', { name }, ...entries);
    select.value = whole || query.file ? String(now) : query[name] ?? '';
    select.addEventListener('change', () => changeField(name, select.value));
    return el('label', {}, `${label} `, select);
  }

  function choicesBox() {
    const fields = ['width', 'height', 'environment', 'origin', 'rooms'].map(dropdown);
    // Only solid rock has hatching and a shadow.
    if (map.settings.environment === 'indoors') fields.push(slider('hatching'), slider('shadow'));
    const picker = el('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-label': 'Map file' });
    picker.addEventListener('change', () => { if (picker.files.length) openFile(picker.files[0]); });
    const buttons = {
      new: () => bracketButton('New map', newMap, { id: 'new-map' }),
      open: () => bracketButton('Open map file', () => picker.click(), { id: 'open-map' }),
      save: () => bracketButton('Save map file', saveMap),
      picture: () => bracketButton('Download picture', savePicture),
    };
    const undoing = query.edits ? [
      bracketButton('Undo change', undo, { id: 'undo-edit' }),
      bracketButton('Undo all changes', () => setEdits('', `The map is back to how it was ${query.file ? 'opened' : 'made'}.`)),
    ] : [];
    const box = section('Map choices', el('div', { className: 'fields' }, ...fields), picker,
      el('div', { className: 'map-actions' }, ...actions.map((name) => buttons[name]()), ...undoing));
    box.classList.add('screen-only');
    return box;
  }

  // ---------- Changes made by hand ----------

  const drawMap = () => element.querySelector('.map').replaceChildren(drawing(toSvg(map, INK)));
  const withStep = (step) => [query.edits, step].filter(Boolean).join('_');

  /** Draws the map as it would be after one more step, without keeping it. Returns how far a wall moved. */
  function preview(step) {
    const next = openMap({ ...params, ...shading(), edits: withStep(step) || undefined });
    map = next.map;
    drawMap();
    return step ? next.last : 0;
  }

  /** Keeps one more step, or says why nothing happened. */
  function commit(step, { type, moved }) {
    if (!step) {
      if (type !== 'same') say({ stuck: 'That wall can’t go any further that way.', hint: 'Drag downhill across the squares to fill.' }[type] ?? 'Drag this wall to move it.');
      return;
    }
    const edits = withStep(step);
    if (edits.length > options.edits.max) {
      preview(null);
      say('That is as many changes as a link can hold.');
      return;
    }
    const was = { ...openMap(params), voids, cutOff }; // as the map on screen may be a preview
    const flights = (one) => one.stairs.length + one.slopes.length;
    setEdits(edits, () => {
      const [before, after] = [was.map.rooms.length, map.rooms.length];
      if (voids > was.voids) return 'Closed off. Click one of its walls to add a door and make it a room.';
      if (type === 'number') return 'Number moved.';
      if (type === 'lay') return `${TOOLS[tool].name} added.`;
      if (type === 'flight') return flights(map) < flights(was.map) ? 'Removed.' : 'Turned round. Click it again to remove it.';
      if (after > before) return `Room ${after} added.`;
      const cut = cutOff - was.cutOff;
      if (cut > 0) return `${count(cut, 'room')} can’t be reached now, unless that wall is a secret door.`;
      if (after < before) return `${count(after, 'room')} left.`;
      return type === 'move' ? `Wall moved ${count(Math.abs(moved), 'square')}.` : 'Map changed.';
    });
  }

  function setEdits(edits, message) {
    const { edits: old, ...rest } = query;
    change(edits ? { ...rest, edits } : rest, message);
  }

  function undo() {
    if (query.edits) setEdits(query.edits.split('_').slice(0, -1).join('_'), 'Change undone.');
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hand?.abandon();
    const showing = element.isConnected && element.offsetParent && !event.target.closest?.('input, textarea, [contenteditable]');
    if (showing && event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && query.edits) {
      event.preventDefault();
      undo();
    }
  });

  // ---------- The map ----------

  function mapBox() {
    const key = mapKey(map, INK).map(({ name, svg }) => {
      const sample = drawing(svg);
      sample.setAttribute('aria-hidden', 'true');
      return el('li', {}, sample, name);
    });
    const holder = el('div', { className: 'map' }, drawing(toSvg(map, INK)));
    hand = makeEditable(holder, { getEditor: () => editor, getTool: () => tool, preview, cancel: () => preview(null), commit });
    // Stairs and slopes are only for indoors.
    const indoors = map.settings.environment === 'indoors';
    if (!indoors) tool = 'edit';
    const hint = el('p', { className: 'screen-only', textContent: TOOLS[tool].hint });
    const tools = el('div', { className: 'map-tools screen-only', role: 'group', 'aria-label': 'Tool' }, ...Object.entries(TOOLS).map(([id, { name }]) => {
      const button = bracketButton(name, () => {
        tool = id;
        for (const other of tools.children) other.setAttribute('aria-pressed', other === button);
        hint.textContent = TOOLS[id].hint;
      }, { id: `tool-${id}`, 'aria-pressed': id === tool });
      return button;
    }));
    return section(map.name, ...(indoors ? [tools] : []), holder, hint,
      el('ul', { className: 'key' }, ...key, el('li', { textContent: `1 square = ${map.feetPerSquare} ft` })));
  }

  return {
    element, open, newMap, saveMap, savePicture, choices, summary,
    /** The map as a drawing in black on white. */
    svg: () => toSvg(map),
    /** The choices that make the map on screen, for the address. */
    query: () => ({ ...query }),
    seed: () => map.seed,
    kind: () => map.name,
    fileTitle: () => fileTitle,
  };
}
