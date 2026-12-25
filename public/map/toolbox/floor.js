// What a map is and how it can be changed: rooms made by drawing and erasing floor, with walls that follow from it.
//   A shape one square wide is a passage. It opens into whatever it is drawn through.
//   Any other shape is a room. It joins the rooms it overlaps. Rooms that only touch have a wall between them.
//   Walls can also be added along the lines of the grid. One that closes off part of a room makes two rooms of it.
//   Anything painted on rock is open ground. It has no walls but those of what stands on it.
//   Paint and rough walls belong to the squares, so a room can have some of each.
import { inRound } from '../maps/map-lines.js';
import { maxRooms, openMap } from '../maps/map.js';

// Width and height in squares, unless dragged out to another size
export const OBJECTS = { pillar: [1, 1], rock: [1, 1], table: [1, 1], chair: [0.5, 0.5], box: [1, 1], barrel: [1, 1], tree: [1, 1] };
export const TRAPS = { spike: [1, 1], pit: [1, 1], ward: [1, 1], plate: [1, 1] };
/** Both go down towards the bottom of the map until they are turned. */
export const STEPS = { stairs: [1, 1], slope: [1, 1] };
/** These can go anywhere on the map, even on rock. Numbers count up in the order they are in, so taking one away moves the later ones down. */
export const MARKS = { arrow: [1, 1], number: [1, 1] };
/** What is drawn first, and so is underneath. Traps, stairs and slopes are part of the floor, so objects can stand on them. */
export const levelOf = ({ kind }) => (TRAPS[kind] || STEPS[kind] ? 0 : OBJECTS[kind] ? 1 : 2);

export const DOORS = ['door', 'gate', 'portcullis', 'secret'];
/** Stone is the plain floor, which rooms have unless they are drawn with another. */
export const GROUNDS = ['stone', 'wood', 'dirt', 'grass', 'water', 'roof'];

const lineOf = ([ax, ay], [bx, by]) => (ay === by ? `${Math.max(ax, bx)},${ay},west` : `${ax},${Math.max(ay, by)},north`);
export const readLine = (key) => {
  const [x, y, side] = key.split(',');
  return { x: Number(x), y: Number(y), side };
};
export const keyOf = ({ x, y, side }) => `${x},${y},${side}`;
const pairOf = ({ x, y, side }) => (side === 'west' ? [[x - 1, y], [x, y]] : [[x, y - 1], [x, y]]);
export const squaresIn = ({ x, y, width, height }) => Array.from({ length: width * height }, (_, i) => [x + (i % width), y + Math.floor(i / width)]);
const beside = ([x, y]) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];

const grid = (width, height, value) => Array.from({ length: height }, () => Array(width).fill(value));

export const SIZE = { width: 30, height: 20, least: 10, most: 60 }; // in squares
/** The size for a map that fills a space so many times wider than it is tall. It has about as many squares as the usual size. */
export function sizeFor(shape) {
  const within = (n) => Math.max(SIZE.least, Math.min(SIZE.most, Math.round(n)));
  const height = within(Math.sqrt((SIZE.width * SIZE.height) / shape));
  // The view has a little over half a square to spare round the map.
  return { width: within((height + 0.6) * shape - 0.6), height };
}

/** The usual sizes of widescreen TV, by the inches across their diagonal, with how many one-inch squares fit, to the nearest square. */
export const SCREENS = [32, 43, 50, 55, 65].map((inches) => {
  const [width, height] = [16, 9].map((side) => Math.round((inches * side) / Math.hypot(16, 9)));
  return { inches, width, height };
});

/**
 * `owner` has the id of the room or passage on each square, or 0 for rock. `opens` are gaps between two of them.
 * `rounds` are the boxes round each curved piece of floor, which last until some of that piece changes.
 * `walls` are those added within one of them. `styles` has 'smooth' or 'rough' for each wall that was drawn as one or
 * the other. The rest take after the floor beside them. `fittings` are the doors and windows in walls,
 * each with the lines it goes along. `doors` and `windows` are all of those lines, and are worked out from them.
 * `entrance` is a square, and the side of it that people come in by.
 * `exits` are the same, for the ways out.
 */
export const blank = (width = SIZE.width, height = SIZE.height) => ({
  width, height, seed: 'blank', entrance: null, exits: [], nextId: 1, spaces: {}, things: [], rounds: [],
  opens: new Set(), walls: new Set(), doors: new Set(), windows: new Set(), fittings: [], styles: {},
  owner: grid(width, height, 0), rough: grid(width, height, false), ground: grid(width, height, 'stone'),
});

