// A finished map as a file. It holds the map itself rather than the seed and steps that made it,
// so it stays the same even if the generator or the rules for changing maps are changed.
export const FORMAT = 'rapid-map';
export const VERSION = 1;
const LIMITS = { min: 10, max: 60, reach: 3, title: 64 };

export class MapFileError extends Error {}
const check = (ok, what) => { if (!ok) throw new MapFileError(`That map file is damaged (${what}).`); };

const SHAPES = {
  'indoors-construct': ['square', 'rounded', 'round', 'irregular'],
  'indoors-natural': ['cave'],
  'outdoors-construct': ['building'],
  'outdoors-natural': ['clearing', 'enclosure'],
};
const LINE = /^(\d{1,2})\.(\d{1,2})\.(west|north)$/;
const boxOf = ({ x, y, width, height }) => ({ x, y, width, height });
const toLine = (key) => key.replaceAll(',', '.');

/** Turns the map being worked on into what goes in the file. */
export function writeMapFile({ board, rooms, turned, seed, environment, origin, entrance, hatching, shadow, title }) {
  const runs = new Map(rooms.map((room) => [room, []]));
  board.each((x, y) => {
    const list = runs.get(board.owner[y][x]);
    if (!list) return;
    const last = list.at(-1);
    if (last && last[1] === y && last[0] + last[2] === x) last[2]++;
    else list.push([x, y, 1]);
  });
  const flight = (thing) => ({ ...boxOf(thing), direction: thing.direction, ...(thing.leads && { leads: thing.leads }), ...(turned.has(thing) && { turned: true }) });
  return {
    format: FORMAT, version: VERSION, ...(title && { title }), seed, environment, origin, width: board.width, height: board.height, hatching, shadow,
    entrance: { x: entrance.x, y: entrance.y, side: entrance.side },
    rows: board.grid.map((row) => row.join('')),
    // Each run of squares is [x, y, how many to the right]. `from` is the place in this list of the room it was cut from.
    rooms: rooms.map((room) => ({
      shape: room.shape, ...boxOf(room), label: { x: room.label.x, y: room.label.y }, connects: [...room.connects], squares: runs.get(room),
      ...(room.made && { made: true }), ...(room.carved && { carved: true }), ...(room.from && { from: rooms.indexOf(room.from) }),
    })),
    walls: [...board.walls].map(toLine), doors: [...board.doors].map(toLine),
    stairs: board.stairs.map(flight), slopes: board.slopes.map(flight),
    bridges: board.bridges.map((bridge) => ({ ...boxOf(bridge), direction: bridge.direction })),
    houses: board.houses.map(boxOf),
  };
}

/**
 * Checks a map file, which could have come from anywhere, and returns a clean copy of it for `openMap`.
 * `kinds` says which squares each kind of map can have. Throws a MapFileError if the file can't be used.
 */
