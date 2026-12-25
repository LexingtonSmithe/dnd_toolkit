// A map as a file, which is also how maps are kept in the browser. Version 1 is what the generator in maps/ writes.
import { MapFileError } from '../maps/map-file.js';
import { openMap, readMap } from '../maps/map.js';
import { PATTERNS, REACH } from './draw.js';
import { at, DOORS, entranceLine, fromGenerator, keyOf, layout, MARKS, numbered, OBJECTS, readLine, SIZE, STEPS, tidy, TRAPS } from './floor.js';

export { MapFileError };
export const FILE_MOST = 1_000_000; // characters, far more than the biggest map needs
const FORMAT = 'rapid-map';
const VERSION = 3;
export const TITLE_MOST = 64;
export const LABEL_MOST = 40;
const LETTERS = { s: 'stone', b: 'wood', d: 'dirt', g: 'grass', w: 'water', r: 'roof' }; // b is for boards
const letterOf = Object.fromEntries(Object.entries(LETTERS).map(([letter, ground]) => [ground, letter]));

/** The text of a file. `look` is how it is drawn: the pattern, and how far that and the shadow reach. */
export function writeMap(state, { title = '', look }) {
  const { width, height, seed, entrance, exits } = state;
  return JSON.stringify({
    format: FORMAT, version: VERSION, ...(title && { title }), seed, width, height, look, entrance, ...(exits.length && { exits }),
    // Squares are counted from 0 at the top left. Each has the id of its space, or 0 for rock.
    spaces: Object.entries(state.spaces).map(([id, { open, passage }]) => ({ id: Number(id), kind: open ? 'open' : passage ? 'passage' : 'room' })),
    owner: state.owner,
    ground: state.ground.map((row) => row.map((ground) => letterOf[ground]).join('')),
    rough: state.rough.map((row) => row.map(Number).join('')),
    opens: [...state.opens], walls: [...state.walls], styles: state.styles, rounds: state.rounds, fittings: state.fittings, things: state.things,
  });
}

// ---------- Links. The whole map is in the part after the #, which browsers don't send to the site ----------

const LINK = /^#map=([\w-]+)$/;
export const isLink = (hash) => hash.startsWith('#map=');