function boxOf(squares) {
  const [xs, ys] = [squares.map(([x]) => x), squares.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
}

/** The whole squares of a curved piece of floor. */
export const squaresOfRound = (piece) => squaresIn(piece).filter(([x, y]) => piece.shape !== 'round' || inRound(piece, x, y));

/** The kinds of map that can be generated, as the generator describes them. */
const KINDS = {
  dungeon: { environment: 'indoors', origin: 'construct' }, cave: { environment: 'indoors', origin: 'natural' },
  town: { environment: 'outdoors', origin: 'construct' }, forest: { environment: 'outdoors', origin: 'natural' },
};

/** A map to start from. A bigger one has more rooms. */
export function generated(seed, width = SIZE.width, height = SIZE.height, kind = 'dungeon') {
  const rooms = Math.max(1, Math.min(20, maxRooms(width, height), Math.round((width * height) / 120)));
  return fromGenerator(openMap({ seed, width, height, rooms, ...KINDS[kind] }).save(), { keepNumbers: kind !== 'dungeon' });
}

/** What the squares of the generator's maps become. Anything else is plain floor, or grass outdoors. H is a house that is shut. */
const PAINTED = { '~': 'water', ':': 'dirt', '=': 'wood', _: 'stone', H: 'roof', O: 'dirt' };
const STANDING = { o: 'pillar', '*': 'rock', T: 'tree', O: 'barrel' };

/** Turns one of the generator's maps, as it is written to a file, into one of these. It can be of any kind. */
export function fromGenerator(file, { keepNumbers = false } = {}) {
  const { width, height, rows } = file;
  const outdoors = file.environment === 'outdoors';
  const state = { ...blank(width, height), seed: file.seed, entrance: file.entrance };
  const all = squaresIn({ x: 0, y: 0, width, height });
  const spots = []; // where each number goes
  for (const { shape, squares, label } of file.rooms) {
    // Clearings are part of the open ground.
    if (outdoors && shape !== 'building') {
      spots.push({ label });
      continue;
    }
    const id = state.nextId++;
    state.spaces[id] = {};
    spots.push({ id, label: keepNumbers ? label : null });
    const mine = squares.flatMap(([x, y, count]) => Array.from({ length: count }, (_, n) => [x + n, y]));
    for (const [x, y] of mine) state.owner[y][x] = id;
    if (shape === 'round' || shape === 'rounded') state.rounds.push({ ...boxOf(mine), shape });
  }
  const loose = ([x, y]) => rows[y]?.[x] !== undefined && rows[y][x] !== '#' && !state.owner[y][x];
  const spread = (from, id, isPart = () => true) => {
    const group = from;
    for (const square of group) for (const to of beside(square)) if (loose(to) && isPart(to)) {
      state.owner[to[1]][to[0]] = id;
      group.push(to);
    }
  };
  const isWater = ([x, y]) => rows[y][x] === '~';
  // A pool belongs to the cave it is in.
  if (!outdoors) for (const [id] of Object.entries(state.spaces)) spread(squaresOf(state, Number(id)), Number(id), isWater);
  for (const start of all) {
    if (!loose(start)) continue;
    const id = state.nextId++;
    const isHouse = ([x, y]) => rows[y][x] === 'H';
    const kind = isHouse(start);
    state.spaces[id] = outdoors && !kind ? { open: true } : { passage: true };
    state.owner[start[1]][start[0]] = id;
    spread([start], id, (square) => isHouse(square) === kind);
  }
  for (const [x, y] of all) if (state.owner[y][x]) {
    state.ground[y][x] = PAINTED[rows[y][x]] ?? (isOpenGround(state, [x, y]) ? 'grass' : 'stone');
    state.rough[y][x] = !outdoors && file.origin === 'natural';
  }
  const lines = (list) => list.map((line) => line.replaceAll('.', ','));
  const shut = new Set(lines(file.walls));
  state.fittings = lines(file.doors).map((line) => ({ kind: 'door', lines: [line] }));
  for (const line of shut) state.walls.add(line); // settle() leaves only those within one space
  fit(state);
  const isHouse = (line) => pairOf(readLine(line)).some(([x, y]) => rows[y]?.[x] === 'H');
  for (const line of borders(state)) if (!shut.has(line) && !state.doors.has(line) && !isHouse(line)) state.opens.add(line);
  const compass = ['south', 'west', 'north', 'east'];
  const step = (kind, { x, y, width, height }, turn) => state.things.push({ kind, x, y, width, height, turn: turn % 4, id: state.nextId++ });
  // Stairs up are left by their high end.
  for (const flight of file.stairs) step('stairs', flight, compass.indexOf(flight.direction) + (flight.leads === 'up' ? 2 : 0));
  for (const slope of file.slopes) step('slope', slope, compass.indexOf(slope.direction));
  if (keepNumbers) for (const [x, y] of all) if (STANDING[rows[y][x]]) state.things.push({ ...objectAt(STANDING[rows[y][x]], x + 0.5, y + 0.5), id: state.nextId++ });
  return numbered(tidy(state), spots);
}

/** A map put together from somewhere else, without anything in it that doesn't follow the rules. */
export function tidy(state) {
  fit(state);
  return settle(state, structuredClone(state), true);
}

export const at = (state, [x, y]) => state.owner[y]?.[x] ?? 0;
/** 'rock', 'open', 'passage' or 'room', for the id of a space. */
const kindOf = (state, id) => (!id ? 'rock' : state.spaces[id].open ? 'open' : state.spaces[id].passage ? 'passage' : 'room');
export const isOpenGround = (state, square) => kindOf(state, at(state, square)) === 'open';
const isIndoors = (state, square) => ['passage', 'room'].includes(kindOf(state, at(state, square)));

/** The lines between two different spaces. */
function borders(state) {
  const lines = [];
  for (let y = 0; y < state.height; y++) for (let x = 0; x < state.width; x++) {
    const here = at(state, [x, y]);
    for (const other of [[x - 1, y], [x, y - 1]]) if (here && at(state, other) && at(state, other) !== here) lines.push(lineOf([x, y], other));
  }
  return lines;
}

const floors = (state, line) => pairOf(readLine(line)).map((square) => at(state, square));

/** Whether something stands in the way at a line: a wall, or a door or window in one. */
export function isBarrier(state, line) {
  const [a, b] = floors(state, line);
  if (a === b) return state.walls.has(line);
  if ((!a || !b) && kindOf(state, a || b) === 'open') return false; // open ground just stops
  return !state.opens.has(line);
}

/** Takes away any door or window that has lost part of its wall, and works out `doors` and `windows` again. */
function fit(state, isKept = () => true) {
  state.fittings = state.fittings.filter(({ lines }) => lines.every(isKept));
  const linesOf = (isWanted) => new Set(state.fittings.filter(({ kind }) => isWanted(kind)).flatMap(({ lines }) => lines));
  state.doors = linesOf((kind) => kind !== 'window');
  state.windows = linesOf((kind) => kind === 'window');
}

/** Whether a line has rooms on both sides of it, or open ground on both. Any other wall is part of the edge of a room. */
const isAcross = (state, line) => {
  const [a, b] = floors(state, line).map((id) => kindOf(state, id));
  return a !== 'rock' && b !== 'rock' && (a === 'open') === (b === 'open');
};

/** 'smooth' or 'rough', for a wall with floor on both sides. */
export const styleOf = (state, line) => state.styles[line]
  ?? (pairOf(readLine(line)).every(([x, y]) => state.rough[y]?.[x]) ? 'rough' : 'smooth');

const LAYERS = ['owner', 'rough', 'ground'];
const LINES = ['opens', 'walls'];
/** The new state, or the old one if they come to the same. */
const changed = (before, state) => (['rounds', 'fittings', 'styles', 'spaces', 'entrance', 'exits', 'things'].every((key) => JSON.stringify(before[key]) === JSON.stringify(state[key])) && LAYERS.every((key) => String(before[key]) === String(state[key]))
  && LINES.every((key) => before[key].size === state[key].size && [...before[key]].every((line) => state[key].has(line))) ? before : state);

const squaresOf = (state, id) => squaresIn({ x: 0, y: 0, width: state.width, height: state.height }).filter((square) => at(state, square) === id);

/** Works out again everything that follows from the floor, once some of it has changed. */
function settle(state, before, isNew = false) {
  // Parts of a room that have been cut off from each other become rooms of their own.
  for (const id of Object.keys(state.spaces).map(Number)) {
    const left = new Set(squaresOf(state, id).map(String));
    const pieces = [];
    for (const key of left) {
      const piece = [key.split(',').map(Number)];
      left.delete(key);
      for (const square of piece) for (const to of beside(square)) if (!state.walls.has(lineOf(square, to)) && left.delete(String(to))) piece.push(to);
      pieces.push(piece);
    }
    pieces.sort((a, b) => b.length - a.length);
    if (!pieces.length) delete state.spaces[id];
    for (const piece of pieces.slice(1)) {
      const next = state.nextId++;
      state.spaces[next] = { ...state.spaces[id] };
      for (const [x, y] of piece) state.owner[y][x] = next;
    }
  }
  state.rounds = state.rounds.filter((piece) => squaresOfRound(piece).every(([x, y]) => state.owner[y][x] && !state.rough[y][x]));
  const opens = new Set();
  for (const line of borders(state)) {
    const [a, b] = floors(before, line);
    // A room drawn over part of a passage opens into the rest of it, but a building on open ground is walled all round.
    if ((a && a === b && kindOf(before, a) !== 'open' && !state.walls.has(line)) || state.opens.has(line)) opens.add(line);
  }
  state.opens = opens;
  for (const line of state.walls) {
    const [a, b] = floors(state, line);
    if (!a || a !== b) state.walls.delete(line);
  }
  const count = (one, line) => floors(one, line).filter(Boolean).length;
  fit(state, (line) => isBarrier(state, line) && count(state, line) >= count(before, line));
  for (const line of Object.keys(state.styles)) if (!isAcross(state, line) || !isBarrier(state, line)) delete state.styles[line];
  if (state.entrance && !canEnter(state, entranceLine(state.entrance))) state.entrance = null;
  state.exits = state.exits.filter((exit) => canEnter(state, entranceLine(exit)));
  state.things = state.things.filter((thing) => thing.kind === 'label' || fits(state, thing));
  return isNew ? state : changed(before, state);
}

const inside = (state, { x, y, width, height }) => {
  const [left, top] = [Math.max(1, x), Math.max(1, y)];
  const [right, bottom] = [Math.min(state.width - 1, x + width), Math.min(state.height - 1, y + height)];
  return right > left && bottom > top ? { x: left, y: top, width: right - left, height: bottom - top } : null;
};

/** Draws a room or a passage. Returns the new state, as every change here does, and leaves the old one alone. */
export function drawFloor(before, wanted, { rough = false, shape = 'square', ground = 'stone' } = {}) {
  const area = inside(before, wanted);
  if (!area) return before;
  const state = structuredClone(before);
  const passage = area.width === 1 || area.height === 1;
  const squares = squaresOfRound({ ...area, shape: passage ? 'square' : shape });
  const met = [...new Set(squares.map((square) => at(state, square)).filter(Boolean))].filter((id) => kindOf(state, id) === (passage ? 'passage' : 'room'));
  // Rooms join the oldest of those they overlap.
  const id = met.length ? Math.min(...met) : state.nextId++;
  state.spaces[id] ??= passage ? { passage } : {};
  for (const [y, row] of state.owner.entries()) for (const [x, other] of row.entries()) if (met.includes(other)) state.owner[y][x] = id;
  for (const [x, y] of squares) if (!passage || !state.owner[y][x]) {
    state.ground[y][x] = ground;
    state.owner[y][x] = id;
    state.rough[y][x] = rough;
  }
  if (passage) {
    squares.slice(1).forEach((square, i) => {
      const line = lineOf(squares[i], square);
      if (!state.doors.has(line)) unwall(state, line);
    });
  } else {
    const within = new Set(squares.map(String));
    // This covers any curves that are wholly inside it.
    state.rounds = state.rounds.filter((piece) => !squaresIn(piece).every((square) => within.has(String(square))));
    if (shape === 'round' && !rough) state.rounds.push({ ...area, shape });
    for (const line of state.walls) if (pairOf(readLine(line)).every((square) => within.has(String(square)))) state.walls.delete(line);
  }
  return settle(state, before);
}

/** Takes away whatever is on a line between two squares of floor. Two rooms, or two passages, become one. */
function unwall(state, line) {
  const [a, b] = floors(state, line);
  if (!a || !b || !isBarrier(state, line)) return;
  fit(state, (other) => other !== line);
  if (a === b) state.walls.delete(line);
  else if (kindOf(state, a) !== kindOf(state, b)) state.opens.add(line);
  else {
    // The rest of the wall between them stays.
    for (const other of borders(state)) {
      const ids = floors(state, other);
      if (other !== line && ids.includes(a) && ids.includes(b) && !state.opens.delete(other)) state.walls.add(other);
    }
    const [id, gone] = [Math.min(a, b), Math.max(a, b)];
    for (const row of state.owner) row.forEach((owner, x) => { if (owner === gone) row[x] = id; });
  }
}

/** The lines between two corners of the grid, along whichever way is longer. */
export function linesAlong([ax, ay], [bx, by]) {
  const across = Math.abs(bx - ax) >= Math.abs(by - ay);
  const [from, to] = across ? [Math.min(ax, bx), Math.max(ax, bx)] : [Math.min(ay, by), Math.max(ay, by)];
  return Array.from({ length: to - from }, (_, i) => (across ? { x: from + i, y: ay, side: 'north' } : { x: ax, y: from + i, side: 'west' }));
}

/** Adds walls of one style along some lines. If every one of them already has a wall of that style, takes them away. */
export function changeWalls(before, lines, style = 'smooth') {
  const keys = lines.map(keyOf).filter((line) => floors(before, line).every(Boolean));
  const state = structuredClone(before);
  if (keys.every((line) => isBarrier(before, line) && (!isAcross(before, line) || styleOf(before, line) === style))) keys.forEach((line) => unwall(state, line));
  else for (const line of keys) {
    const [a, b] = floors(state, line);
    if (a === b) state.walls.add(line);
    else state.opens.delete(line);
    state.styles[line] = style;
  }
  return settle(state, before);
}

/** Changes what some squares are made of. On rock, this makes open ground. 'none' takes paint away, which leaves stone in a room and rock anywhere else. */
function lay(before, squares, ground) {
  const state = structuredClone(before);
  for (const [x, y] of squares) if (isIndoors(before, [x, y])) state.ground[y][x] = ground === 'none' ? 'stone' : ground;
  const outside = squares.filter((square) => !isIndoors(before, square));
  if (ground === 'none') for (const [x, y] of outside) {
    state.owner[y][x] = 0;
    state.ground[y][x] = 'stone';
  } else if (outside.length) {
    // All open ground is joined up again here, with the walls across it kept, and settle() finds the separate parts.
    for (const line of borders(state)) if (isBarrier(state, line) && floors(state, line).every((id) => kindOf(state, id) === 'open')) state.walls.add(line);
    const ids = Object.keys(state.spaces).map(Number).filter((id) => state.spaces[id].open);
    const id = ids.length ? Math.min(...ids) : state.nextId++;
    state.spaces[id] = { open: true };
    for (const row of state.owner) row.forEach((owner, x) => { if (ids.includes(owner)) row[x] = id; });
    for (const [x, y] of outside) {
      state.owner[y][x] = id;
      state.ground[y][x] = ground;
    }
  }
  return settle(state, before);
}

const isOnMap = (state, [x, y]) => x >= 0 && y >= 0 && x < state.width && y < state.height;

/** Paints some squares, on the side of the walls that the first is on, so that painting up to a wall doesn't spill over it. */
export function paint(before, squares, ground) {
  const indoors = isIndoors(before, squares[0] ?? [-1, -1]);
  return lay(before, squares.filter((square) => isOnMap(before, square) && isIndoors(before, square) === indoors), ground);
}

/** Paints outwards from a square over everything that is the same as it, until something is in the way. */
export function fill(before, start, ground) {
  if (!isOnMap(before, start)) return before;
  const look = ([x, y]) => (before.owner[y][x] ? before.ground[y][x] : 'rock');
  const squares = [start];
  const seen = new Set([String(start)]);
  for (const square of squares) for (const to of beside(square)) {
    if (seen.has(String(to)) || !isOnMap(before, to) || look(to) !== look(start) || isBarrier(before, lineOf(square, to))) continue;
    seen.add(String(to));
    squares.push(to);
  }
  return lay(before, squares, ground);
}

export function eraseFloor(before, wanted) {
  const state = structuredClone(before);
  const covers = (x, y) => x >= wanted.x && y >= wanted.y && x < wanted.x + wanted.width && y < wanted.y + wanted.height;
  state.rounds = state.rounds.filter((piece) => !squaresIn(piece).some(([x, y]) => isIndoors(state, [x, y]) && covers(x, y)));
  for (const [x, y] of squaresIn(wanted)) if (at(state, [x, y])) {
    state.owner[y][x] = 0;
    state.rough[y][x] = false;
    state.ground[y][x] = 'stone';
  }
  state.things = state.things.filter((thing) => (thing.kind !== 'label' && !MARKS[thing.kind]) || !covers(...middleOf(thing)));
  return settle(state, before);
}

/** Whether a door or window can go on a line. A gap will do as well as a wall. */
export const canOpen = (state, line) => state.opens.has(keyOf(line)) || isBarrier(state, keyOf(line));

export const fittingOn = (state, line) => state.fittings.find(({ lines }) => lines.includes(keyOf(line))) ?? null;

/** The lines from one line along its wall, as far as a point. It stops where the wall does, or where another wall meets it. */
export function runAlong(state, line, [px, py]) {
  const [axis, to] = line.side === 'west' ? ['y', Math.floor(py)] : ['x', Math.floor(px)];
  const step = Math.sign(to - line[axis]);
  const sides = String(floors(state, keyOf(line)));
  const run = [line];
  while (run.at(-1)[axis] !== to) {
    const last = run.at(-1);
    const next = { ...last, [axis]: last[axis] + step };
    // The walls that could meet it at the corner between the two
    const { x, y } = step > 0 ? next : last;
    const crossing = line.side === 'west' ? [`${x - 1},${y},north`, `${x},${y},north`] : [`${x},${y - 1},west`, `${x},${y},west`];
    if (!canOpen(state, next) || String(floors(state, keyOf(next))) !== sides || crossing.some((other) => state.walls.has(other))) break;
    run.push(next);
  }
  return run;
}

/**
 * Puts one door or window along some lines, in place of any that are there. On a single line that has one already,
 * it takes that away if it is the same kind, and swaps it if not.
 */
export function changeOpening(before, lines, kind) {
  if (!lines.length || !lines.every((line) => canOpen(before, line))) return before;
  const state = structuredClone(before);
  const old = lines.length === 1 ? fittingOn(state, lines[0]) : null;
  if (old?.kind === kind) state.fittings.splice(state.fittings.indexOf(old), 1);
  else if (old) old.kind = kind;
  else {
    const keys = lines.map(keyOf);
    state.fittings = state.fittings.filter((other) => !other.lines.some((line) => keys.includes(line)));
    state.fittings.push({ kind, lines: keys });
    keys.forEach((line) => state.opens.delete(line));
  }
  fit(state);
  return changed(before, state);
}

// ---------- Objects and labels ----------

const covered = ({ x, y, width, height }) => squaresIn({ x: Math.floor(x), y: Math.floor(y), width: Math.ceil(x + width) - Math.floor(x), height: Math.ceil(y + height) - Math.floor(y) });

const middleOf = ({ x, y, width = 0, height = 0 }) => [x + width / 2, y + height / 2];

/** Objects can stand anywhere on the floor, clear of the walls and each other. The same goes for traps. Markers only have to be on the map. */
export function fits(state, thing) {
  const squares = covered(thing);
  if (MARKS[thing.kind]) return thing.x >= 0 && thing.y >= 0 && thing.x + thing.width <= state.width && thing.y + thing.height <= state.height;
  if (!squares.every((square) => at(state, square))) return false;
  const under = new Set(squares.map(String));
  if (squares.some((square) => beside(square).some((to) => under.has(String(to)) && isBarrier(state, lineOf(square, to))))) return false;
  return !state.things.some((other) => other.id !== thing.id && levelOf(other) === levelOf(thing)
    && thing.x < other.x + other.width && other.x < thing.x + thing.width && thing.y < other.y + other.height && other.y < thing.y + thing.height);
}

/** The nearest place that something of a kind can start. Stairs, slopes and numbers fill whole squares, and the rest go on halves. */
export const snap = (kind, n) => (STEPS[kind] || kind === 'number' ? Math.round(n) : Math.round(n * 2) / 2);

/** An object of some kind with its middle near a point. */
export function objectAt(kind, px, py) {
  const [width, height] = OBJECTS[kind] ?? TRAPS[kind] ?? STEPS[kind] ?? MARKS[kind];
  return { kind, x: snap(kind, px - width / 2), y: snap(kind, py - height / 2), width, height, ...(kind === 'arrow' && { turn: 3 }) };
}

/** An object stretched over every half square between two points. Stairs and slopes go down the way they are dragged, and arrows point that way. */
export function objectOver(kind, [ax, ay], [bx, by]) {
  if (kind === 'number') return objectAt(kind, bx, by); // always the same size
  const size = STEPS[kind] ? 1 : 0.5;
  const span = (a, b) => [Math.floor(Math.min(a, b) / size) * size, (Math.floor(Math.max(a, b) / size) + 1) * size];
  const [[x, right], [y, bottom]] = [span(ax, bx), span(ay, by)];
  const area = { kind, x, y, width: right - x, height: bottom - y };
  if (!STEPS[kind] && !MARKS[kind]) return area;
  const isAcross = Math.abs(bx - ax) > Math.abs(by - ay);
  const turn = isAcross ? (bx > ax ? 3 : 1) : (by < ay ? 2 : 0);
  if (STEPS[kind]) return { ...area, turn };
  // An arrow is as long as the drag, but always as wide.
  const start = objectAt(kind, ax, ay);
  return { ...area, ...(isAcross ? { y: start.y, height: start.height } : { x: start.x, width: start.width }), turn };
}

export function addThing(before, thing) {
  if (thing.kind !== 'label' && !fits(before, thing)) return before;
  const state = structuredClone(before);
  state.things.push({ ...thing, id: state.nextId++ });
  return state;
}

export function changeThing(before, id, changes) {
  const state = structuredClone(before);
  const thing = state.things.find((other) => other.id === id);
  Object.assign(thing, changes);
  return thing.kind === 'label' || fits(state, thing) ? state : before;
}

/** Turns an object by a quarter, or by a half if there is no space for that. */
export function turnThing(before, id) {
  const { kind, x, y, width, height, turn = 0 } = before.things.find((thing) => thing.id === id);
  const middle = { x: snap(kind, x + width / 2 - height / 2), y: snap(kind, y + height / 2 - width / 2) };
  for (const place of [middle, { x, y }]) {
    const state = changeThing(before, id, { ...place, width: height, height: width, turn: (turn + 1) % 4 });
    if (state !== before) return state;
  }
  return changeThing(before, id, { turn: (turn + 2) % 4 });
}

export const removeThing = (before, id) => ({ ...structuredClone(before), things: before.things.filter((thing) => thing.id !== id) });

/** Makes the map bigger or smaller at its right and bottom edges. Whatever no longer fits is cut off. */
export function resize(before, width, height) {
  if (width === before.width && height === before.height) return before;
  const cut = structuredClone(before);
  for (const [x, y] of squaresIn({ x: 0, y: 0, width: before.width, height: before.height })) {
    // Rooms stop a square short of the edge, as they do when they are drawn.
    const spare = isIndoors(before, [x, y]) ? 1 : 0;
    if ((width < before.width && x >= width - spare) || (height < before.height && y >= height - spare)) {
      cut.owner[y][x] = 0;
      cut.rough[y][x] = false;
      cut.ground[y][x] = 'stone';
    }
  }
  cut.things = cut.things.filter(({ kind, x, y, width: across = 0, height: down = 0 }) => (kind !== 'label' && !MARKS[kind]) || (x + across <= width && y + down <= height));
  const state = structuredClone(settle(cut, before));
  const fitted = (rows, value) => grid(width, height, value).map((row, y) => row.map((other, x) => rows[y]?.[x] ?? other));
  return { ...state, width, height, owner: fitted(state.owner, 0), rough: fitted(state.rough, false), ground: fitted(state.ground, 'stone') };
}

// ---------- The way in ----------

/** The way in can go on any line with floor on one side of it, and rock or the edge of the map on the other. */
export const canEnter = (state, line) => floors(state, keyOf(line)).filter(Boolean).length === 1;

const OUTWARDS = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };
export const entranceLine = ({ x, y, side }) => ({ x: x + (side === 'east' ? 1 : 0), y: y + (side === 'south' ? 1 : 0), side: ['west', 'east'].includes(side) ? 'west' : 'north' });

