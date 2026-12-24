// How each kind of map is laid out. Each fills in the board and returns the square people come in by.
import { between, edgeBetween } from './map.js';

const middle = (x, y, width, height) => ({ x: x + Math.floor(width / 2), y: y + Math.floor(height / 2) });

function claim(board, room, tile = '.') {
  for (const [x, y] of room.squares) {
    board.put(x, y, tile);
    board.owner[y][x] = room;
  }
}

const rectangle = (x, y, width, height) => Array.from({ length: width * height }, (_, i) => [x + (i % width), y + Math.floor(i / width)]);

/** Joins two underground rooms. `rough` makes the way wander, and `starts` limits where it can leave a room. */
function dig({ board, a, b, rough = () => 0, starts = (room) => room.squares }) {
  const { owner, sides, at } = board;
  const ends = new Set(starts(b).map(String));
  const path = board.route(starts(a), (x, y) => ends.has(`${x},${y}`), (x, y) => {
    if (owner[y][x]) return ends.has(`${x},${y}`) ? 1 : null;
    if (!board.inner(x, y)) return null;
    // Keeps clear of other rooms, and doesn't run along the walls of these two.
    const near = sides(x, y).map(([nx, ny]) => owner[ny][nx]).filter(Boolean);
    return (at(x, y) === '.' ? 1 : 2) + rough(x, y) + (near.some((room) => room !== a && room !== b) ? 40 : near.length ? 4 : 0);
  });
  for (const [x, y] of path) if (at(x, y) === '#') board.put(x, y, '.');
  return path;
}

/** A straight way in from the edge, which never leaves the first room's own cell. */
function digEntrance({ board, room, edge }) {
  const path = [];
  let [x, y] = edge.start(room.label);
  for (; board.owner[y][x] !== room; x += edge.step[0], y += edge.step[1]) {
    path.push([x, y]);
    board.put(x, y, '.');
  }
  return [...path, [x, y]];
}

const DIRECTIONS = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };

/** Stairs up or down out of a room, two squares long, against a wall and clear of the ways in. */
function addStairs({ board, room, next, avoid }) {
  // Curved walls cut across some squares, and stairs have to fit in whole ones.
  const { x: left, y: top, width, height, shape } = room;
  const isRock = (sx, sy) => board.at(sx, sy) === '#';
  const whole = (sx, sy) => {
    // The wall of a cave cuts across any square with rock on two sides that meet.
    if (shape === 'cave') return !((isRock(sx - 1, sy) || isRock(sx + 1, sy)) && (isRock(sx, sy - 1) || isRock(sx, sy + 1)));
    if (shape === 'rounded') return !((sx === left || sx === left + width - 1) && (sy === top || sy === top + height - 1));
    return shape !== 'round' || Math.hypot(Math.abs(sx + 0.5 - left - width / 2) + 0.5, Math.abs(sy + 0.5 - top - height / 2) + 0.5) <= width / 2;
  };
  const options = [];
  for (const [x, y] of room.squares) for (const [direction, [dx, dy]] of Object.entries(DIRECTIONS)) {
    const pair = [[x, y], [x - dx, y - dy]];
    const inRoom = (sx, sy) => board.owner[sy]?.[sx] === room && board.at(sx, sy) === '.' && whole(sx, sy);
    const atWall = board.at(x + dx, y + dy) === '#' || (shape === 'round' && !whole(x + dx, y + dy));
    if (!atWall || !pair.every(([sx, sy]) => inRoom(sx, sy) && !board.isLabel(sx, sy))) continue;
    if (pair.some(([sx, sy]) => avoid.some(([ax, ay]) => Math.abs(ax - sx) + Math.abs(ay - sy) <= 1))) continue;
    // In a corner is best, as it leaves the most floor.
    const beside = [[x + dy, y + dx], [x - dy, y - dx]].some(([sx, sy]) => board.at(sx, sy) === '#');
    options.push({ pair, direction, order: next() + (beside ? 0 : 1) });
  }
  const best = options.sort((a, b) => a.order - b.order)[0];
  if (best) placeStairs(board, best.pair, best.direction, next() < 0.5 ? 'up' : 'down');
}

