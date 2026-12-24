// A try-out, not part of the map maker: rooms made by drawing and erasing floor, with walls that follow from it.
//   A shape one square wide is a passage. It opens into whatever it is drawn through, and has no number.
//   Any other shape is a room. It joins the rooms it overlaps. Rooms that only touch have a wall between them.
//   Walls can also be added along the lines of the grid. One that closes off part of a room makes two rooms of it.
//   Outdoor, water or path painted on rock is open ground. It has no number, and no walls but those of what stands on it.
//   Paint and rough walls belong to the squares, so a room can have some of each.
import { inRound } from '../maps/map-lines.js';
import { openMap } from '../maps/map.js';

export const OBJECTS = { pillar: [1, 1], rock: [1, 1], table: [2, 1], chair: [0.5, 0.5] }; // width and height in squares, unless dragged out to another size
export const TRAPS = { spike: [1, 1], pit: [1, 1], ward: [1, 1], plate: [1, 1] };
/** What is drawn first, and so is underneath. Traps are part of the floor, so objects can stand on them. */
export const levelOf = ({ kind }) => (TRAPS[kind] ? 0 : OBJECTS[kind] ? 1 : 2);

export const GROUNDS = ['indoor', 'outdoor', 'water', 'path'];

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

/**
 * `owner` has the id of the room or passage on each square, or 0 for rock. `opens` are gaps between two of them.
 * `rounds` are the boxes round each curved piece of floor, which last until some of that piece changes.
 * `walls` are those added within one of them. `doors` and `windows` are always on a wall of some kind.
 */
export const blank = (width = 30, height = 20) => ({
  width, height, seed: 'blank', entrance: null, nextId: 1, spaces: {}, things: [], rounds: [],
  opens: new Set(), walls: new Set(), doors: new Set(), windows: new Set(),
  owner: grid(width, height, 0), rough: grid(width, height, false), ground: grid(width, height, 'indoor'),
});