const isOn = (line) => (way) => Boolean(way) && keyOf(entranceLine(way)) === keyOf(line);
/** The entrance or exit on a line, as the `kind` says. */
export const wayOn = (state, kind, line) => (kind === 'exit' ? state.exits : [state.entrance]).find(isOn(line)) ?? null;

/** Moves the way in to a line, or takes it away if it is there already. It takes the place of an exit. */
export function changeEntrance(before, line) {
  if (!canEnter(before, line)) return before;
  const entrance = wayOn(before, 'entrance', line) ? null : wayAt(before, line);
  return { ...structuredClone(before), entrance, exits: before.exits.filter((exit) => !isOn(line)(exit)) };
}

/** Adds an exit on a line, or takes it away if there is one already. `from` is the line of one that is being moved there. */
export function changeExit(before, line, from = null) {
  if (!canEnter(before, line)) return before;
  const exits = before.exits.filter((exit) => !isOn(line)(exit) && !(from && isOn(from)(exit)));
  if (!wayOn(before, 'exit', line)) exits.push(wayAt(before, line));
  return { ...structuredClone(before), entrance: isOn(line)(before.entrance) ? null : before.entrance, exits };
}

/** The square by a line that can be entered, and the side of it that the line is on. */
function wayAt(before, line) {
  const [first, second] = pairOf(line);
  const isFirst = Boolean(at(before, first)); // the square to the left or above
  const [x, y] = isFirst ? first : second;
  const side = line.side === 'west' ? (isFirst ? 'east' : 'west') : (isFirst ? 'south' : 'north');
  return { x, y, side };
}

