// Battle maps on a square grid. The map is cut into one cell for each room, so the number asked for always fits.
import { newSeed, pick, stream } from './random.js';

export const environments = [{ id: 'indoors', name: 'Indoors' }, { id: 'outdoors', name: 'Outdoors' }];
export const origins = [{ id: 'natural', name: 'Natural' }, { id: 'construct', name: 'Construct' }];

const FEET = 5; // to a square
const CELL = 6; // the least a room needs: three squares, its walls and a gap

/** What each kind of map is called, and what its squares are. `solid` fills the space between the rooms. */
const KINDS = {
  'indoors-natural': { name: 'Cave', solid: '#', tiles: { '#': 'Rock', '.': 'Floor', '~': 'Water', ',': 'Rubble', o: 'Boulder' } },
  'indoors-construct': { name: 'Dungeon', solid: '#', tiles: { '#': 'Wall', '.': 'Floor', '+': 'Door', ',': 'Rubble', o: 'Pillar' } },
  'outdoors-natural': { name: 'Woodland', solid: 'T', tiles: { T: 'Trees', '.': 'Open ground', '~': 'Water', ',': 'Undergrowth', o: 'Boulder' } },
  'outdoors-construct': { name: 'Settlement', solid: '.', tiles: { '#': 'Wall', '.': 'Open ground', '+': 'Door', ':': 'Path', ',': 'Undergrowth', T: 'Tree' } },
};
export const BLOCKING = '#To';

/** The most rooms that fit, whatever kind of map it is. */
export const maxRooms = (width, height) => Math.floor((width - 1) / CELL) * Math.floor((height - 1) / CELL);

const between = (next, min, max) => min + Math.floor(next() * (max - min + 1));

/** Cuts an area into `count` cells, only ever where both sides can still hold their share. */
function divide(area, count, next) {
  if (count === 1) return [area];
  const cuts = [];
  for (const [along, across, start] of [['width', 'height', 'x'], ['height', 'width', 'y']]) {
    const deep = Math.floor(area[across] / CELL);
    for (let at = CELL; at <= area[along] - CELL; at++) {
      const least = Math.max(1, count - Math.floor((area[along] - at) / CELL) * deep);
      const most = Math.min(count - 1, Math.floor(at / CELL) * deep);
      if (least > most) continue;
      const share = Math.min(most, Math.max(least, Math.round((count * at) / area[along])));
      // Best is a cut across the longer side that gives every room about the same space.
      const uneven = Math.abs(at / area[along] - share / count) * 4;
      cuts.push({ along, start, at, share, score: uneven + (area[along] < area[across] ? 0.6 : 0) + next() * 0.5 });
    }
  }
  const { along, start, at, share } = cuts.reduce((best, cut) => (cut.score < best.score ? cut : best));
  return [
    ...divide({ ...area, [along]: at }, share, next),
    ...divide({ ...area, [start]: area[start] + at, [along]: area[along] - at }, count - share, next),
  ];
}

/** Pairs of rooms to join: enough to reach them all, and a few more so that there are ways round. */
function joinCells(cells, next) {
  const touches = (a, b) => {
    const overlap = (start, size) => Math.min(a[start] + a[size], b[start] + b[size]) - Math.max(a[start], b[start]);
    const [x, y] = [overlap('x', 'width'), overlap('y', 'height')];
    return (x === 0 && y > 0) || (y === 0 && x > 0);
  };
  const pairs = [];
  for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) {
    if (touches(cells[a], cells[b])) pairs.push({ a, b, order: next() });
  }
  const group = cells.map((_, i) => i);
  return pairs.sort((one, two) => one.order - two.order).filter(({ a, b }) => {
    const [from, to] = [group[a], group[b]];
    if (from === to) return next() < 0.2;
    group.forEach((g, i) => { if (g === from) group[i] = to; });
    return true;
  });
}

/** The squares of one room, as a rectangle or a rough blob. Its middle is always open. */
function shapeRoom(cell, { natural, building }, next) {
  const space = { width: cell.width - (building ? 3 : 1), height: cell.height - (building ? 3 : 1) };
  const size = (most) => between(next, Math.max(3, Math.ceil(most * (natural ? 0.8 : 0.6))), most);
  const [width, height] = [size(space.width), size(space.height)];
  const x = cell.x + (building ? 1 : 0) + between(next, 0, space.width - width);
  const y = cell.y + (building ? 1 : 0) + between(next, 0, space.height - height);
  const label = { x: x + Math.floor(width / 2), y: y + Math.floor(height / 2) };
  const waves = [2, 3, 5].map((times) => ({ times, turn: next() * Math.PI * 2 }));
  const inside = (sx, sy) => {
    if (!natural || Math.abs(sx - label.x) + Math.abs(sy - label.y) <= 1) return true;
    const [dx, dy] = [(sx + 0.5 - x) / (width / 2) - 1, (sy + 0.5 - y) / (height / 2) - 1];
    const angle = Math.atan2(dy, dx);
    return Math.hypot(dx, dy) <= 1 + waves.reduce((sum, wave) => sum + Math.sin(angle * wave.times + wave.turn), -1) * 0.09;
  };
  const squares = [];
  for (let sy = y; sy < y + height; sy++) for (let sx = x; sx < x + width; sx++) if (inside(sx, sy)) squares.push([sx, sy]);
  return { cell, x, y, width, height, label, squares };
}