function boxOf(squares) {
  const [xs, ys] = [squares.map(([x]) => x), squares.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
}

/** The whole squares of a curved piece of floor. */
export const squaresOfRound = (piece) => squaresIn(piece).filter(([x, y]) => piece.shape !== 'round' || inRound(piece, x, y));

export function generated(seed) {
  const file = openMap({ seed, width: 30, height: 20, rooms: 5, environment: 'indoors', origin: 'construct' }).save();
  const state = { ...blank(), seed, entrance: file.entrance };
  for (const { shape, squares } of file.rooms) {
    const id = state.nextId++;
    state.spaces[id] = {};
    const mine = squares.flatMap(([x, y, count]) => Array.from({ length: count }, (_, n) => [x + n, y]));
    for (const [x, y] of mine) state.owner[y][x] = id;
    if (shape === 'round' || shape === 'rounded') state.rounds.push({ ...boxOf(mine), shape });
  }
  const loose = ([x, y]) => file.rows[y]?.[x] !== undefined && file.rows[y][x] !== '#' && !state.owner[y][x];
  for (const start of squaresIn({ x: 0, y: 0, width: 30, height: 20 })) {
    if (!loose(start)) continue;
    const id = state.nextId++;
    state.spaces[id] = { passage: true };
    const group = [start];
    state.owner[start[1]][start[0]] = id;
    for (const square of group) for (const to of beside(square)) if (loose(to)) {
      state.owner[to[1]][to[0]] = id;
      group.push(to);
    }
  }
  const shut = new Set(file.walls.map((line) => line.replaceAll('.', ',')));
  state.doors = new Set(file.doors.map((line) => line.replaceAll('.', ',')));
  for (const line of borders(state)) if (!shut.has(line) && !state.doors.has(line)) state.opens.add(line);
  return state;
}

export const at = (state, [x, y]) => state.owner[y]?.[x] ?? 0;
/** 'rock', 'open', 'passage' or 'room', for the number of a space. */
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

const LAYERS = ['owner', 'rough', 'ground'];
const LINES = ['opens', 'walls', 'doors', 'windows'];
/** The new state, or the old one if they come to the same. */
const changed = (before, state) => (JSON.stringify(before.rounds) === JSON.stringify(state.rounds) && LAYERS.every((key) => String(before[key]) === String(state[key]))
  && LINES.every((key) => before[key].size === state[key].size && [...before[key]].every((line) => state[key].has(line))) ? before : state);

const squaresOf = (state, id) => squaresIn({ x: 0, y: 0, width: state.width, height: state.height }).filter((square) => at(state, square) === id);

/** Works out again everything that follows from the floor, once some of it has changed. */
function settle(state, before) {
  // Parts of a room that have been cut off from each other become rooms of their own. The biggest keeps the number.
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
  for (const set of [state.doors, state.windows]) for (const line of set) {
    if (!isBarrier(state, line) || count(state, line) < count(before, line)) set.delete(line);
  }
  if (state.entrance && !at(state, [state.entrance.x, state.entrance.y])) state.entrance = null;
  state.things = state.things.filter((thing) => thing.kind === 'label' || fits(state, thing));
  return changed(before, state);
}

const inside = (state, { x, y, width, height }) => {
  const [left, top] = [Math.max(1, x), Math.max(1, y)];
  const [right, bottom] = [Math.min(state.width - 1, x + width), Math.min(state.height - 1, y + height)];
  return right > left && bottom > top ? { x: left, y: top, width: right - left, height: bottom - top } : null;
};

/** Draws a room or a passage. Returns the new state, as every change here does, and leaves the old one alone. */
export function drawFloor(before, wanted, { rough = false, shape = 'square' } = {}) {
  const area = inside(before, wanted);
  if (!area) return before;
  const state = structuredClone(before);
  const passage = area.width === 1 || area.height === 1;
  const squares = squaresOfRound({ ...area, shape: passage ? 'square' : shape });
  const met = [...new Set(squares.map((square) => at(state, square)).filter(Boolean))].filter((id) => kindOf(state, id) === (passage ? 'passage' : 'room'));
  // Rooms join the lowest number of those they overlap, so that numbers don't jump about.
  const id = met.length ? Math.min(...met) : state.nextId++;
  state.spaces[id] ??= passage ? { passage } : {};
  for (const [y, row] of state.owner.entries()) for (const [x, other] of row.entries()) if (met.includes(other)) state.owner[y][x] = id;
  for (const [x, y] of squares) if (!passage || !state.owner[y][x]) {
    if (isOpenGround(state, [x, y])) state.ground[y][x] = 'indoor'; // a building on it has a floor of its own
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
  state.doors.delete(line);
  state.windows.delete(line);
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

/** Adds walls along some lines, or takes them away if every one of them already has a wall. */
export function changeWalls(before, lines) {
  const keys = lines.map(keyOf).filter((line) => floors(before, line).every(Boolean));
  const state = structuredClone(before);
  if (keys.every((line) => isBarrier(before, line))) keys.forEach((line) => unwall(state, line));
  else for (const line of keys) {
    const [a, b] = floors(state, line);
    if (a === b) state.walls.add(line);
    else state.opens.delete(line);
  }
  return settle(state, before);
}

/**
 * Paints some squares. On rock, anything but indoor floor makes open ground. It all stays on the side of the walls
 * that the first square is on, so that painting up to a wall doesn't spill over it.
 */
export function paint(before, squares, ground) {
  const state = structuredClone(before);
  const indoors = isIndoors(before, squares[0] ?? [-1, -1]);
  const wanted = squares.filter(([x, y]) => x >= 0 && y >= 0 && x < state.width && y < state.height && isIndoors(before, [x, y]) === indoors);
  if (indoors) for (const [x, y] of wanted) state.ground[y][x] = ground;
  else if (ground !== 'indoor') {
    // All open ground is joined up again here, with the walls across it kept, and settle() finds the separate parts.
    for (const line of borders(state)) if (isBarrier(state, line) && floors(state, line).every((id) => kindOf(state, id) === 'open')) state.walls.add(line);
    const ids = Object.keys(state.spaces).map(Number).filter((id) => state.spaces[id].open);
    const id = ids.length ? Math.min(...ids) : state.nextId++;
    state.spaces[id] = { open: true };
    for (const row of state.owner) row.forEach((owner, x) => { if (ids.includes(owner)) row[x] = id; });
    for (const [x, y] of wanted) {
      state.owner[y][x] = id;
      state.ground[y][x] = ground;
    }
  }
  return settle(state, before);
}

/** Every square of the room or passage that a square is in. */
export const roomAt = (state, square) => (at(state, square) ? squaresOf(state, at(state, square)) : []);

export function eraseFloor(before, wanted) {
  const state = structuredClone(before);
  const covers = (x, y) => x >= wanted.x && y >= wanted.y && x < wanted.x + wanted.width && y < wanted.y + wanted.height;
  state.rounds = state.rounds.filter((piece) => !squaresIn(piece).some(([x, y]) => isIndoors(state, [x, y]) && covers(x, y)));
  for (const [x, y] of squaresIn(wanted)) if (at(state, [x, y])) {
    state.owner[y][x] = 0;
    state.rough[y][x] = false;
    state.ground[y][x] = 'indoor';
  }
  state.things = state.things.filter((thing) => thing.kind !== 'label' || !covers(thing.x, thing.y));
  return settle(state, before);
}

/** Whether a door or window can go on a line. A gap will do as well as a wall. */
export const canOpen = (state, line) => state.opens.has(keyOf(line)) || isBarrier(state, keyOf(line));

/** Adds a door or a window, or takes it away. Each takes the place of the other. */
export function toggleOpening(before, line, kind) {
  if (!canOpen(before, line)) return before;
  const state = structuredClone(before);
  const key = keyOf(line);
  const [set, other] = kind === 'door' ? [state.doors, state.windows] : [state.windows, state.doors];
  if (!set.delete(key)) {
    set.add(key);
    other.delete(key);
    state.opens.delete(key);
  }
  return state;
}

// ---------- Objects and labels ----------

const covered = ({ x, y, width, height }) => squaresIn({ x: Math.floor(x), y: Math.floor(y), width: Math.ceil(x + width) - Math.floor(x), height: Math.ceil(y + height) - Math.floor(y) });

/** Objects can stand anywhere on the floor, clear of the walls and each other. The same goes for traps. */
export function fits(state, thing) {
  const squares = covered(thing);
  if (!squares.every((square) => at(state, square))) return false;
  const under = new Set(squares.map(String));
  if (squares.some((square) => beside(square).some((to) => under.has(String(to)) && isBarrier(state, lineOf(square, to))))) return false;
  return !state.things.some((other) => other.id !== thing.id && levelOf(other) === levelOf(thing)
    && thing.x < other.x + other.width && other.x < thing.x + thing.width && thing.y < other.y + other.height && other.y < thing.y + thing.height);
}

/** An object of some kind with its middle near a point, on the nearest half square. */
export function objectAt(kind, px, py) {
  const [width, height] = OBJECTS[kind] ?? TRAPS[kind];
  return { kind, x: Math.round((px - width / 2) * 2) / 2, y: Math.round((py - height / 2) * 2) / 2, width, height };
}

/** An object stretched over every half square between two points. */
export function objectOver(kind, [ax, ay], [bx, by]) {
  const [x, y] = [Math.floor(Math.min(ax, bx) * 2) / 2, Math.floor(Math.min(ay, by) * 2) / 2];
  return { kind, x, y, width: Math.floor(Math.max(ax, bx) * 2) / 2 + 0.5 - x, height: Math.floor(Math.max(ay, by) * 2) / 2 + 0.5 - y };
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
  const { x, y, width, height, turn = 0 } = before.things.find((thing) => thing.id === id);
  const middle = { x: Math.round((x + width / 2 - height / 2) * 2) / 2, y: Math.round((y + height / 2 - width / 2) * 2) / 2 };
  for (const place of [middle, { x, y }]) {
    const state = changeThing(before, id, { ...place, width: height, height: width, turn: (turn + 1) % 4 });
    if (state !== before) return state;
  }
  return changeThing(before, id, { turn: (turn + 2) % 4 });
}

export const removeThing = (before, id) => ({ ...structuredClone(before), things: before.things.filter((thing) => thing.id !== id) });

// ---------- For drawing ----------

/** The rooms, with where their numbers go, and every wall, door and window. */
export function layout(state) {
  const taken = new Set(state.things.filter((thing) => thing.kind !== 'label').flatMap(covered).map(String));
  const rooms = [];
  for (const [id, space] of Object.entries(state.spaces)) {
    if (space.passage || space.open) continue;
    const squares = squaresOf(state, Number(id));
    const box = boxOf(squares);
    const far = ([x, y]) => Math.hypot(x - box.x - (box.width - 1) / 2, y - box.y - (box.height - 1) / 2);
    const free = squares.filter((square) => !taken.has(String(square)));
    const [x, y] = (free.length ? free : squares).reduce((best, square) => (far(square) < far(best) ? square : best));
    rooms.push({ id: Number(id), number: rooms.length + 1, ...box, label: { x, y } });
  }
  const fitted = (line) => state.doors.has(line) || state.windows.has(line);
  const walls = [...borders(state).filter((line) => !state.opens.has(line)), ...state.walls].filter((line) => !fitted(line)).map(readLine);
  return { rooms, walls, doors: [...state.doors].map(readLine), windows: [...state.windows].map(readLine) };
}