// ---------- Numbers ----------

/** What each number says, by its id. */
export const numbersOf = (state) => new Map(state.things.filter(({ kind }) => kind === 'number').map(({ id }, i) => [id, i + 1]));

/** Adds a number for each of some rooms, in order. Each goes on its `label`, or if there isn't one, on the free square nearest the middle of the room. */
export function numbered(before, spots) {
  const state = structuredClone(before);
  const taken = new Set(before.things.filter(({ kind }) => kind !== 'label').flatMap(covered).map(String));
  const middle = (id) => {
    const squares = squaresOf(before, id);
    const box = boxOf(squares);
    const far = ([x, y]) => Math.hypot(x - box.x - (box.width - 1) / 2, y - box.y - (box.height - 1) / 2);
    const free = squares.filter((square) => !taken.has(String(square)));
    return (free.length ? free : squares).reduce((best, square) => (far(square) < far(best) ? square : best));
  };
  for (const { id, label } of spots) {
    if (!label && !before.spaces[id]) continue;
    const [x, y] = label ? [label.x, label.y] : middle(id);
    state.things.push({ ...objectAt('number', x + 0.5, y + 0.5), turn: 0, id: state.nextId++ });
  }
  return state;
}

// ---------- Moving and resizing rooms ----------

/** The room or passage at a point, which is null for rock and open ground. */
export const roomAt = (state, square) => (isIndoors(state, square) ? at(state, square) : null);
export const isPassage = (state, id) => Boolean(state.spaces[id]?.passage);

