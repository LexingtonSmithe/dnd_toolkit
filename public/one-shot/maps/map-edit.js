// Changes made to a map by hand. They are kept as a list of steps, which are taken again each time the map is made:
//   m4.5.w.-3  moves the wall on the west (or n, north) side of square 4,5 by three squares, left or up if negative
//   l4.5.n     changes the line on the north side of a square: nothing, wall, door
//   s4.5       changes what stands on a square: nothing, pillar, boulder
//   n4.5.7.8   moves the number on square 4,5 to square 7,8 of the same room
//   t4.5.6.5.e puts stairs on the squares from 4,5 to 6,5, going down to the east (or n, s, w)
//   g4.5.6.5.e puts a slope there instead
//   c4.5       changes the stairs or slope on a square: turned round, then gone
import { inRound, roundness } from './map-lines.js';

const STEP = '[sc]\\d{1,2}\\.\\d{1,2}|[tg]\\d{1,2}(?:\\.\\d{1,2}){3}\\.[nesw]|n\\d{1,2}(?:\\.\\d{1,2}){3}|l\\d{1,2}\\.\\d{1,2}\\.[wn]|m\\d{1,2}\\.\\d{1,2}\\.[wn]\\.-?\\d{1,2}';
export const EDITS = new RegExp(`^(?:${STEP})(?:_(?:${STEP}))*$`);
export const SIDES = { w: 'west', n: 'north' };
const WAYS = { n: 'north', e: 'east', s: 'south', w: 'west' };
const OPPOSITE = { north: 'south', south: 'north', east: 'west', west: 'east' };

const keyOf = ({ x, y, side }) => `${x},${y},${side}`;
/** The squares on each side of a line: the left or upper one, then the other. */
const pairAt = ({ x, y, side }) => (side === 'west' ? [[x - 1, y], [x, y]] : [[x, y - 1], [x, y]]);
const lineBetween = ([ax, ay], [bx, by]) => (ay === by ? { x: Math.max(ax, bx), y: ay, side: 'west' } : { x: ax, y: Math.max(ay, by), side: 'north' });
/** Moves a square or a line so many squares across the way a side faces, and so many along it. */
const shift = ([x, y], side, across, along = 0) => (side === 'west' ? [x + across, y + along] : [x + along, y + across]);
const shiftLine = ({ x, y, side }, across, along = 0) => {
  const [nx, ny] = shift([x, y], side, across, along);
  return { x: nx, y: ny, side };
};

/** A box with one of its sides moved. `low` is whether that is the left or upper one. */
function resize(box, side, low, by) {
  const [start, size] = side === 'west' ? ['x', 'width'] : ['y', 'height'];
  return low ? { ...box, [start]: box[start] + by, [size]: box[size] - by } : { ...box, [size]: box[size] + by };
}

const squaresIn = ({ x, y, width, height }) => Array.from({ length: width * height }, (_, i) => [x + (i % width), y + Math.floor(i / width)]);
const footprint = (room) => squaresIn(room).filter(([x, y]) => room.shape !== 'round' || inRound(room, x, y));