/** The end of a link to a map, from the text of its file. */
export async function writeLink(text) {
  const bytes = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let raw = '';
  for (const byte of bytes) raw += String.fromCharCode(byte);
  return `#map=${btoa(raw).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

/** The text of the file in a link, which still has to be checked. */
export async function readLink(hash) {
  const broken = new MapFileError('That link is damaged. Part of it may be missing.');
  const packed = hash.length <= FILE_MOST && LINK.exec(hash)?.[1];
  if (!packed) throw broken;
  let text = '';
  try {
    const bytes = Uint8Array.from(atob(packed.replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).pipeThrough(new TextDecoderStream()).getReader();
    for (let next = await reader.read(); !next.done; next = await reader.read()) {
      text += next.value;
      // A short link can unpack to something huge.
      if (text.length > FILE_MOST) {
        await reader.cancel();
        throw broken;
      }
    }
  } catch {
    throw broken;
  }
  return text;
}

/** Checks the text of a file, which could have come from anywhere. Returns { state, title, look }, or throws a MapFileError. */
export function readMapText(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    file = null;
  }
  if (file?.format !== FORMAT) throw new MapFileError('That isn’t a map file.');
  if (file.version === 1) {
    const old = openMap({ file: readMap(text) }).save();
    return { state: fromGenerator(old, { keepNumbers: true }), title: old.title ?? '', look: { pattern: 'crosshatch', background: old.hatching, shadow: old.shadow } };
  }
  if (Number.isInteger(file.version) && file.version > VERSION) throw new MapFileError('That map file is from a newer version of this page.');
  const check = (ok, what) => { if (!ok) throw new MapFileError(`That map file is damaged (${what}).`); };
  check([2, VERSION].includes(file.version), 'version');

  const { title = '', seed, width, height, look, entrance, exits = [] } = file;
  const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  const isWhole = (n, least, most) => Number.isInteger(n) && n >= least && n <= most;
  const isSquare = (place) => isObject(place) && isWhole(place.x, 0, width - 1) && isWhole(place.y, 0, height - 1);
  check(typeof title === 'string' && title.length <= TITLE_MOST, 'title');
  check(typeof seed === 'string' && /^[\w-]{1,40}$/.test(seed), 'seed');
  check([width, height].every((size) => isWhole(size, SIZE.least, SIZE.most)), 'size');
  const isReach = (n) => typeof n === 'number' && n >= 0 && n <= REACH.most;
  check(isObject(look) && Object.hasOwn(PATTERNS, look.pattern) && isReach(look.background) && isReach(look.shadow), 'background');
  const isWay = (way) => isSquare(way) && ['west', 'east', 'north', 'south'].includes(way.side);
  check(entrance === null || isWay(entrance), 'way in');
  check(Array.isArray(exits) && exits.length <= width * height * 2 && exits.every(isWay), 'ways out');
  const ways = [...(entrance ? [entrance] : []), ...exits].map((way) => keyOf(entranceLine(way)));
  check(new Set(ways).size === ways.length, 'ways out');

  const list = (name) => {
    check(Array.isArray(file[name]) && file[name].length <= width * height * 2, name);
    return file[name];
  };
  const spaces = {};
  const ids = new Set([0]); // nothing on the map shares one
  const labels = {}; // in version 2, where the number of a room was if it had been moved
  list('spaces').forEach((space) => {
    check(isObject(space) && isWhole(space.id, 1, 1e9) && !ids.has(space.id) && ['room', 'passage', 'open'].includes(space.kind) && (space.label === undefined || isSquare(space.label)), 'rooms');
    ids.add(space.id);
    labels[space.id] = space.label;
    spaces[space.id] = { ...(space.kind !== 'room' && { [space.kind]: true }) };
  });
  const rows = (name, isRow) => {
    check(list(name).length === height && file[name].every((row) => row?.length === width && isRow(row)), name);
    return file[name];
  };
  const owner = rows('owner', (row) => Array.isArray(row) && row.every((id) => id === 0 || Object.hasOwn(spaces, id))).map((row) => [...row]);
  const isFloor = (x, y) => owner[y][x] > 0;
  const ground = rows('ground', (row) => typeof row === 'string' && [...row].every((letter) => Object.hasOwn(LETTERS, letter))).map((row, y) => [...row].map((letter, x) => (isFloor(x, y) ? LETTERS[letter] : 'stone')));
  const rough = rows('rough', (row) => typeof row === 'string' && /^[01]+$/.test(row)).map((row, y) => [...row].map((digit, x) => digit === '1' && isFloor(x, y)));

  const readKey = (key, name) => {
    check(typeof key === 'string' && /^\d{1,2},\d{1,2},(west|north)$/.test(key), name);
    const line = readLine(key);
    check(line.x <= width && line.y <= height, name);
    return keyOf(line);
  };
  const styles = {};
  check(isObject(file.styles), 'styles');
  for (const [key, style] of Object.entries(file.styles)) {
    check(['smooth', 'rough'].includes(style), 'styles');
    styles[readKey(key, 'styles')] = style;
  }
  const rounds = list('rounds').map((piece) => {
    check(isSquare(piece) && isWhole(piece.width, 1, width - piece.x) && isWhole(piece.height, 1, height - piece.y) && ['round', 'rounded'].includes(piece.shape), 'curves');
    return { x: piece.x, y: piece.y, width: piece.width, height: piece.height, shape: piece.shape };
  });
  const used = new Set();
  const fittings = list('fittings').map((fitting) => {
    check(isObject(fitting) && [...DOORS, 'window'].includes(fitting.kind) && Array.isArray(fitting.lines) && isWhole(fitting.lines.length, 1, SIZE.most), 'doors');
    const lines = fitting.lines.map((key) => readKey(key, 'doors'));
    const [first] = lines.map(readLine);
    lines.map(readLine).forEach((line, i, all) => {
      // They are in a row, whichever end they start from.
      const [along, across] = first.side === 'west' ? ['y', 'x'] : ['x', 'y'];
      check(line.side === first.side && line[across] === first[across] && (!i || Math.abs(line[along] - all[i - 1][along]) === 1) && !used.has(lines[i]), 'doors');
      used.add(lines[i]);
    });
    return { kind: fitting.kind, lines };
  });
  const isHalf = (n, least, most) => typeof n === 'number' && Number.isInteger(n * 2) && n >= least && n <= most;
  const things = list('things').map((thing) => {
    check(isObject(thing) && isWhole(thing.id, 1, 1e9) && !ids.has(thing.id) && isHalf(thing.x, 0, width) && isHalf(thing.y, 0, height), 'objects');
    ids.add(thing.id);
    const { id, kind, x, y } = thing;
    if (kind === 'label') {
      check(typeof thing.text === 'string' && thing.text.trim() && thing.text.length <= LABEL_MOST && !/[\p{Cc}\p{Cs}\uFFFE\uFFFF]/u.test(thing.text), 'labels');
      return { id, kind, x, y, text: thing.text };
    }
    check([OBJECTS, TRAPS, STEPS, MARKS].some((kinds) => Object.hasOwn(kinds, kind)), 'objects');
    check(isHalf(thing.width, 0.5, width - x) && isHalf(thing.height, 0.5, height - y) && isWhole(thing.turn ?? 0, 0, 3), 'objects');
    check(kind !== 'number' || ([x, y].every(Number.isInteger) && thing.width === 1 && thing.height === 1), 'numbers');
    check(!STEPS[kind] || [x, y, thing.width, thing.height].every(Number.isInteger), 'stairs');
    return { id, kind, x, y, width: thing.width, height: thing.height, turn: thing.turn ?? 0 };
  });
  const made = tidy({
    width, height, seed, entrance: entrance && { x: entrance.x, y: entrance.y, side: entrance.side }, exits: exits.map(({ x, y, side }) => ({ x, y, side })), nextId: Math.max(...ids) + 1,
    spaces, owner, ground, rough, styles, rounds, fittings, things,
    opens: new Set(list('opens').map((key) => readKey(key, 'gaps'))), walls: new Set(list('walls').map((key) => readKey(key, 'walls'))), doors: new Set(), windows: new Set(),
  });
  // Until version 3, every room had a number of its own, in this order.
  const state = file.version === VERSION ? made : numbered(made, layout(made).rooms.map(({ id }) => {
    const label = labels[id];
    return { id, label: label && at(made, [label.x, label.y]) === id ? label : null };
  }));
  return { state, title: title.replace(/\s+/g, ' ').trim(), look: { pattern: look.pattern, background: look.background, shadow: look.shadow } };
}