/** Every line round a room, each with a square inside and the way out of it. */
export const edgeOf = (state, id) => squaresOf(state, id).flatMap(([x, y]) => Object.values(OUTWARDS)
  .filter(([dx, dy]) => at(state, [x + dx, y + dy]) !== id)
  .map((out) => ({ ...readLine(lineOf([x, y], [x + out[0], y + out[1]])), square: [x, y], out })));

/** The box of a room that can be resized, and whether it is round. Null for one with any other shape. */
export function boxOfRoom(state, id) {
  const squares = squaresOf(state, id);
  if (!squares.length) return null;
  const box = boxOf(squares);
  const curves = roundsOf(state, id);
  if (curves.length > 1 || curves.some((piece) => piece.x !== box.x || piece.y !== box.y || piece.width !== box.width || piece.height !== box.height)) return null;
  const own = new Set(squares.map(String));
  const fills = (shape) => { const all = squaresOfRound({ ...box, shape }); return all.length === own.size && all.every((square) => own.has(String(square))); };
  const shape = curves[0]?.shape ?? (fills('square') ? 'square' : 'round');
  return fills(shape) ? { ...box, shape } : null;
}

const roundsOf = (state, id) => state.rounds.filter((piece) => squaresOfRound(piece).every((square) => at(state, square) === id));