export function generateMap(params) {
  const seed = params.seed ?? newSeed();
  const { width, height, rooms: count } = params;
  const environment = params.environment ?? pick(seed, 'map:environment', environments).id;
  const origin = params.origin ?? pick(seed, 'map:origin', origins).id;
  const kind = KINDS[`${environment}-${origin}`];
  const natural = origin === 'natural';
  const building = environment === 'outdoors' && !natural;

  const grid = Array.from({ length: height }, () => Array(width).fill(kind.solid));
  const owner = Array.from({ length: height }, () => Array(width).fill(null)); // the room each square is in
  const at = (x, y) => grid[y]?.[x];
  const sides = (x, y) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
  const around = (x, y) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [x + dx, y + dy])).filter(([ax, ay]) => ax !== x || ay !== y);

  /** The cheapest way from some squares to one that `arrived` accepts. A cost of null can't be crossed. */
  const route = (from, arrived, cost) => {
    const cameFrom = new Map();
    const settled = new Set();
    const queue = [from.map((square) => [square, null])]; // by distance, as the costs are small whole numbers
    for (let distance = 0; distance < queue.length; distance++) {
      for (const [[x, y], previous] of queue[distance] ?? []) {
        const key = y * width + x;
        if (settled.has(key)) continue;
        settled.add(key);
        cameFrom.set(key, previous);
        if (arrived(x, y)) {
          const path = [];
          for (let step = [x, y]; step; step = cameFrom.get(step[1] * width + step[0])) path.unshift(step);
          return path;
        }
        for (const [nx, ny] of sides(x, y)) {
          if (at(nx, ny) === undefined || settled.has(ny * width + nx)) continue;
          const price = cost(nx, ny);
          if (price !== null) (queue[distance + price] ??= []).push([[nx, ny], [x, y]]);
        }
      }
    }
    throw new Error('No way through the map.');
  };

  // Rooms, joined up, then numbered outwards from the way in.
  const layout = stream(seed, 'map:layout');
  const cells = divide({ x: 1, y: 1, width: width - 1, height: height - 1 }, count, layout);
  const joins = joinCells(cells, layout);
  const edges = [
    { side: 'west', touches: (c) => c.x === 1, step: [1, 0], start: ({ y }) => [0, y] },
    { side: 'east', touches: (c) => c.x + c.width === width, step: [-1, 0], start: ({ y }) => [width - 1, y] },
    { side: 'north', touches: (c) => c.y === 1, step: [0, 1], start: ({ x }) => [x, 0] },
    { side: 'south', touches: (c) => c.y + c.height === height, step: [0, -1], start: ({ x }) => [x, height - 1] },
  ];
  const edge = edges[between(layout, 0, 3)];
  const outer = cells.map((_, i) => i).filter((i) => edge.touches(cells[i]));
  const order = [outer[between(layout, 0, outer.length - 1)]];
  const beside = (i) => joins.filter(({ a, b }) => a === i || b === i).map(({ a, b }) => (a === i ? b : a));
  for (const i of order) for (const other of beside(i)) if (!order.includes(other)) order.push(other);

  const shapes = stream(seed, 'map:shapes');
  const rooms = order.map((i, position) => ({
    number: position + 1,
    ...shapeRoom(cells[i], { natural, building }, shapes),
    connects: beside(i).map((other) => order.indexOf(other) + 1).sort((a, b) => a - b),
  }));
  for (const room of rooms) {
    if (building) {
      for (let y = room.y - 1; y <= room.y + room.height; y++) for (let x = room.x - 1; x <= room.x + room.width; x++) grid[y][x] = '#';
    }
    for (const [x, y] of room.squares) {
      grid[y][x] = '.';
      owner[y][x] = room;
    }
  }
  const pairs = rooms.flatMap((room) => room.connects.filter((n) => n > room.number).map((n) => [room, rooms[n - 1]]));

  const paths = stream(seed, 'map:paths');
  let entrance;
  if (building) {
    // One door to each building, with paths between them.
    for (const room of rooms) {
      const [across, down] = [between(paths, 0, room.width - 1), between(paths, 0, room.height - 1)];
      const [door, step] = [
        [[room.x + across, room.y - 1], [room.x + across, room.y - 2]],
        [[room.x + across, room.y + room.height], [room.x + across, room.y + room.height + 1]],
        [[room.x - 1, room.y + down], [room.x - 2, room.y + down]],
        [[room.x + room.width, room.y + down], [room.x + room.width + 1, room.y + down]],
      ][between(paths, 0, 3)];
      grid[door[1]][door[0]] = '+';
      room.step = step;
    }
    const onGround = (x, y) => ({ '.': owner[y][x] ? null : 3, ':': 1 }[at(x, y)] ?? null);
    const lay = (path) => path.forEach(([x, y]) => { grid[y][x] = ':'; });
    const start = edge.start(rooms[0].label);
    entrance = { x: start[0], y: start[1] };
    lay(route([start], (x, y) => x === rooms[0].step[0] && y === rooms[0].step[1], onGround));
    for (const [a, b] of pairs) lay(route([a.step], (x, y) => x === b.step[0] && y === b.step[1], onGround));
  } else {
    const rough = grid.map((row) => row.map(() => (natural ? between(paths, 0, 4) : 0))); // makes natural ways wander
    const open = (x, y) => { grid[y][x] = '.'; };
    const inner = (x, y) => x > 0 && y > 0 && x < width - 1 && y < height - 1;
    const nextToOthers = (x, y, a, b) => sides(x, y).some(([nx, ny]) => owner[ny]?.[nx] && ![a, b].includes(owner[ny][nx]));
    for (const [a, b] of pairs) {
      const path = route(a.squares, (x, y) => owner[y][x] === b, (x, y) => {
        if (owner[y][x]) return [a, b].includes(owner[y][x]) ? 1 : null;
        if (!inner(x, y)) return null;
        // Keeps clear of other rooms, and doesn't run along the walls of these two.
        const close = sides(x, y).some(([nx, ny]) => owner[ny][nx]);
        return (at(x, y) === '.' ? 1 : 2) + rough[y][x] + (nextToOthers(x, y, a, b) ? 40 : close ? 4 : 0);
      });
      for (const [x, y] of path) {
        open(x, y);
        if (!natural) continue;
        for (const [nx, ny] of [[x + 1, y], [x, y + 1]]) {
          if (inner(nx, ny) && !nextToOthers(nx, ny, a, b) && paths() < 0.45) open(nx, ny);
        }
      }
    }
    // The way in is a straight line, which never leaves the first room's own cell.
    let [x, y] = edge.start(rooms[0].label);
    entrance = { x, y };
    for (; !owner[y][x]; x += edge.step[0], y += edge.step[1]) open(x, y);
    if (!natural) {
      const isWall = (wx, wy) => (at(wx, wy) ?? '#') === '#';
      for (let dy = 1; dy < height - 1; dy++) for (let dx = 1; dx < width - 1; dx++) {
        if (at(dx, dy) !== '.' || owner[dy][dx] || paths() < 0.2) continue;
        if (sides(dx, dy).some(([wx, wy]) => wx === entrance.x && wy === entrance.y)) continue; // has a door already
        const [west, east, north, south] = sides(dx, dy);
        const fits = (wallA, wallB, wayA, wayB) => isWall(...wallA) && isWall(...wallB)
          && [wayA, wayB].some(([wx, wy]) => owner[wy][wx]) && [wayA, wayB].every(([wx, wy]) => at(wx, wy) === '.');
        if (fits(west, east, north, south) || fits(north, south, west, east)) grid[dy][dx] = '+';
      }
      grid[entrance.y][entrance.x] = '+';
    }
  }

  // Scenery. Anything that blocks the way has open squares all round it, so it can't cut the map in two.
  const scenery = stream(seed, 'map:scenery');
  const isLabel = (x, y) => owner[y][x]?.label.x === x && owner[y][x].label.y === y;
  const isClear = (x, y) => at(x, y) === '.' && !isLabel(x, y) && around(x, y).every(([ax, ay]) => at(ax, ay) !== undefined && !`${BLOCKING}+:`.includes(at(ax, ay)));
  for (const room of rooms) {
    const { squares, label } = room;
    if (natural && squares.length >= 20 && scenery() < 0.4) {
      const [px, py] = squares[between(scenery, 0, squares.length - 1)];
      const reach = 1.2 + scenery() * Math.min(2.5, Math.sqrt(squares.length) / 5);
      for (const [x, y] of squares) if (Math.hypot(x - px, y - py) <= reach && !isLabel(x, y)) grid[y][x] = '~';
    }
    if (!natural && !building && room.width >= 7 && room.height >= 7 && scenery() < 0.6) {
      const places = (size) => [1, ...(size >= 11 && size % 2 ? [(size - 1) / 2] : []), size - 2];
      for (const down of places(room.height)) for (const across of places(room.width)) {
        const [x, y] = [room.x + across, room.y + down];
        if (x !== label.x || y !== label.y) grid[y][x] = 'o';
      }
    }
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const roll = scenery();
    if (at(x, y) !== '.' || isLabel(x, y) || (building && owner[y][x])) continue;
    if (roll < 0.05 && (natural || building) && isClear(x, y)) grid[y][x] = building ? 'T' : 'o';
    else if (roll > (natural || building ? 0.94 : 0.975)) grid[y][x] = ',';
  }

  const rows = grid.map((row) => row.join(''));
  return {
    seed,
    name: kind.name,
    settings: { width, height, environment, origin, rooms: count },
    feetPerSquare: FEET,
    legend: Object.fromEntries(Object.entries(kind.tiles).filter(([tile]) => rows.some((row) => row.includes(tile)))),
    rows,
    entrance: { ...entrance, side: edge.side },
    rooms: rooms.map(({ number, x, y, width: w, height: h, label, squares, connects }) => (
      { number, x, y, width: w, height: h, squares: squares.length, label, connects })),
  };
}
