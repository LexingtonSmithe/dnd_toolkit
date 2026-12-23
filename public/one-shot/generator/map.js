// Battle maps on a square grid. The map is cut into one cell for each room, so the number asked for always fits.
// Walls are lines between squares, not squares of their own.
import { newSeed, pick, stream } from './random.js';
import { buildCave, buildDungeon, buildForest, buildTown } from './map-kinds.js';

export const environments = [{ id: 'indoors', name: 'Indoors' }, { id: 'outdoors', name: 'Outdoors' }];
export const origins = [{ id: 'natural', name: 'Natural' }, { id: 'construct', name: 'Construct' }];

const FEET = 5; // to a square
const CELL = 6; // the least a room needs: up to five squares and a gap

/** What each kind of map is called, how it is made, and what its squares are. */
const KINDS = {
  'indoors-construct': { name: 'Dungeon', build: buildDungeon, fill: '#', tiles: { '#': 'Solid rock', '.': 'Floor', '>': 'Stairs', o: 'Pillar', '%': 'Rubble' } },
  'indoors-natural': { name: 'Cave', build: buildCave, fill: '#', tiles: { '#': 'Solid rock', '.': 'Floor', '>': 'Steps', '~': 'Water', o: 'Boulder', '%': 'Rubble' } },
  'outdoors-construct': { name: 'Town', build: buildTown, fill: '.', tiles: { ':': 'Street', '.': 'Open ground', _: 'Inside', H: 'House', O: 'Well', T: 'Tree' } },
  'outdoors-natural': { name: 'Forest', build: buildForest, fill: '.', tiles: { '.': 'Open ground', T: 'Tree', '~': 'Water', '=': 'Bridge', ':': 'Road', o: 'Boulder', '%': 'Rubble', ',': 'Undergrowth' } },
};
/** Squares nobody can walk across. */
export const BLOCKING = '#ToOH~';

/** The most rooms that fit, whatever kind of map it is. */
export const maxRooms = (width, height) => Math.floor((width - 1) / CELL) * Math.floor((height - 1) / CELL);

export const between = (next, min, max) => min + Math.floor(next() * (max - min + 1));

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

/** The line between two squares that touch, named after the lower or right-hand one. */
export const edgeBetween = ([ax, ay], [bx, by]) => (ay === by ? `${Math.max(ax, bx)},${ay},west` : `${ax},${Math.max(ay, by)},north`);
const readEdge = (edge) => {
  const [x, y, side] = edge.split(',');
  return { x: Number(x), y: Number(y), side };
};

/** The grid while it is being filled in, with what every kind of map needs to do to it. */
function createBoard(width, height, fill) {
  const grid = Array.from({ length: height }, () => Array(width).fill(fill));
  const owner = Array.from({ length: height }, () => Array(width).fill(null)); // the room each square is in
  const board = {
    width, height, grid, owner, walls: new Set(), doors: new Set(), stairs: [], bridges: [], houses: [],
    at: (x, y) => grid[y]?.[x],
    put: (x, y, tile) => { grid[y][x] = tile; },
    inner: (x, y) => x > 0 && y > 0 && x < width - 1 && y < height - 1,
    sides: (x, y) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([sx, sy]) => sx >= 0 && sy >= 0 && sx < width && sy < height),
    around: (x, y) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [x + dx, y + dy])).filter(([ax, ay]) => (ax !== x || ay !== y) && grid[ay]?.[ax] !== undefined),
    each: (visit) => { for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) visit(x, y, grid[y][x]); },
    isOpen: (x, y) => grid[y]?.[x] !== undefined && !BLOCKING.includes(grid[y][x]),
    isLabel: (x, y) => owner[y][x]?.label.x === x && owner[y][x].label.y === y,

    /** The cheapest way from some squares to one that `arrived` accepts. A cost of null can't be crossed. */
    route(from, arrived, cost) {
      const cameFrom = new Map();
      const queue = [from.map((square) => [square, null])]; // by distance, as the costs are small whole numbers
      for (let distance = 0; distance < queue.length; distance++) {
        for (const [[x, y], previous] of queue[distance] ?? []) {
          const key = y * width + x;
          if (cameFrom.has(key)) continue;
          cameFrom.set(key, previous);
          if (arrived(x, y)) {
            const path = [];
            for (let step = [x, y]; step; step = cameFrom.get(step[1] * width + step[0])) path.unshift(step);
            return path;
          }
          for (const [nx, ny] of board.sides(x, y)) {
            const price = cameFrom.has(ny * width + nx) ? null : cost(nx, ny);
            if (price !== null) (queue[distance + price] ??= []).push([[nx, ny], [x, y]]);
          }
        }
      }
      throw new Error('No way through the map.');
    },

    /** Every square that can be walked to from one, as "x,y". */
    reach([x, y]) {
      const seen = new Set([`${x},${y}`]);
      for (const at of seen) {
        const from = at.split(',').map(Number);
        for (const to of board.sides(...from)) if (board.isOpen(...to) && !board.walls.has(edgeBetween(from, to))) seen.add(to.join());
      }
      return seen;
    },
    openCount: () => grid.flat().filter((tile) => !BLOCKING.includes(tile)).length,
  };
  return board;
}

export function generateMap(params) {
  const seed = params.seed ?? newSeed();
  const { width, height, rooms: count } = params;
  const environment = params.environment ?? pick(seed, 'map:environment', environments).id;
  const origin = params.origin ?? pick(seed, 'map:origin', origins).id;
  const kind = KINDS[`${environment}-${origin}`];
  const board = createBoard(width, height, kind.fill);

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
  const first = outer[between(layout, 0, outer.length - 1)];

  // Numbered outwards from the way in.
  const beside = (i) => joins.filter(({ a, b }) => a === i || b === i).map(({ a, b }) => (a === i ? b : a));
  const order = [first];
  for (const i of order) for (const other of beside(i)) if (!order.includes(other)) order.push(other);
  const rooms = order.map((i, position) => ({
    number: position + 1, cell: cells[i], connects: beside(i).map((other) => order.indexOf(other) + 1).sort((a, b) => a - b),
  }));
  const pairs = rooms.flatMap((room) => room.connects.filter((n) => n > room.number).map((n) => [room, rooms[n - 1]]));

  const entrance = kind.build({ board, rooms, pairs, edge, next: stream(seed, 'map:build') });

  const rows = board.grid.map((row) => row.join(''));
  return {
    seed,
    name: kind.name,
    settings: { width, height, environment, origin, rooms: count },
    feetPerSquare: FEET,
    legend: Object.fromEntries(Object.entries(kind.tiles).filter(([tile]) => rows.some((row) => row.includes(tile)))),
    rows,
    entrance: { x: entrance[0], y: entrance[1], side: edge.side },
    walls: [...board.walls].map(readEdge),
    doors: [...board.doors].map(readEdge),
    stairs: board.stairs,
    bridges: board.bridges,
    houses: board.houses,
    rooms: rooms.map(({ number, shape, x, y, width: w, height: h, label, squares, connects }) => (
      { number, shape, x, y, width: w, height: h, squares: squares.filter(([sx, sy]) => board.isOpen(sx, sy)).length, label, connects })),
  };
}