export function moveRoom(before, id, dx, dy) {
  if (!dx && !dy) return before;
  const shift = (place) => ({ ...place, x: place.x + dx, y: place.y + dy });
  const isMine = (square) => at(before, square) === id;
  return place(before, id, {
    squares: squaresOf(before, id).map((from) => ({ from, to: [from[0] + dx, from[1] + dy] })),
    rounds: roundsOf(before, id).map(shift), line: shift, inner: shift,
    thing: (thing) => ((thing.kind === 'label' ? isMine([Math.floor(thing.x), Math.floor(thing.y)]) : covered(thing).every(isMine)) ? shift(thing) : thing),
  });
}

/** Changes the box of a room. What is in it stays where it is, and doors go with their walls. */
export function resizeRoom(before, id, { x, y, width, height }) {
  const old = boxOfRoom(before, id);
  if (!old || (isPassage(before, id) ? Math.min(width, height) !== 1 : Math.min(width, height) < 2)) return before;
  if (['x', 'y', 'width', 'height'].every((key) => old[key] === { x, y, width, height }[key])) return before;
  const mine = squaresOf(before, id);
  const area = { x, y, width, height, shape: old.shape };
  const clamp = (n, from, size) => Math.max(from, Math.min(from + size - 1, n));
  // New floor is like the nearest that was there.
  const nearest = (to) => {
    const close = [clamp(to[0], old.x, old.width), clamp(to[1], old.y, old.height)];
    if (at(before, close) === id) return close;
    return mine.reduce((best, square) => (Math.hypot(square[0] - to[0], square[1] - to[1]) < Math.hypot(best[0] - to[0], best[1] - to[1]) ? square : best));
  };
  const same = (thing) => thing;
  return place(before, id, {
    squares: squaresOfRound(area).map((to) => ({ from: nearest(to), to })),
    rounds: roundsOf(before, id).length ? [area] : [],
    line: (line, [dx, dy]) => ({
      ...line,
      x: line.x + (dx < 0 ? x - old.x : dx > 0 ? x + width - old.x - old.width : 0),
      y: line.y + (dy < 0 ? y - old.y : dy > 0 ? y + height - old.y - old.height : 0),
    }),
    inner: same, thing: same,
  });
}