function placeStairs(board, squares, direction, leads) {
  const [xs, ys] = [squares.map(([x]) => x), squares.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  for (const [sx, sy] of squares) board.put(sx, sy, '>');
  board.stairs.push({ x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1, direction, leads });
}

/** Changes some squares, unless that would cut off part of the map. */
function placeSafely(board, squares, tile, from) {
  const before = squares.map(([x, y]) => board.at(x, y));
  squares.forEach(([x, y]) => board.put(x, y, tile));
  if (board.reach(from).size === board.openCount()) return true;
  squares.forEach(([x, y], i) => board.put(x, y, before[i]));
  return false;
}

// ---------- Dungeon: neat square and round rooms, corridors, doors and stairs ----------

export function buildDungeon({ board, rooms, pairs, edge, next }) {
  const { owner, sides } = board;
  for (const room of rooms) {
    const { cell } = room;
    const size = (space) => between(next, Math.min(space, 5), Math.min(space, 12));
    let [width, height] = [size(cell.width - 1), size(cell.height - 1)];
    const roll = next();
    room.shape = Math.min(width, height) >= 5 && roll < 0.35 ? 'round' : Math.min(width, height) >= 4 && roll < 0.6 ? 'rounded' : 'square';
    if (room.shape === 'round') width = height = Math.min(width, height);
    const [x, y] = [cell.x + Math.floor((cell.width - 1 - width) / 2), cell.y + Math.floor((cell.height - 1 - height) / 2)];
    const inside = ([sx, sy]) => room.shape !== 'round' || Math.hypot(sx + 0.5 - x - width / 2, sy + 0.5 - y - height / 2) <= width / 2 - 0.1;
    Object.assign(room, { x, y, width, height, label: middle(x, y, width, height), squares: rectangle(x, y, width, height).filter(inside) });
    claim(board, room);
  }

  // Ways into a round room are in the middle of a side. Elsewhere they only keep off the corners.
  const starts = (room) => {
    const { x, y, width, height, label } = room;
    if (room.shape === 'round') return [[label.x, y], [label.x, y + height - 1], [x, label.y], [x + width - 1, label.y]];
    return room.squares.filter(([sx, sy]) => (sx === x || sx === x + width - 1) !== (sy === y || sy === y + height - 1));
  };
  const links = new Map(); // each opening into a room, and whether it has a door
  const ways = []; // the squares just inside each opening
  const connect = (path) => {
    const openings = [];
    path.slice(1).forEach((to, i) => {
      const from = path[i];
      if (owner[from[1]][from[0]] === owner[to[1]][to[0]]) return;
      openings.push(edgeBetween(from, to));
      ways.push(owner[from[1]][from[0]] ? from : to);
    });
    // A short passage only has a door at one end.
    openings.forEach((opening, i) => {
      if (!links.has(opening)) links.set(opening, (i === 0 || path.length > 4) && next() < 0.8);
    });
  };
  for (const [a, b] of pairs) connect(dig({ board, a, b, starts }));
  const wayIn = digEntrance({ board, room: rooms[0], edge });
  connect(wayIn);
  links.set(edgeBetween(wayIn.at(-2), wayIn.at(-1)), true);
  for (const [opening, door] of links) if (door) board.doors.add(opening);

  // Where a passage runs beside a room, there is a wall between them.
  board.each((x, y) => {
    if (!board.isOpen(x, y)) return;
    for (const to of sides(x, y)) {
      const line = edgeBetween([x, y], to);
      if (board.isOpen(...to) && owner[y][x] !== owner[to[1]][to[0]] && !links.has(line)) board.walls.add(line);
    }
  });

  if (next() < 0.5) placeStairs(board, wayIn.slice(0, wayIn.length > 3 ? 2 : 1), edge.side, next() < 0.5 ? 'up' : 'down');
  if (next() < 0.45) addStairs({ board, room: rooms.at(-1), next, avoid: ways });
  for (const room of rooms) {
    const { x, y, width, height, shape } = room;
    if (width < 6 || height < 6 || next() < 0.25) continue;
    const inset = (size) => (shape === 'round' ? Math.max(1, Math.round(size * 0.2)) : 1);
    const places = (size) => [inset(size), ...(size >= 11 && size % 2 && shape !== 'round' ? [(size - 1) / 2] : []), size - 1 - inset(size)];
    for (const down of places(height)) for (const across of places(width)) {
      const [px, py] = [x + across, y + down];
      if (board.at(px, py) === '.' && !board.isLabel(px, py)) placeSafely(board, [[px, py]], 'o', wayIn[0]);
    }
  }
  return wayIn[0];
}

/** Slopes between two heights. Each goes right across from wall to wall, so there is no way round it on the level. */
function addSlopes({ board, next, most }) {
  const options = [];
  for (const across of [true, false]) { // whether the slope is measured from west to east, or north to south
    const at = (along, line) => (across ? board.at(along, line) : board.at(line, along));
    const [lines, length] = across ? [board.height, board.width] : [board.width, board.height];
    for (let line = 1; line < lines - 2; line++) for (let from = 1; from < length - 1; from++) {
      if (at(from, line) === '#' || at(from - 1, line) !== '#') continue;
      let size = 1;
      while (at(from + size, line) !== '#' && from + size < length) size++;
      const run = Array.from({ length: size }, (_, i) => from + i);
      const spot = (i, l) => (across ? [i, l] : [l, i]);
      const clear = [line, line + 1].every((l) => at(from - 1, l) === '#' && at(from + size, l) === '#' && run.every((i) => at(i, l) === '.' && !board.isLabel(...spot(i, l))));
      // It has to lead somewhere, and a corner beside it would be rounded off across it.
      const leads = (l) => [from, from + size - 1].every((i) => at(i, l) !== '#') && run.some((i) => at(i, l) === '.');
      if (size > 6 || !clear || !leads(line - 1) || !leads(line + 2)) continue;
      const [x, y] = spot(from, line);
      options.push({ x, y, width: across ? size : 2, height: across ? 2 : size, direction: (across ? ['north', 'south'] : ['west', 'east'])[between(next, 0, 1)], order: next() });
    }
  }
  const apart = (a, b) => a.x > b.x + b.width + 1 || b.x > a.x + a.width + 1 || a.y > b.y + b.height + 1 || b.y > a.y + a.height + 1;
  for (const { order, ...slope } of options.sort((a, b) => a.order - b.order)) {
    if (board.slopes.length === most) break;
    if (!board.slopes.every((other) => apart(slope, other))) continue;
    board.slopes.push(slope);
    for (const [x, y] of rectangle(slope.x, slope.y, slope.width, slope.height)) board.put(x, y, '/');
  }
}

// ---------- Cave: chambers of odd shapes and sizes, with passages that wander ----------

export function buildCave({ board, rooms, pairs, edge, next }) {
  const { owner, inner, sides } = board;
  for (const room of rooms) {
    const { cell } = room;
    const size = (space) => between(next, Math.max(3, Math.ceil(space * 0.55)), space);
    const [width, height] = [size(cell.width - 1), size(cell.height - 1)];
    const [x, y] = [cell.x + between(next, 0, cell.width - 1 - width), cell.y + between(next, 0, cell.height - 1 - height)];
    room.shape = 'cave';
    // One blob in the middle and others off to the sides, which stop short of the edges so that none ends in a flat wall.
    const label = middle(x, y, width, height);
    const heart = { cx: label.x + 0.5, cy: label.y + 0.5, rx: width * (0.2 + next() * 0.16), ry: height * (0.2 + next() * 0.16) };
    const turn = next() * Math.PI * 2;
    const count = between(next, 2, 4);
    const blobs = [heart, ...Array.from({ length: count }, (_, i) => {
      const angle = turn + ((i + next() * 0.7) / count) * Math.PI * 2;
      const [cx, cy] = [x + width * (0.5 + Math.cos(angle) * 0.27), y + height * (0.5 + Math.sin(angle) * 0.27)];
      const reach = 0.75 + next() * 0.4;
      return { cx, cy, rx: Math.min(cx - x, x + width - cx) * reach, ry: Math.min(cy - y, y + height - cy) * reach };
    })];
    const inside = ([sx, sy]) => Math.abs(sx - label.x) + Math.abs(sy - label.y) <= 1
      || blobs.some(({ cx, cy, rx, ry }) => Math.hypot((sx + 0.5 - cx) / rx, (sy + 0.5 - cy) / ry) <= 1);
    const all = new Set(rectangle(x, y, width, height).filter(inside).map(String));
    const joined = new Set([`${label.x},${label.y}`]);
    for (const at of joined) {
      const [sx, sy] = at.split(',').map(Number);
      for (const to of sides(sx, sy)) if (all.has(String(to))) joined.add(String(to));
    }
    Object.assign(room, { x, y, width, height, label, squares: [...joined].map((at) => at.split(',').map(Number)) });
    claim(board, room);
  }
  const roughness = board.grid.map((row) => row.map(() => between(next, 0, 5)));
  for (const [a, b] of pairs) {
    const wide = next() < 0.5 ? 0.7 : 0.2;
    for (const [x, y] of dig({ board, a, b, rough: (rx, ry) => roughness[ry][rx] })) for (const [nx, ny] of [[x + 1, y], [x, y + 1]]) {
      const clear = inner(nx, ny) && sides(nx, ny).every(([sx, sy]) => [null, a, b].includes(owner[sy][sx]));
      if (clear && board.at(nx, ny) === '#' && next() < wide) board.put(nx, ny, '.');
    }
  }
  const wayIn = digEntrance({ board, room: rooms[0], edge });

  for (const { squares } of rooms) {
    if (squares.length < 18 || next() < 0.5) continue;
    const [px, py] = squares[between(next, 0, squares.length - 1)];
    const [rx, ry] = [1.2 + next() * Math.sqrt(squares.length) * 0.25, 1.2 + next() * Math.sqrt(squares.length) * 0.25];
    const pool = squares.filter(([x, y]) => Math.hypot((x - px) / rx, (y - py) / ry) <= 1 && !board.isLabel(x, y));
    if (pool.length >= 3) placeSafely(board, pool, '~', wayIn[0]);
  }
  if (next() < 0.75) addSlopes({ board, next, most: between(next, 1, Math.max(1, Math.ceil(rooms.length / 3))) });
  if (rooms.length > 1 && next() < 0.35) addStairs({ board, room: rooms.at(-1), next, avoid: [] });
  board.each((x, y, tile) => {
    const roll = next();
    if (tile !== '.' || board.isLabel(x, y)) return;
    if (roll < 0.05 && board.around(x, y).every(([ax, ay]) => board.isOpen(ax, ay))) board.put(x, y, '*');
  });
  return wayIn[0];
}

// ---------- Outdoors ----------

/** Grows trees on open ground, then fills in any pocket they have closed off. `kept` squares stay clear. */
function plant({ board, chance, next, kept, from }) {
  board.each((x, y, tile) => {
    const roll = next();
    if (tile === '.' && !kept.has(`${x},${y}`) && roll < chance(x, y)) board.put(x, y, 'T');
  });
  const reached = board.reach(from);
  board.each((x, y, tile) => { if (board.isOpen(x, y) && tile !== '_' && !reached.has(`${x},${y}`)) board.put(x, y, 'T'); });
}

// ---------- Town: blocks of houses between streets. The numbered buildings are the ones to go inside. ----------

/** Cuts a block into plots with an alley between them. */
function plots(area, next) {
  const [along, start] = area.width >= area.height ? ['width', 'x'] : ['height', 'y'];
  const length = area[along];
  if (length < 9 || (length <= 10 && next() < 0.4)) return [area];
  const at = between(next, 4, length - 5);
  return [...plots({ ...area, [along]: at }, next), ...plots({ ...area, [start]: area[start] + at + 1, [along]: length - at - 1 }, next)];
}

export function buildTown({ board, rooms, edge, next }) {
  const { width, height, sides, at, put } = board;
  const spare = [];
  for (const room of rooms) {
    // A street runs down the right and along the bottom of every block, except at the edge of the map.
    const { cell } = room;
    const [across, down] = [cell.x + cell.width < width, cell.y + cell.height < height];
    const street = (space, there) => (there && space >= 9 ? 2 : 1);
    const block = { x: cell.x, y: cell.y, width: cell.width - street(cell.width, across), height: cell.height - street(cell.height, down) };
    const [left, top] = [cell.x === 1 ? 0 : cell.x, cell.y === 1 ? 0 : cell.y];
    if (across) for (let y = top; y < cell.y + cell.height; y++) for (let x = block.x + block.width; x < cell.x + cell.width; x++) put(x, y, ':');
    if (down) for (let x = left; x < cell.x + cell.width; x++) for (let y = block.y + block.height; y < cell.y + cell.height; y++) put(x, y, ':');
    const [main, ...others] = plots(block, next).sort((a, b) => b.width * b.height - a.width * a.height);
    const [w, h] = [Math.min(main.width, between(next, 5, 10)), Math.min(main.height, between(next, 5, 10))];
    const [x, y] = [main.x + between(next, 0, main.width - w), main.y + between(next, 0, main.height - h)];
    Object.assign(room, { shape: 'building', x, y, width: w, height: h, label: middle(x, y, w, h), squares: rectangle(x, y, w, h) });
    claim(board, room, '_');
    spare.push(...others);
  }

  const kept = new Set();
  const squares = spare.length >= 3 ? spare.splice(spare.reduce((best, plot, i) => (plot.width * plot.height > spare[best].width * spare[best].height ? i : best), 0), 1) : [];
  for (const { x, y, width: w, height: h } of squares) {
    for (const [sx, sy] of rectangle(x, y, w, h)) put(sx, sy, ':');
    const { x: wx, y: wy } = middle(x, y, w, h);
    put(wx, wy, 'O');
  }
  for (const plot of spare) {
    if (next() < 0.12) continue; // left as a garden
    const [w, h] = [Math.max(3, plot.width - between(next, 0, 2)), Math.max(3, plot.height - between(next, 0, 2))];
    const house = { x: plot.x + (next() < 0.5 ? 0 : plot.width - w), y: plot.y + (next() < 0.5 ? 0 : plot.height - h), width: w, height: h };
    for (const [x, y] of rectangle(house.x, house.y, w, h)) put(x, y, 'H');
    board.houses.push(house);
  }

  // People come in by a street if one reaches this side.
  const onSide = [];
  board.each((x, y, tile) => { if (String(edge.start({ x, y })) === `${x},${y}`) onSide.push([x, y, tile]); });
  const streets = onSide.filter(([, , tile]) => tile === ':');
  const { label: first } = rooms[0];
  const near = ([x, y]) => Math.abs(x - first.x) + Math.abs(y - first.y);
  const [ex, ey] = streets.length ? streets.reduce((best, street) => (near(street) < near(best) ? street : best)) : edge.start(first);
  const walk = (x, y) => (board.isOpen(x, y) && at(x, y) !== '_' ? (at(x, y) === ':' ? 1 : 3) : null);
  // Two streets can meet only along the edge of the map, so trees have to leave a way between them.
  const keepWay = (from) => {
    for (const step of board.route([from], (x, y) => x === ex && y === ey, walk)) kept.add(String(step));
  };
  kept.add(`${ex},${ey}`);
  for (const room of rooms) {
    const { x, y, width: w, height: h } = room;
    const edges = room.squares.flatMap((from) => sides(...from).filter(([sx, sy]) => board.owner[sy][sx] !== room).map((to) => ({ from, to })));
    const corner = ([sx, sy]) => (sx === x || sx === x + w - 1) && (sy === y || sy === y + h - 1);
    const fit = edges.filter(({ from, to }) => !corner(from) && walk(...to));
    const facing = fit.filter(({ to }) => at(...to) === ':');
    const options = facing.length ? facing : fit;
    const door = options[between(next, 0, options.length - 1)];
    for (const { from, to } of edges) if (from !== door.from || to !== door.to) board.walls.add(edgeBetween(from, to));
    board.doors.add(edgeBetween(door.from, door.to));
    keepWay(door.to);
    const { cell, label } = room;
    if (cell.x + cell.width < width) keepWay([cell.x + cell.width - 1, label.y]);
    if (cell.y + cell.height < height) keepWay([label.x, cell.y + cell.height - 1]);
  }
  for (const { x, y } of squares) keepWay([x, y]);
  plant({ board, chance: () => 0.16, next, kept, from: [ex, ey] });
  return [ex, ey];
}

// ---------- Forest: clearings among trees, with some of a river, a lake, a road and ruins ----------

export function buildForest({ board, rooms, pairs, edge, next }) {
  const { width, height, at, put, owner } = board;
  const sideways = edge.side === 'west' || edge.side === 'east'; // people cross from one side to the other
  for (const room of rooms) {
    const { cell } = room;
    const size = (space) => between(next, Math.max(3, Math.ceil(space * 0.6)), space);
    const [w, h] = [size(cell.width - 1), size(cell.height - 1)];
    const [x, y] = [cell.x + between(next, 0, cell.width - 1 - w), cell.y + between(next, 0, cell.height - 1 - h)];
    const label = middle(x, y, w, h);
    const inside = ([sx, sy]) => Math.abs(sx - label.x) + Math.abs(sy - label.y) <= 1 || Math.hypot((sx + 0.5 - x) / (w / 2) - 1, (sy + 0.5 - y) / (h / 2) - 1) <= 1;
    Object.assign(room, { shape: 'clearing', x, y, width: w, height: h, label, squares: rectangle(x, y, w, h).filter(inside) });
    claim(board, room);
  }
  const start = edge.start(rooms[0].label);
  // Water has to miss the middle of every clearing, and the way in.
  const dry = [[...start], ...rooms.map(({ label }) => [label.x, label.y])];
  const misses = (wet) => dry.every(([x, y]) => !wet.has(`${x},${y}`));
  const has = { water: next(), road: next() < 0.55, ruins: next() < 0.5 };

  // A river runs across the way people are going, from one edge to the other, so it always needs its bridge.
  const [long, wide] = sideways ? [height, width] : [width, height];
  const flip = (along, across) => (sideways ? [across, along] : [along, across]);
  const river = () => {
    const thick = wide >= 24 ? between(next, 2, 4) : 2;
    const [base, turnA, turnB, swing] = [0.25 + next() * 0.5, next() * 7, next() * 7, Math.min(wide * 0.13, 4)];
    const bands = Array.from({ length: long }, (_, i) => {
      const bend = Math.sin(i / 6 + turnA) * swing * 0.65 + Math.sin(i / 2.7 + turnB) * swing * 0.35;
      const from = Math.min(wide - 3 - thick, Math.max(3, Math.round(base * wide + bend)));
      return [from, from + thick - 1];
    });
    const wet = new Set(bands.flatMap(([from, to], i) => Array.from({ length: to - from + 1 }, (_, n) => String(flip(i, from + n)))));
    const crossings = bands.slice(1, -2).map((_, n) => {
      const [i, a, b] = [n + 1, bands[n + 1], bands[n + 2]];
      return { i, from: Math.min(a[0], b[0]), to: Math.max(a[1], b[1]), order: next() * 0.9 };
    }).filter(({ i, from, to }) => rooms.every(({ label }) => {
      const [along, across] = flip(label.x, label.y);
      return along < i || along > i + 1 || across < from || across > to;
    })).sort((a, b) => a.to - a.from + a.order - (b.to - b.from + b.order));
    return { wet, crossing: crossings[0] };
  };
  const lake = () => {
    const [cx, cy] = [between(next, 0, 1) * width, next() < 0.5 ? between(next, 0, 1) * height : next() * height];
    const [rx, ry, turn] = [width * (0.22 + next() * 0.2), height * (0.3 + next() * 0.25), next() * 7];
    const wet = new Set();
    board.each((x, y) => {
      const [dx, dy] = [(x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry];
      if (Math.hypot(dx, dy) <= 0.9 + Math.sin(Math.atan2(dy, dx) * 5 + turn) * 0.1) wet.add(`${x},${y}`);
    });
    return { wet };
  };
  const tries = (make, usable) => Array.from({ length: 40 }, make).find(usable);
  let water = has.water < 0.5 ? tries(river, ({ wet, crossing }) => crossing && misses(wet)) : null;
  if (!water && has.water < 0.85) {
    water = tries(lake, ({ wet }) => {
      if (wet.size < 8 || !misses(wet)) return false;
      const before = board.grid.map((row) => [...row]);
      wet.forEach((square) => put(...square.split(',').map(Number), '~'));
      const whole = board.reach(start).size === board.openCount();
      before.forEach((row, y) => row.forEach((tile, x) => put(x, y, tile)));
      return whole;
    });
  }
  water?.wet.forEach((square) => put(...square.split(',').map(Number), '~'));
  if (water?.crossing) {
    const { i, from, to } = water.crossing;
    for (let across = from; across <= to; across++) for (const along of [i, i + 1]) put(...flip(along, across), '=');
    const [x, y] = flip(i, from);
    const [w, h] = flip(2, to - from + 1);
    board.bridges.push({ x, y, width: w, height: h, direction: sideways ? 'east-west' : 'north-south' });
  }

  const roughness = board.grid.map((row) => row.map(() => between(next, 0, 3)));
  const cost = (x, y) => (at(x, y) === '~' ? null : '=:'.includes(at(x, y)) ? 1 : 2 + roughness[y][x]);
  const kept = new Set([String(start)]);
  if (has.road) {
    const far = { west: (x) => x === width - 1, east: (x) => x === 0, north: (x, y) => y === height - 1, south: (x, y) => y === 0 }[edge.side];
    const road = board.route([start], far, cost);
    for (const [x, y] of road) for (const [rx, ry] of [[x, y], sideways ? [x, y + 1] : [x + 1, y]]) if (at(rx, ry) === '.') put(rx, ry, ':');
  }
  // Trails between the clearings are just gaps in the trees.
  const trail = (from, to) => {
    for (const [x, y] of board.route([from], (rx, ry) => rx === to[0] && ry === to[1], cost)) for (const step of [[x, y], [x + 1, y], [x, y + 1]]) kept.add(String(step));
  };
  const spot = ({ label }) => [label.x, label.y];
  trail(start, spot(rooms[0]));
  for (const [a, b] of pairs) trail(spot(a), spot(b));

  // Ruins are what is left of one building, with a way through the middle of it.
  if (has.ruins || (!water && !has.road)) {
    const places = rooms.flatMap((room) => [7, 6, 5, 4].flatMap((w) => [6, 5, 4].map((h) => {
      const [x, y] = [room.label.x - Math.floor(w / 2), room.label.y - Math.floor(h / 2)];
      return { room, x, y, w, h, order: next() * 12 - w - h };
    }))).filter(({ room, x, y, w, h }) => rectangle(x, y, w, h).every(([sx, sy]) => at(sx, sy) === '.' && owner[sy][sx] === room)
      // There has to be a way round the outside too.
      && rectangle(x - 1, y - 1, w + 2, h + 2).every(([sx, sy]) => board.isOpen(sx, sy)));
    const best = places.sort((a, b) => a.order - b.order)[0];
    if (best) {
      const { room, x, y, w, h } = best;
      const inside = ([sx, sy]) => sx >= x && sy >= y && sx < x + w && sy < y + h;
      for (const square of rectangle(x - 1, y - 1, w + 2, h + 2)) kept.add(String(square));
      for (const from of rectangle(x, y, w, h)) {
        const [sx, sy] = from;
        for (const to of board.sides(sx, sy)) {
          if (inside(to)) continue;
          if (sx !== room.label.x && sy !== room.label.y && next() < 0.75) board.walls.add(edgeBetween(from, to));
        }
      }
    }
  }

  // Trees stand in thickets between the clearings, with only a few inside them.
  const [waveA, waveB] = [next() * 7, next() * 7];
  const thicket = (x, y) => 0.42 + 0.2 * Math.sin(x / 3.1 + waveA) * Math.sin(y / 2.7 + waveB);
  plant({ board, next, kept, from: start, chance: (x, y) => (owner[y][x] ? 0.04 : thicket(x, y)) });
  board.each((x, y, tile) => {
    const roll = next();
    if (tile !== '.' || board.isLabel(x, y)) return;
    if (roll < 0.03 && !kept.has(`${x},${y}`) && board.around(x, y).every(([ax, ay]) => board.isOpen(ax, ay))) put(x, y, '*');
    else if (roll > 0.93) put(x, y, ',');
  });
  return start;
}