export function createEditor({ board, rooms, kind, entrance, turned = new Set() }) {
  const { grid, owner, walls, doors, inner, sides } = board;
  const [dungeon, town, forest] = ['indoors-construct', 'outdoors-construct', 'outdoors-natural'].map((name) => name === kind);
  const indoors = !town && !forest;
  const exists = ([x, y]) => grid[y]?.[x] !== undefined;
  const at = ([x, y]) => grid[y]?.[x];
  const ownerOf = ([x, y]) => owner[y]?.[x];
  const allSquares = squaresIn({ x: 0, y: 0, width: board.width, height: board.height });

  let voids = new Set(); // rooms closed off with no way in, as they were after the last step

  /** What a square is part of: '#' for rock or a void, a house, a room with walls of its own, or 0 for passages, caves and open ground. */
  const space = (square) => {
    const [x, y] = square;
    if (at(square) === '#') return '#';
    if (at(square) === 'H') return board.houses.find((h) => x >= h.x && y >= h.y && x < h.x + h.width && y < h.y + h.height);
    const room = ownerOf(square);
    if (at(square) === undefined) return null;
    if (voids.has(room)) return '#';
    return room && (dungeon || town || room.made) ? room : 0;
  };
  const isSolid = (square) => ['#', 'H'].includes(at(square));
  const owned = (room) => allSquares.filter((square) => ownerOf(square) === room);
  const ownedByAll = () => {
    const lists = new Map(rooms.map((room) => [room, []]));
    for (const square of allSquares) if (ownerOf(square)) lists.get(ownerOf(square))?.push(square);
    return lists;
  };

  // ---------- Finding walls ----------

  const isLine = (line) => walls.has(keyOf(line)) || doors.has(keyOf(line));

  /** The whole straight wall that a line is part of, as { side, lines, anchor, low, loose }. Null if there is no wall there. */
  function wallAt(line) {
    const pair = pairAt(line);
    if (!pair.every(exists)) return null;
    const { side } = line;
    const collect = (fits) => {
      const lines = [line];
      for (const way of [-1, 1]) for (let i = way; fits(shiftLine(line, 0, i)); i += way) lines.push(shiftLine(line, 0, i));
      return lines;
    };
    const spaces = pair.map(space);
    if (spaces[0] === spaces[1]) {
      // It stands by itself inside one space, such as a ruin.
      const fits = (other) => pairAt(other).every((square) => exists(square) && space(square) === spaces[0]) && isLine(other);
      return fits(line) ? { side, loose: true, lines: collect(fits) } : null;
    }
    if (!pair.some(isSolid) && !isLine(line)) return null; // an opening
    // The wall belongs to the room on one side of it. Between two rooms, it goes with the shorter one.
    const named = [0, 1].filter((i) => typeof spaces[i] === 'object');
    const runs = (named.length ? named : [0, 1].filter((i) => spaces[i] === 0)).filter((i) => inner(...pair[i])).map((i) => {
      const anchor = spaces[i];
      const low = i === 1; // the wall is on the left of its room, or above it
      if (anchor.shape === 'round' && footprint(anchor).every((square) => ownerOf(square) === anchor)) {
        // A curved wall moves as one, from each end of the room's rows or columns.
        const ends = new Map();
        for (const [x, y] of footprint(anchor)) {
          const [across, along] = side === 'west' ? [x, y] : [y, x];
          const end = ends.get(along) ?? across;
          ends.set(along, low ? Math.min(end, across) : Math.max(end, across));
        }
        return { side, anchor, low, round: true, lines: [...ends].map(([along, across]) => {
          const position = across + (low ? 0 : 1);
          return side === 'west' ? { x: position, y: along, side } : { x: along, y: position, side };
        }) };
      }
      const fits = (other) => {
        const squares = pairAt(other);
        if (!squares.every(exists) || !inner(...squares[i]) || space(squares[i]) !== anchor) return false;
        const beyond = space(squares[1 - i]);
        return anchor === 0 ? beyond === '#' : beyond !== anchor;
      };
      return { side, anchor, low, lines: collect(fits) };
    });
    return runs.sort((a, b) => a.lines.length - b.lines.length)[0] ?? null;
  }

  // ---------- Keeping the map sound ----------

  /** How things were before a step, to compare with. */
  function remember() {
    const spaces = grid.map((row, y) => row.map((_, x) => space([x, y])));
    const [oldWalls, oldDoors] = [new Set(walls), new Set(doors)];
    return {
      space: ([x, y]) => spaces[y][x],
      isOpen: (a, b) => ![a, b].some(([x, y]) => spaces[y][x] === '#') && !oldWalls.has(keyOf(lineBetween(a, b))),
      isDoor: (a, b) => oldDoors.has(keyOf(lineBetween(a, b))),
      reached: indoors ? reach() : null,
    };
  }

  /** Everywhere people can get to from the way in, whatever is standing in the way. */
  function reach() {
    const seen = new Set([String(entrance)]);
    for (const key of seen) {
      const from = key.split(',').map(Number);
      for (const to of sides(...from)) if (at(to) !== '#' && !walls.has(keyOf(lineBetween(from, to)))) seen.add(String(to));
    }
    return seen;
  }

  /** Makes a square part of whatever is at another. What a wall leaves behind beside a house is open ground, unless the house is what is `growing`. */
  function annex(square, like, growing) {
    const [x, y] = square;
    if (at(like) === 'H' && !growing) {
      grid[y][x] = '.';
      owner[y][x] = null;
      return;
    }
    const room = ownerOf(like);
    let tile = at(square);
    if (isSolid(like)) tile = at(like);
    else if (tile === '#') tile = '.';
    else if (town && room !== ownerOf(square)) tile = room ? '_' : at(like) === ':' ? ':' : '.';
    else if (town && tile === 'H') tile = at(like) === ':' ? ':' : room ? '_' : '.';
    else if (forest && tile === 'T') tile = '.';
    grid[y][x] = tile;
    owner[y][x] = isSolid(like) ? null : room;
  }

  /** Puts walls round squares that have changed hands, and takes away those that are no longer between two spaces. */
  function seal(changed, before) {
    for (const square of changed) for (const beside of sides(...square)) {
      const key = keyOf(lineBetween(square, beside));
      const [a, b] = [space(square), space(beside)];
      if (a === b || isSolid(square) || isSolid(beside)) {
        walls.delete(key);
        doors.delete(key);
      } else if (!doors.has(key)) {
        // A passage still opens into the room that has grown over the start of it.
        const [oldA, oldB] = [before.space(square), before.space(beside)];
        const open = dungeon && before.isOpen(square, beside) && (oldA !== oldB || oldA === 0);
        if (!open) walls.add(key);
      }
    }
  }

  /** Digs a passage back through the rock to anywhere that a moved wall has cut off. */
  function reconnect(before, removed) {
    for (;;) {
      const now = reach();
      const lost = new Set([...before.reached].filter((key) => !now.has(key) && at(key.split(',').map(Number)) !== '#'));
      if (!lost.size) return;
      const cameFrom = new Map([...now].map((key) => [key, null]));
      let end;
      for (const key of cameFrom.keys()) {
        const from = key.split(',').map(Number);
        for (const to of sides(...from)) {
          const next = String(to);
          if (cameFrom.has(next) || !before.isOpen(from, to) || !(removed.has(next) || lost.has(next))) continue;
          cameFrom.set(next, key);
          if (lost.has(next)) end = next;
          if (end) break;
        }
        if (end) break;
      }
      if (!end) return;
      const path = [];
      for (let key = end; key; key = cameFrom.get(key)) path.unshift(key.split(',').map(Number));
      if (!dig(path, before)) return;
    }
  }

  /** Keeps passages joined to a room whose wall has moved away from them. */
  function follow(room, before, removed) {
    for (const key of removed) {
      const start = key.split(',').map(Number);
      const from = sides(...start).find((to) => at(to) !== '#' && before.space(to) !== room && before.isOpen(start, to));
      if (at(start) !== '#' || !from) continue;
      const cameFrom = new Map([[key, null]]);
      let end;
      for (const step of cameFrom.keys()) {
        const here = step.split(',').map(Number);
        end = sides(...here).find((to) => ownerOf(to) === room && before.isOpen(here, to));
        if (end) {
          const path = [end];
          for (let back = step; back; back = cameFrom.get(back)) path.push(back.split(',').map(Number));
          dig([...path, from], before);
          break;
        }
        for (const to of sides(...here)) if (removed.has(String(to)) && at(to) === '#' && !cameFrom.has(String(to))) cameFrom.set(String(to), step);
      }
    }
  }

  /** Digs along a path, from one end to the other. Returns false if there was nothing to do. */
  function dig(path, before) {
    const dug = path.slice(1, -1);
    if (!dug.length) {
      // Nothing to dig through, so a wall has come between them. It gets a door.
      const shut = keyOf(lineBetween(...path));
      if (!walls.delete(shut)) return false;
      doors.add(shut);
      return true;
    }
    for (const [x, y] of dug) {
      grid[y][x] = '.';
      owner[y][x] = null;
    }
    seal(dug, before);
    path.slice(1).forEach((to, i) => walls.delete(keyOf(lineBetween(path[i], to))));
    // A door goes with the wall of the room.
    if (before.isDoor(path.at(-2), path.at(-1)) && space(path[0]) !== space(path[1])) {
      doors.delete(keyOf(lineBetween(path.at(-2), path.at(-1))));
      doors.add(keyOf(lineBetween(path[0], path[1])));
    }
    return true;
  }

  /** Makes what is left of a passage part of the room that has grown round it, so that no wall is thought to be between them. */
  function absorb() {
    const curved = (room) => room.shape === 'round' && footprint(room).every((square) => ownerOf(square) === room);
    const ways = (square) => sides(...square).filter((to) => at(to) !== '#' && !walls.has(keyOf(lineBetween(square, to))));
    const isDoor = (a, b) => doors.has(keyOf(lineBetween(a, b)));
    const isPassage = (square) => at(square) !== '#' && space(square) === 0;
    const join = (squares, room) => {
      for (const [x, y] of squares) owner[y][x] = room;
      for (const square of squares) for (const to of sides(...square)) {
        if (ownerOf(to) !== room) continue;
        walls.delete(keyOf(lineBetween(square, to)));
        doors.delete(keyOf(lineBetween(square, to)));
      }
    };
    // Squares that open into the same room on two sides
    for (let again = true; again;) {
      again = false;
      for (const square of allSquares) {
        if (!isPassage(square) || !inner(...square)) continue;
        const beside = ways(square).filter((to) => !isDoor(square, to)).map(space).filter(Boolean);
        const room = beside.find((one, i) => beside.indexOf(one) !== i);
        if (!room || curved(room)) continue;
        join([square], room);
        again = true;
      }
    }
    // Stretches that lead nowhere but the one room
    const seen = new Set();
    for (const start of allSquares) {
      if (!isPassage(start) || seen.has(String(start))) continue;
      const stretch = [start];
      const leads = new Set();
      let door = false;
      seen.add(String(start));
      for (const square of stretch) for (const to of ways(square)) {
        if (isDoor(square, to)) door = true;
        else if (!isPassage(to)) leads.add(space(to));
        else if (!seen.has(String(to))) {
          seen.add(String(to));
          stretch.push(to);
        }
      }
      const [room] = leads;
      if (leads.size !== 1 || door || !stretch.every((square) => inner(...square))) continue;
      if (!curved(room)) join(stretch, room);
      else {
        // It would spoil the curve, so it is filled in.
        for (const [x, y] of stretch) grid[y][x] = '#';
        seal(stretch);
      }
    }
  }

  /** Whether the whole of a square is floor. The curved walls of a dungeon room cut across some of them. */
  function isWhole([x, y]) {
    const room = ownerOf([x, y]);
    if (!dungeon || !room) return true;
    const [right, bottom] = [room.x + room.width - 1, room.y + room.height - 1];
    if (room.shape === 'rounded') return !((x === room.x || x === right) && (y === room.y || y === bottom));
    if (room.shape !== 'round') return true;
    const radius = roundness(room);
    const off = (square, start, size) => Math.max(0, Math.abs(square + 0.5 - start - size / 2) + 0.5 - (size / 2 - radius));
    return Math.hypot(off(x, room.x, room.width), off(y, room.y, room.height)) <= radius;
  }

  const isDivided = (squares) => squares.some((square) => squares.some((other) => Math.abs(square[0] - other[0]) + Math.abs(square[1] - other[1]) === 1 && isLine(lineBetween(square, other))));

  /** Takes away stairs and slopes that no longer fit. */
  function clearFlights() {
    for (const [name, tile] of [['stairs', '>'], ['slopes', '/']]) {
      board[name] = board[name].filter((thing) => {
        const squares = squaresIn(thing);
        if (!isDivided(squares) && squares.every((square) => at(square) === tile && isWhole(square))) return true;
        for (const [x, y] of squares) if (grid[y][x] === tile) grid[y][x] = '.';
        return false;
      });
    }
  }

  /** Clears away what no longer fits, and works out the shape of each room and where its number goes. */
  function tidy() {
    clearFlights();
    for (const [room, squares] of ownedByAll()) {
      if (!squares.length) {
        rooms.splice(rooms.indexOf(room), 1);
        continue;
      }
      const [xs, ys] = [squares.map(([x]) => x), squares.map(([, y]) => y)];
      const [x, y] = [Math.min(...xs), Math.min(...ys)];
      const box = { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
      const full = squares.length === box.width * box.height;
      if (!dungeon) Object.assign(room, box);
      else {
        // A room that has been divided keeps its outline, for as long as nothing has moved.
        const outline = room.shape === 'irregular' ? [] : footprint(room);
        const all = new Set(outline.map(String));
        const whole = outline.every((square) => ownerOf(square) === room || ownerOf(square)?.from === room) && squares.every((square) => all.has(String(square)));
        if (!whole) Object.assign(room, box, { shape: !full || room.from ? 'irregular' : room.shape === 'rounded' ? 'rounded' : 'square' });
        if (room.shape === 'rounded') {
          const corners = [[room.x, room.y], [room.x + room.width - 1, room.y], [room.x, room.y + room.height - 1], [room.x + room.width - 1, room.y + room.height - 1]];
          const opens = corners.some((corner) => sides(...corner).some((to) => at(to) !== '#' && ownerOf(to) !== room && !walls.has(keyOf(lineBetween(corner, to)))));
          if (opens || Math.min(room.width, room.height) < 4) room.shape = 'square';
        }
      }
      const { label } = room;
      if (label && ownerOf([label.x, label.y]) === room && isFree([label.x, label.y])) continue;
      const free = squares.filter(isFree);
      const [cx, cy] = [x + (box.width - 1) / 2, y + (box.height - 1) / 2];
      const far = ([sx, sy]) => Math.hypot(sx - cx, sy - cy);
      const [lx, ly] = (free.length ? free : squares).reduce((best, square) => (far(square) < far(best) ? square : best));
      room.label = { x: lx, y: ly };
    }
    clearFlights(); // again, as the rooms may have changed shape
  }

  // ---------- Moving walls ----------

  /** Moves a wall that stands by itself, and makes those that join it longer or shorter. Returns how far it went. */
  function moveLoose({ side, lines }, by) {
    const way = Math.sign(by);
    let far = 0;
    const free = (line) => {
      const squares = pairAt(line);
      return squares.every(exists) && squares.some((square) => inner(...square)) && space(squares[0]) === space(squares[1]);
    };
    const home = space(pairAt(lines[0])[0]);
    while (far < Math.abs(by) && lines.every((line) => {
      const to = shiftLine(line, (far + 1) * way);
      return free(to) && space(pairAt(to)[0]) === home;
    })) far++;
    if (!far) return 0;
    const states = lines.map((line) => (doors.has(keyOf(line)) ? doors : walls));
    lines.forEach((line, i) => states[i].delete(keyOf(line)));
    // The walls that meet it, at each corner along its length.
    const joining = side === 'west' ? 'north' : 'west';
    const corners = new Set(lines.flatMap((line) => [line, shiftLine(line, 0, 1)]).map(({ x, y }) => `${x},${y}`));
    for (const corner of corners) {
      const [x, y] = corner.split(',').map(Number);
      const ahead = (d) => { // the line that far on from the corner, in the direction of the move
        const [lx, ly] = shift([x, y], side, way > 0 ? d - 1 : -d);
        return { x: lx, y: ly, side: joining };
      };
      const [on, back] = [isLine(ahead(1)), isLine(ahead(0))];
      for (let d = 1; d <= far && on !== back; d++) {
        const line = ahead(d);
        if (back && free(line)) walls.add(keyOf(line));
        if (on) {
          walls.delete(keyOf(line));
          doors.delete(keyOf(line));
        }
      }
    }
    const moved = lines.map((line) => shiftLine(line, far * way));
    moved.forEach((line, i) => {
      walls.delete(keyOf(line));
      doors.delete(keyOf(line));
      states[i].add(keyOf(line));
    });
    tidy();
    moved.forEach(enclose);
    return far * way;
  }

  /** Gives rock to the voids beside it, so that a door can still be put in the wall. */
  function fill(squares) {
    const left = squares.filter(([square]) => at(square) === '#');
    for (const [[x, y], room] of left) {
      grid[y][x] = '.';
      owner[y][x] = room;
    }
    for (const [square, room] of left) for (const beside of sides(...square)) {
      const key = keyOf(lineBetween(square, beside));
      doors.delete(key);
      if (isSolid(beside) || ownerOf(beside) === room) walls.delete(key);
      else walls.add(key);
    }
    // Any part of a void that has been separated from the rest is only rock.
    for (const room of voids) {
      const [first, ...rest] = piecesOf(owned(room)).sort((a, b) => b.length - a.length);
      if (!first) continue;
      for (const [x, y] of rest.flat()) {
        grid[y][x] = '#';
        owner[y][x] = null;
      }
      seal(rest.flat());
    }
  }

  /** Sorts squares into groups that touch. */
  function piecesOf(squares) {
    const left = new Set(squares.map(String));
    const pieces = [];
    for (const start of left) {
      const piece = [start.split(',').map(Number)];
      left.delete(start);
      for (const square of piece) for (const to of sides(...square)) if (left.delete(String(to))) piece.push(to);
      pieces.push(piece);
    }
    return pieces;
  }

  /** Whether taking these squares away would leave a room in more pieces than it is in now. */
  function splits(squares) {
    const taken = new Set(squares.map(String));
    const pieces = (room, gone) => piecesOf(owned(room).filter((square) => !gone.has(String(square)))).length;
    const losing = new Set(squares.map(space).filter((there) => rooms.includes(there)));
    return [...losing].some((room) => pieces(room, taken) > pieces(room, new Set()));
  }

  /** Moves a wall by up to so many squares, stopping one short of the edge and of anything else in the way. Returns how far it went. */
  function move(line, by) {
    const wall = wallAt(line);
    if (!wall || !by) return 0;
    if (wall.loose) return moveLoose(wall, by);
    const { side, anchor, low, lines } = wall;
    const before = remember();
    const way = Math.sign(by);
    const grows = low === (way < 0);
    let far = Math.abs(by);
    const changes = []; // [square, the square it becomes like]
    const carried = [];
    const filled = []; // [square, the void it joins]
    if (wall.round) {
      const mine = new Set(footprint(anchor).map(String));
      const rockSquare = [0, 0]; // the edge is always rock, apart from the way in
      let box;
      for (; far; far--) {
        box = resize(anchor, side, low, far * way);
        if (Math.min(box.width, box.height) < 3) continue;
        const wanted = footprint(box);
        const added = wanted.filter((square) => !mine.has(String(square)));
        if (!added.every((square) => inner(...square) && ['#', 0].includes(space(square)))) continue;
        const kept = new Set(wanted.map(String));
        const middle = [anchor.label.x, anchor.label.y];
        for (const square of added) changes.push([square, middle]);
        for (const square of footprint(anchor)) if (!kept.has(String(square))) changes.push([square, rockSquare]);
        break;
      }
      if (!far) return 0;
      if (grows) for (const from of lines) if (doors.has(keyOf(from))) carried.push({ from, to: shiftLine(from, far * way), state: 'door' });
      const shown = { x: box.x, y: box.y, width: box.width, height: box.height };
      // Copied before the outline changes, as the copy is made from squares inside it.
      const rock = changes.filter(([, like]) => like === rockSquare);
      for (const [square, like] of changes) if (like !== rockSquare) annex(square, like);
      for (const [[x, y]] of rock) {
        grid[y][x] = '#';
        owner[y][x] = null;
      }
      Object.assign(anchor, shown);
    } else {
      const columns = lines.map((from) => {
        const behind = pairAt(from)[way > 0 ? 0 : 1];
        return { from, behind, ahead: (d) => shift(behind, side, d * way) };
      });
      const reaches = columns.map(() => 0);
      const plan = () => {
        reaches.fill(0);
        if (grows) {
          for (let d = 1; d <= far; d++) {
            const clear = columns.every(({ ahead }) => {
              if (!exists(ahead(d)) || !inner(...ahead(d))) return false;
              const there = space(ahead(d));
              // It can push back a room it already touches, but not run into another, or into a house.
              return there === anchor || there === 0 || there === '#' || (!board.houses.includes(there) && there === space(ahead(1)) && space(ahead(d + 1)) === there);
            });
            if (!clear) far = d - 1;
          }
          reaches.fill(far);
        } else {
          // Each part of the wall stops one square before the far side of its room.
          columns.forEach(({ ahead }, i) => {
            while (reaches[i] < far && space(ahead(reaches[i] + 1)) === anchor && space(ahead(reaches[i] + 2)) === anchor) reaches[i]++;
          });
          far = Math.max(...reaches);
        }
        changes.length = 0;
        columns.forEach(({ behind, ahead }, i) => {
          for (let d = 1; d <= reaches[i]; d++) if (space(ahead(d)) !== space(behind)) changes.push([ahead(d), behind]);
        });
      };
      plan();
      while (far && splits(changes.map(([square]) => square))) {
        far--;
        plan();
      }
      if (!far) return 0;
      columns.forEach(({ from }, i) => {
        if (!reaches[i]) return;
        const state = doors.has(keyOf(from)) ? 'door' : walls.has(keyOf(from)) ? 'wall' : pairAt(from).some(isSolid) ? null : 'open';
        carried.push({ from, to: shiftLine(from, reaches[i] * way), state });
      });
      for (const [square, like] of changes) {
        // What a wall leaves behind beside a void is rock at first, so that passages can be dug through it.
        if (!voids.has(ownerOf(like))) annex(square, like, grows);
        else {
          filled.push([square, ownerOf(like)]);
          grid[square[1]][square[0]] = '#';
          owner[square[1]][square[0]] = null;
        }
      }
      if (board.houses.includes(anchor)) Object.assign(anchor, resize(anchor, side, low, far * way));
    }
    const changed = changes.map(([square]) => square);
    for (const { from } of carried) {
      walls.delete(keyOf(from));
      doors.delete(keyOf(from));
    }
    seal(changed, before);
    for (const { to, state } of carried) {
      const pair = pairAt(to);
      if (!state || pair.some(isSolid) || space(pair[0]) === space(pair[1])) continue;
      walls.delete(keyOf(to));
      doors.delete(keyOf(to));
      if (state !== 'open') (state === 'door' ? doors : walls).add(keyOf(to));
    }
    if (indoors) {
      const removed = new Set(changed.filter((square) => at(square) === '#').map(String));
      if (dungeon && anchor) follow(anchor, before, removed);
      reconnect(before, removed);
      if (dungeon) absorb();
      fill(filled);
    }
    tidy();
    return far * way;
  }

  // ---------- Drawing walls, and the rooms they make ----------

  /** The squares closed in with this one by walls, doors, rock and houses. */
  function enclosed(square) {
    const seen = new Set([String(square)]);
    for (const key of seen) {
      const from = key.split(',').map(Number);
      const solid = isSolid(from) && space(from);
      for (const to of sides(...from)) if (!isLine(lineBetween(from, to)) && (isSolid(to) && space(to)) === solid) seen.add(String(to));
    }
    return seen;
  }

  /** Whether a room is a void: closed off by hand from the space around it, with no way in. A door makes it a room. */
  function isVoid(room) {
    if (!room?.made || room.carved) return false;
    const seen = new Set([String(allSquares.find((square) => ownerOf(square) === room))]);
    for (const key of seen) {
      const from = key.split(',').map(Number);
      // Voids that only open into each other are still voids.
      if (!ownerOf(from)?.made || ownerOf(from).carved || key === String(entrance)) return false;
      for (const to of sides(...from)) if (!isSolid(to) && !walls.has(keyOf(lineBetween(from, to)))) seen.add(String(to));
    }
    return true;
  }

  /** Makes a room if a new wall has closed off a space. */
  function enclose(line) {
    const [one, two] = pairAt(line);
    const first = enclosed(one);
    if (first.has(String(two))) return;
    const areas = [first, enclosed(two)].map((keys) => {
      const squares = [...keys].map((key) => key.split(',').map(Number));
      const shut = !keys.has(String(entrance)) && squares.every((square) => sides(...square).every((to) => !doors.has(keyOf(lineBetween(square, to)))));
      return { squares, shut };
    });
    const usable = areas.filter(({ squares, shut }, i) => {
      if (at(squares[0]) === 'H' || !squares.every(([x, y]) => inner(x, y))) return false;
      if (at(squares[0]) === '#') return true;
      const has = new Set(squares.map(String));
      const other = areas[1 - i];
      // A number inside moves out to the rest of its room, if that is the part with a way in.
      const leaves = (room) => shut && !other.shut && other.squares.some((square) => ownerOf(square) === room);
      if (rooms.some((room) => has.has(`${room.label.x},${room.label.y}`) && !leaves(room))) return false;
      return !indoors || squares.some(ownerOf); // part of a passage isn't a room
    });
    if (!usable.length) return;
    const { squares } = usable.sort((a, b) => b.shut - a.shut || a.squares.length - b.squares.length)[0];
    const carved = at(squares[0]) === '#';
    const from = carved ? null : squares.map(ownerOf).find(Boolean) ?? null;
    const room = { made: true, carved, from, connects: [], shape: dungeon ? 'irregular' : town ? 'building' : forest ? 'enclosure' : 'cave' };
    const has = new Set(squares.map(String));
    for (const [x, y] of squares) {
      if (carved || (forest && grid[y][x] === 'T')) grid[y][x] = '.';
      if (town && !(from && 'o*'.includes(grid[y][x]))) grid[y][x] = '_';
      owner[y][x] = room;
    }
    for (const square of squares) for (const beside of sides(...square)) {
      const key = keyOf(lineBetween(square, beside));
      if (has.has(String(beside)) || doors.has(key)) continue;
      if (isSolid(beside)) walls.delete(key);
      else walls.add(key);
    }
    rooms.push(room);
    tidy();
  }

  /** Lets a room that was closed off by hand go back to what it was part of, once a wall is taken away. */
  function release(line) {
    const pair = pairAt(line);
    for (const i of [0, 1]) {
      const [room, other] = [ownerOf(pair[i]), pair[1 - i]];
      if (!room?.made || room.carved || ownerOf(other) === room) continue;
      if (ownerOf(other) !== room.from && (dungeon || space(other) !== 0)) continue;
      const home = rooms.includes(room.from) ? room.from : null;
      for (const [x, y] of owned(room)) {
        owner[y][x] = home;
        if (town && !home) grid[y][x] = '.';
      }
      rooms.splice(rooms.indexOf(room), 1);
      for (const part of rooms) if (part.from === room) part.from = home;
      tidy();
      return;
    }
  }

  /** Whether there is a wall or door to see on a line, rather than a gap in a longer wall. */
  const isDrawn = (line) => isLine(line) || pairAt(line).some(isSolid);

  function canDraw(line) {
    const pair = pairAt(line);
    if (!pair.every(exists) || !pair.some(([x, y]) => inner(x, y))) return false;
    if (isSolid(pair[0]) !== isSolid(pair[1]) || pair.some((square) => at(square) === 'H')) return false;
    return !pair.every((square) => '>/=~'.includes(at(square)));
  }

  function draw(line) {
    if (!canDraw(line)) return false;
    const key = keyOf(line);
    if (doors.delete(key)) release(line);
    else if (walls.delete(key)) {
      if (!isSolid(pairAt(line)[0])) doors.add(key);
    } else {
      walls.add(key);
      enclose(line);
      tidy();
    }
    return true;
  }

  // ---------- Squares ----------

  const canPlace = (x, y) => exists([x, y]) && '.,_o*'.includes(grid[y][x]) && String(entrance) !== `${x},${y}` && !isVoid(owner[y][x]);

  function place(x, y) {
    if (!canPlace(x, y)) return false;
    grid[y][x] = { o: '*', '*': town && owner[y][x] ? '_' : '.' }[grid[y][x]] ?? 'o';
    tidy();
    return true;
  }

  // ---------- Stairs and slopes ----------

  /** The stairs or slope on a square, if any. */
  const flightAt = (x, y) => [...board.stairs, ...board.slopes].find((thing) => space([x, y]) !== '#' && x >= thing.x && y >= thing.y && x < thing.x + thing.width && y < thing.y + thing.height) ?? null;

  /** Whether stairs or a slope can fill these squares. */
  function canLay(area) {
    const squares = squaresIn(area);
    return indoors && squares.every((square) => at(square) === '.' && space(square) !== '#' && isWhole(square)) && !isDivided(squares);
  }

  function lay(letter, ax, ay, bx, by, direction) {
    const area = { x: Math.min(ax, bx), y: Math.min(ay, by), width: Math.abs(ax - bx) + 1, height: Math.abs(ay - by) + 1 };
    if (!canLay(area)) return false;
    for (const [x, y] of squaresIn(area)) grid[y][x] = letter === 't' ? '>' : '/';
    if (letter === 't') board.stairs.push({ ...area, direction, leads: 'down' });
    else board.slopes.push({ ...area, direction });
    tidy();
    return true;
  }

  /** Turns stairs or a slope round, or takes them away if they are in `turned` already. */
  function turn(x, y) {
    const thing = flightAt(x, y);
    if (!thing) return false;
    if (turned.has(thing)) {
      for (const [sx, sy] of squaresIn(thing)) grid[sy][sx] = '.';
      tidy();
      return true;
    }
    turned.add(thing);
    if (thing.leads) thing.leads = thing.leads === 'up' ? 'down' : 'up';
    else thing.direction = OPPOSITE[thing.direction];
    return true;
  }

  // ---------- Numbers ----------

  /** Whether a number can stand on a square. */
  const isFree = ([x, y]) => board.isOpen(x, y) && !'>/'.includes(grid[y][x]);

  /** The room whose number is on a square, if any. */
  const numberAt = (x, y) => rooms.find((room) => room.label.x === x && room.label.y === y && !isVoid(room)) ?? null;

  /** The free square of a room that is nearest to a point. */
  function nearestIn(room, px, py) {
    const far = ([x, y]) => Math.hypot(x + 0.5 - px, y + 0.5 - py);
    const free = owned(room).filter(isFree);
    return free.length ? free.reduce((best, square) => (far(square) < far(best) ? square : best)) : [room.label.x, room.label.y];
  }

  function renumber(x, y, toX, toY) {
    const room = numberAt(x, y);
    if (!room || (x === toX && y === toY) || ownerOf([toX, toY]) !== room || !isFree([toX, toY])) return false;
    room.label = { x: toX, y: toY };
    return true;
  }

  /** Takes one step. Returns how far a wall moved, or whether anything changed. A step that no longer makes sense does nothing. */
  function apply(step) {
    const result = take(step);
    // Outdoors, a closed space is still ground.
    if (indoors) voids = new Set(rooms.filter(isVoid));
    return result;
  }

  function take(step) {
    const [x, y, side, by] = step.slice(1).split('.');
    const line = { x: Number(x), y: Number(y), side: SIDES[side] };
    if (step[0] === 's') return place(line.x, line.y);
    if (step[0] === 'c') return turn(line.x, line.y);
    if ('tg'.includes(step[0])) {
      const [ax, ay, bx, to, way] = step.slice(1).split('.');
      return lay(step[0], Number(ax), Number(ay), Number(bx), Number(to), WAYS[way]);
    }
    if (step[0] === 'n') return renumber(...step.slice(1).split('.').map(Number));
    return step[0] === 'l' ? draw(line) : move(line, Number(by));
  }

  /**
   * Numbers the rooms again and works out which of them join, once every step has been taken.
   * Returns the rooms, and the squares of voids. Those are solid rock indoors, but the board remembers what was there.
   */
  function finish() {
    const voids = rooms.filter(isVoid);
    const shown = rooms.filter((room) => !voids.includes(room));
    shown.forEach((room, i) => Object.assign(room, { number: i + 1 }));
    for (const [room, squares] of ownedByAll()) room.squares = squares;
    const solid = new Set(indoors ? voids.flatMap((room) => room.squares.map(String)) : []);
    const result = { rooms: shown, solid, voids: voids.length, cutOff: 0 };
    if (!indoors) return result;
    const reached = reach();
    result.cutOff = shown.filter(({ label }) => !reached.has(`${label.x},${label.y}`)).length;
    for (const room of shown) {
      // A void against the outside of a room changes its shape. One in the middle is a hole in it.
      const cut = dungeon && room.shape !== 'irregular' && footprint(room).some((square) => solid.has(String(square)) && sides(...square).some((to) => at(to) === '#'));
      room.drawn = cut ? 'irregular' : room.shape;
      const joined = new Set();
      const seen = new Set(room.squares.map(String));
      for (const key of seen) {
        const from = key.split(',').map(Number);
        for (const to of sides(...from)) {
          if (at(to) === '#' || walls.has(keyOf(lineBetween(from, to)))) continue;
          if (ownerOf(to) && ownerOf(to) !== room) joined.add(ownerOf(to).number);
          else seen.add(String(to));
        }
      }
      room.connects = [...joined].sort((a, b) => a - b);
    }
    return result;
  }

  if (indoors) voids = new Set(rooms.filter(isVoid)); // a map from a file can have some already
  return { apply, finish, wallAt, spaceAt: (x, y) => space([x, y]), isDrawn, canDraw, canPlace, canLay, flightAt, numberAt, nearestIn, isDoor: (line) => doors.has(keyOf(line)), isWall: (line) => walls.has(keyOf(line)) };
}