export const removeRoom = (before, id) => place(before, id, { squares: [], rounds: [], line: (line) => line, inner: (line) => line, thing: (thing) => thing });

/**
 * Puts a room down somewhere else. `squares` say where each comes from, and the rest say where everything on it goes.
 * It can cover open ground and passages, but not other rooms. Passages that led to it are made longer to reach it, if it is still in line.
 * It does nothing if there is no space, or if that would leave an object with nowhere to stand.
 */
function place(before, id, { squares, rounds, line: moveLine, inner, thing }) {
  const canCover = (other) => !other || other === id || kindOf(before, other) === 'open' || (kindOf(before, id) === 'room' && kindOf(before, other) === 'passage');
  if (!squares.every(({ to: [x, y] }) => x > 0 && y > 0 && x < before.width - 1 && y < before.height - 1 && canCover(at(before, [x, y])))) return before;
  const state = structuredClone(before);
  const edge = edgeOf(before, id);
  const old = squaresOf(before, id);

  // What it leaves behind is open ground if that is most of what is round it, and rock if not.
  const beyond = edge.map(({ square: [x, y], out: [dx, dy] }) => [x + dx, y + dy]);
  const open = beyond.filter((square) => isOpenGround(before, square));
  const [openX, openY] = open.length * 2 > beyond.length ? open[0] : [];
  const putDown = ([x, y], from) => {
    state.owner[y][x] = from ? at(before, from) : 0;
    state.rough[y][x] = from ? before.rough[from[1]][from[0]] : false;
    state.ground[y][x] = from ? before.ground[from[1]][from[0]] : 'stone';
  };
  for (const square of old) putDown(square, openX === undefined ? null : [openX, openY]);
  for (const { from, to } of squares) putDown(to, from);
  const mine = new Set(squares.map(({ to }) => String(to)));
  const isBorder = (key) => pairOf(readLine(key)).filter((square) => mine.has(String(square))).length === 1;
  state.rounds = [...state.rounds.filter((piece) => !roundsOf(before, id).some((other) => JSON.stringify(other) === JSON.stringify(piece))), ...rounds];

  // Everything on the lines of the room goes with them.
  const moved = new Map(edge.map((one) => { const { square, out, ...line } = one; return [keyOf(line), keyOf(moveLine(line, out))]; }));
  for (const key of before.walls) if (floors(before, key)[0] === id) moved.set(key, keyOf(inner(readLine(key))));
  for (const key of moved.keys()) for (const list of [state.opens, state.walls]) list.delete(key);
  for (const key of moved.keys()) delete state.styles[key];
  for (const [from, to] of moved) {
    if (before.walls.has(from)) state.walls.add(to);
    if (before.styles[from]) state.styles[to] = before.styles[from];
  }

  // Passages that led to it carry on straight until they meet it again, and take their doors with them.
  const isLoose = (square) => ['rock', 'open'].includes(kindOf(state, at(state, square)));
  for (const { square: [x, y], out: [dx, dy], ...line } of kindOf(before, id) === 'room' ? edge : []) {
    const key = keyOf(line);
    const passage = at(before, [x + dx, y + dy]);
    if (kindOf(before, passage) !== 'passage' || !(before.opens.has(key) || before.doors.has(key))) continue;
    const step = (n) => [x + dx * n, y + dy * n]; // outwards from the square inside
    let n = 0;
    if (mine.has(String(step(0)))) while (mine.has(String(step(n + 1)))) n++;
    else do n--; while (isLoose(step(n)) && isOnMap(state, step(n)));
    if (!mine.has(String(step(n)))) continue;
    if (n < 0) for (let i = n + 1; i <= 0; i++) putDown(step(i), [x + dx, y + dy]);
    else if (at(state, step(n + 1)) !== passage) continue;
    moved.set(key, lineOf(step(n), step(n + 1)));
  }
  for (const key of before.opens) if (moved.has(key)) {
    const to = moved.get(key);
    const [a, b] = floors(state, to);
    if (a && b && kindOf(state, a) !== kindOf(state, b)) state.opens.add(to);
  }
  const taken = new Set();
  const going = [];
  for (const { kind, lines } of before.fittings) if (lines.every((key) => moved.has(key))) {
    const to = lines.map((key) => moved.get(key));
    if (!to.every((key) => (isBorder(key) || state.walls.has(key)) && !taken.has(key))) continue;
    going.push({ kind, lines: to });
    for (const key of to) taken.add(key);
  }
  state.fittings = [...before.fittings.filter(({ lines }) => !lines.some((key) => moved.has(key) || taken.has(key))), ...going];
  for (const key of taken) state.opens.delete(key);

  state.things = state.things.map(thing);
  // A room that is taken away takes its markers with it.
  if (!squares.length) state.things = state.things.filter((one) => !MARKS[one.kind] || !covered(one).every((square) => at(before, square) === id));
  const follow = (way) => {
    const door = moved.get(keyOf(entranceLine(way)));
    if (!door || at(before, [way.x, way.y]) !== id) return way;
    const [dx, dy] = OUTWARDS[way.side];
    const line = readLine(door);
    return { ...way, x: line.x - (dx > 0 ? 1 : 0), y: line.y - (dy > 0 ? 1 : 0) };
  };
  state.entrance = before.entrance && follow(before.entrance);
  state.exits = before.exits.map(follow);
  fit(state);
  const next = settle(state, structuredClone(state), true);
  return squares.length && next.things.length !== before.things.length ? before : changed(before, next);
}