export function readMapFile(text, kinds) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    file = null;
  }
  if (file?.format !== FORMAT) throw new MapFileError('That isn’t a map file.');
  if (Number.isInteger(file.version) && file.version > VERSION) throw new MapFileError('That map file is from a newer version of this page.');
  check(file.version === VERSION, 'version');

  const { title, seed, environment, origin, width, height, hatching, shadow } = file;
  check(title === undefined || (typeof title === 'string' && title.trim() && title.length <= LIMITS.title), 'title');
  const kind = `${environment}-${origin}`;
  check(typeof environment === 'string' && typeof origin === 'string' && Object.hasOwn(SHAPES, kind), 'kind');
  check(typeof seed === 'string' && /^[\w-]{1,40}$/.test(seed), 'seed');
  for (const size of [width, height]) check(Number.isInteger(size) && size >= LIMITS.min && size <= LIMITS.max, 'size');
  for (const reach of [hatching, shadow]) check(typeof reach === 'number' && reach >= 0 && reach <= LIMITS.reach, 'shading');

  const { rows } = file;
  const tiles = kinds[kind].tiles;
  check(Array.isArray(rows) && rows.length === height && rows.every((row) => typeof row === 'string' && row.length === width && [...row].every((tile) => Object.hasOwn(tiles, tile))), 'squares');

  const list = (name) => {
    check(Array.isArray(file[name]) && file[name].length <= width * height * 2 && file[name].every((item) => item !== null), name);
    return file[name];
  };
  const isSquare = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < width && y < height;
  const readBox = (box, name) => {
    check(isSquare(box.x, box.y) && Number.isInteger(box.width) && Number.isInteger(box.height) && box.width > 0 && box.height > 0
      && box.x + box.width <= width && box.y + box.height <= height, name);
    return boxOf(box);
  };
  /** Things that cover all the squares of one sort between them, with none left over and none covered twice. */
  const readCovers = (name, tile, read) => {
    const seen = new Set();
    const things = list(name).map((thing) => {
      const box = readBox(thing, name);
      for (let y = box.y; y < box.y + box.height; y++) for (let x = box.x; x < box.x + box.width; x++) {
        check(rows[y][x] === tile && !seen.has(`${x},${y}`), name);
        seen.add(`${x},${y}`);
      }
      return { ...box, ...read(thing) };
    });
    check(rows.join('').split(tile).length - 1 === seen.size, name);
    return things;
  };
  const oneOf = (value, allowed, name) => {
    check(allowed.includes(value), name);
    return value;
  };
  const compass = ['north', 'east', 'south', 'west'];
  const readLines = (name) => list(name).map((line) => {
    const [, x, y, side] = LINE.exec(line) ?? [];
    check(side && isSquare(Number(x), Number(y)) && (side === 'west' ? Number(x) : Number(y)) > 0, name);
    return `${Number(x)},${Number(y)},${side}`;
  });

  const { entrance } = file;
  check(entrance && isSquare(entrance.x, entrance.y) && rows[entrance.y][entrance.x] !== '#', 'way in');
  check({ west: entrance.x === 0, east: entrance.x === width - 1, north: entrance.y === 0, south: entrance.y === height - 1 }[oneOf(entrance.side, compass, 'way in')], 'way in');

  const taken = new Set();
  const rooms = list('rooms').map((room, _, all) => {
    const { label, connects, squares, from } = room;
    check(Array.isArray(squares) && squares.length, 'rooms');
    const mine = new Set();
    for (const run of squares) {
      check(Array.isArray(run) && run.length === 3 && Number.isInteger(run[2]) && run[2] > 0 && isSquare(run[0], run[1]) && run[0] + run[2] <= width, 'rooms');
      for (let x = run[0]; x < run[0] + run[2]; x++) {
        const key = `${x},${run[1]}`;
        check(!taken.has(key) && !'#H'.includes(rows[run[1]][x]), 'rooms');
        taken.add(key);
        mine.add(key);
      }
    }
    check(label && isSquare(label.x, label.y) && mine.has(`${label.x},${label.y}`), 'room numbers');
    check(Array.isArray(connects) && connects.every((n) => Number.isInteger(n) && n > 0 && n <= all.length), 'rooms');
    check(from === undefined || (Number.isInteger(from) && from >= -1 && from < all.length), 'rooms');
    return {
      shape: oneOf(room.shape, SHAPES[kind], 'rooms'), ...readBox(room, 'rooms'), label: { x: label.x, y: label.y }, connects: [...connects],
      squares: squares.map((run) => [...run]), made: room.made === true, carved: room.carved === true, from: from ?? null,
    };
  });

  const [walls, doors] = [readLines('walls'), readLines('doors')];
  check(!doors.some((door) => walls.includes(door)), 'doors');
  return {
    ...(title && { title }), seed, environment, origin, width, height, hatching, shadow, rows: [...rows], rooms, walls, doors,
    entrance: { x: entrance.x, y: entrance.y, side: entrance.side },
    stairs: readCovers('stairs', '>', ({ direction, leads, turned }) => ({ direction: oneOf(direction, compass, 'stairs'), leads: oneOf(leads, ['up', 'down'], 'stairs'), turned: turned === true })),
    slopes: readCovers('slopes', '/', ({ direction, turned }) => ({ direction: oneOf(direction, compass, 'slopes'), turned: turned === true })),
    bridges: list('bridges').map((bridge) => ({ ...readBox(bridge, 'bridges'), direction: oneOf(bridge.direction, ['east-west', 'north-south'], 'bridges') })),
    houses: readCovers('houses', 'H', () => ({})),
  };
}

/** Puts a file that has been checked back on to an empty board. Returns its rooms, and the stairs and slopes that have been turned round. */
export function restoreMap(file, board) {
  board.each((x, y) => board.put(x, y, file.rows[y][x]));
  const rooms = file.rooms.map(({ squares, from, made, carved, ...room }, i) => ({
    ...room, number: i + 1, label: { ...room.label }, connects: [...room.connects], squares: [], ...(made && { made, carved }),
  }));
  file.rooms.forEach(({ squares, from }, i) => {
    // -1 is a room that has gone since. What was cut from it still needs to know that it was.
    if (from !== null) rooms[i].from = rooms[from] ?? {};
    for (const [x, y, count] of squares) for (let n = 0; n < count; n++) board.owner[y][x + n] = rooms[i];
  });
  for (const line of file.walls) board.walls.add(line);
  for (const line of file.doors) board.doors.add(line);
  const turned = new Set();
  for (const name of ['stairs', 'slopes']) for (const { turned: once, ...thing } of file[name]) {
    board[name].push(thing);
    if (once) turned.add(thing);
  }
  board.bridges.push(...file.bridges.map((bridge) => ({ ...bridge })));
  board.houses.push(...file.houses.map((house) => ({ ...house })));
  return { rooms, turned };
}