/** Moves one side or corner of a box to a point. `handle` has the first letter of each side that moves, such as 'nw'. */
export function stretch({ x, y, width, height }, handle, [px, py], step = 1) {
  const snapTo = (n) => Math.round(n / step) * step;
  let [left, top, right, bottom] = [x, y, x + width, y + height];
  if (handle.includes('w')) left = Math.min(snapTo(px), right - step);
  if (handle.includes('e')) right = Math.max(snapTo(px), left + step);
  if (handle.includes('n')) top = Math.min(snapTo(py), bottom - step);
  if (handle.includes('s')) bottom = Math.max(snapTo(py), top + step);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

// ---------- What the players see ----------

/** The spaces that can only be got to by a secret door. */
function hiddenSpaces(state) {
  const secret = new Set(state.fittings.filter(({ kind }) => kind === 'secret').flatMap(({ lines }) => lines));
  // A window counts as a way through, as it can be seen through.
  const links = borders(state).filter((line) => state.opens.has(line) || state.doors.has(line) || state.windows.has(line));
  /** The spaces that are joined together by some lines, as one set for each group of them. */
  const groups = (lines) => {
    const pairs = [...new Set(lines.map((line) => String(floors(state, line))))].map((pair) => pair.split(',').map(Number));
    const left = new Set(Object.keys(state.spaces).map(Number));
    return [...left].filter((id) => left.has(id)).map((id) => {
      const group = new Set([id]);
      for (const one of group) {
        left.delete(one);
        for (const pair of pairs) if (pair.includes(one)) pair.forEach((other) => group.add(other));
      }
      return group;
    });
  };
  const sizes = {};
  for (const id of state.owner.flat()) sizes[id] = (sizes[id] ?? 0) + 1;
  const size = (ids) => [...ids].reduce((sum, id) => sum + sizes[id], 0);
  const start = state.entrance && at(state, [state.entrance.x, state.entrance.y]);
  const known = groups(links.filter((line) => !secret.has(line)));
  // The players know the part with the way in. Anywhere that isn't joined to that, they know the biggest part.
  return new Set(groups(links).flatMap((whole) => {
    const parts = known.filter((part) => whole.has([...part][0]));
    const seen = parts.find((part) => part.has(start)) ?? parts.reduce((best, part) => (size(part) > size(best) ? part : best));
    return [...whole].filter((id) => !seen.has(id));
  }));
}

/** The map without its secret doors, or anything that can only be got to by one. The rest is just as it was. */
export function withoutSecrets(before) {
  if (!before.fittings.some(({ kind }) => kind === 'secret')) return before;
  const state = structuredClone(before);
  const hidden = hiddenSpaces(state);
  state.fittings = state.fittings.filter(({ kind }) => kind !== 'secret');
  state.things = state.things.filter((thing) => (thing.kind !== 'label' && !MARKS[thing.kind]) || !hidden.has(at(state, middleOf(thing).map(Math.floor))));
  for (const [x, y] of squaresIn({ x: 0, y: 0, width: state.width, height: state.height })) if (hidden.has(state.owner[y][x])) {
    state.owner[y][x] = 0;
    state.rough[y][x] = false;
    state.ground[y][x] = 'stone';
  }
  return tidy(state);
}

// ---------- For drawing ----------

/** The rooms, and every wall, door and window. */
export function layout(state) {
  const rooms = [];
  for (const [id, space] of Object.entries(state.spaces)) {
    if (space.passage || space.open) continue;
    rooms.push({ id: Number(id), ...boxOf(squaresOf(state, Number(id))) });
  }
  const fitted = (line) => state.doors.has(line) || state.windows.has(line);
  const walls = [...borders(state).filter((line) => !state.opens.has(line)), ...state.walls].filter((line) => !fitted(line)).map(readLine);
  // Each door or window starts at its top or left end.
  const fittings = state.fittings.map(({ kind, lines }) => ({ kind, ...lines.map(readLine).reduce((a, b) => (a.x + a.y < b.x + b.y ? a : b)), length: lines.length }));
  return { rooms, walls, doors: [...state.doors].map(readLine), windows: [...state.windows].map(readLine), fittings };
}
