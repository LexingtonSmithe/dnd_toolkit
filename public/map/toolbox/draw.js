// Draws a map. Unlike maps/map-svg.js, one map can have smooth and rough walls, and any mix of floors.
import { hatching, outlines, pushed, roundness, scatter } from '../maps/map-lines.js';
import { at, entranceLine, isBarrier, isOpenGround, keyOf, layout, levelOf, numbersOf, readLine, squaresIn, squaresOfRound, styleOf, TRAPS, withoutSecrets } from './floor.js';
import { drawThing } from './things.js';

const S = 20; // units to a square
const WALL = 2.2;
/** How far the background and the shadow reach from the walls, in squares. 0 leaves them out, and the most fills all the rock. */
export const REACH = { background: 0.8, shadow: 0.9, most: 3 };
const round = (n) => Math.round(n * 10) / 10;
const box = (x, y, w, h) => `M${round(x)} ${round(y)}h${round(w)}v${round(h)}h${round(-w)}z`;
const around = ([x, y]) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];

/** Whether each square, as rows, has rock close enough to the walls to have a pattern. It leaves out those hidden under a floor. */
function rockNear({ width, height }, isInside, reach) {
  const look = reach === Infinity ? 0 : Math.ceil(reach) + 1;
  const any = (x, y, far) => {
    for (let b = y - far; b <= y + far; b++) for (let a = x - far; a <= x + far; a++) if (isInside(a, b)) return true;
    return false;
  };
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => (reach === Infinity || any(x, y, look))
    && !squaresIn({ x: x - 1, y: y - 1, width: 3, height: 3 }).every(([a, b]) => isInside(a, b))));
}

// All the crosshatching for the last size of map, as [x, y, path data] with the square each stroke is in. It is slow to work out.
let hatched = { size: '', strokes: [] };

/** Crosshatching in small patches, set at angles to each other */
function crosshatch(state, isInside, reach) {
  const { width, height } = state;
  const size = `${width},${height}`;
  if (hatched.size !== size) {
    const within = (n, most) => Math.max(0, Math.min(most - 1, Math.floor(n)));
    hatched = { size, strokes: hatching(width, height, () => false, Infinity).map(([ax, ay, bx, by]) => [
      within((ax + bx) / 2, width), within((ay + by) / 2, height), `M${round(ax * S)} ${round(ay * S)}L${round(bx * S)} ${round(by * S)}`,
    ]) };
  }
  const near = rockNear(state, isInside, reach);
  return [[0.6, hatched.strokes.filter(([x, y]) => near[y][x]).map(([, , d]) => d).join('')]];
}

/** Dots of three sizes, scattered evenly */
function dapple(state, isInside, reach) {
  const each = 4; // dots across a square
  const sizes = [[0.9, ''], [1.4, ''], [2, '']];
  rockNear(state, isInside, reach).forEach((cells, y) => cells.forEach((isNear, x) => {
    for (let i = 0; isNear && i < each * each; i++) {
      const [column, row] = [x * each + (i % each), y * each + Math.floor(i / each)];
      const [dx, dy, size] = [120, 121, 122].map((salt) => scatter(column, row, salt));
      sizes[Math.floor(size * 3)][1] += `M${round(((column + 0.1 + dx * 0.8) / each) * S)} ${round(((row + 0.1 + dy * 0.8) / each) * S)}h0`;
    }
  }));
  return sizes;
}

const DOTS = { across: 4, least: 1.3, most: 2.9, sizes: 7 }; // how many to a square, and how wide they are

/** Dots in even, staggered rows, which get bigger towards the walls */
function halftone(state, isInside, reach) {
  const { across, least, most, sizes } = DOTS;
  const far = Math.min(reach, REACH.most); // where they are smallest
  const look = Math.ceil(far);
  const rows = Array.from({ length: sizes }, () => '');
  rockNear(state, isInside, reach).forEach((cells, y) => cells.forEach((isNear, x) => {
    if (!isNear) return;
    const floor = squaresIn({ x: x - look, y: y - look, width: 2 * look + 1, height: 2 * look + 1 }).filter(([a, b]) => isInside(a, b));
    for (let i = 0; i < across * across; i++) {
      const row = Math.floor(i / across);
      const [px, py] = [x + ((i % across) + (row % 2 ? 0.75 : 0.25)) / across, y + (row + 0.5) / across];
      let off = far;
      for (const [a, b] of floor) off = Math.min(off, Math.hypot(Math.max(a - px, 0, px - a - 1), Math.max(b - py, 0, py - b - 1)));
      rows[Math.round((1 - off / far) * (sizes - 1))] += `M${round(px * S)} ${round(py * S)}h0`;
    }
  }));
  return rows.map((d, i) => [round(least + ((most - least) * i) / (sizes - 1)), d]);
}

/** Slanting lines, all the same way */
function slants({ width, height }) {
  let d = '';
  for (let x = S / 4; x < (width + height) * S; x += S / 4) d += `M${x} 0L${x - height * S} ${height * S}`;
  return [[0.6, d]];
}

/**
 * The patterns there can be in the rock. Each gives line widths with path data to draw at that width. It covers what is
 * within `reach` squares of the walls, or everything if that is Infinity, and can go further, as the rest is trimmed off.
 */
export const PATTERNS = { crosshatch, dapple, halftone, lines: slants };

/** What the players shouldn't see. */
const isSecret = ({ kind }) => Boolean(TRAPS[kind]) || kind === 'label' || kind === 'number';

/** The map as the players know it, for them to keep: nothing in it says what has been left out. */
export function forPlayersOnly(before) {
  const state = structuredClone(withoutSecrets(before));
  state.things = state.things.filter((thing) => !isSecret(thing));
  return { ...state, seed: 'players' }; // a generated map could be made again from its own
}

/**
 * The map as SVG text, in two colours, with a margin of one square. `forPlayers` leaves out what is secret.
 * `name` keeps its ids apart from those of other maps on the same page.
 */
export function toSvg(given, { fore, back, pattern: kind = 'crosshatch', background = REACH.background, shadow = REACH.shadow, forPlayers = false, isFramed = true, name: idName = 'map' }) {
  const state = forPlayers ? withoutSecrets(given) : given;
  const { width, height } = state;
  const { rooms, walls, doors, windows, fittings } = layout(state);
  const numbers = numbersOf(state);
  const line = (d, size = 0.9, extra = '') => (d ? `<path fill="none" stroke="${fore}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round" ${extra}d="${d}"/>` : '');
  const shape = (d, size) => (d ? `<path fill="${back}" stroke="${fore}" stroke-width="${size}" stroke-linejoin="round" d="${d}"/>` : '');
  const letter = (text, x, y, size, more = '') => `<text ${more}x="${x}" y="${y}" fill="${fore}" stroke="${back}" stroke-width="4" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${size}" font-weight="700">${text}</text>`;
  const blank = (d) => (d ? `<path fill="${back}" d="${d}"/>` : '');

  const all = squaresIn({ x: 0, y: 0, width, height });
  const isFloor = (x, y) => Boolean(at(state, [x, y]));
  const isOpen = (x, y) => isOpenGround(state, [x, y]);
  const isInside = (x, y) => isFloor(x, y) && !isOpen(x, y);

  // ---------- Corners. They are square, unless only rough floor meets there ----------
  const ends = ({ x, y, side }) => [[x, y], side === 'west' ? [x, y + 1] : [x + 1, y]];
  // Walls between two rooms, or across open ground. The rest are part of the line round the rooms.
  const isInner = (x, y, side) => {
    const [a, b] = side === 'west' ? [x - 1, y] : [x, y - 1];
    return isFloor(x, y) && isFloor(a, b) && isOpen(x, y) === isOpen(a, b);
  };
  const onLine = new Set([...walls, ...doors, ...windows].filter(({ x, y, side }) => isInner(x, y, side)).flatMap(ends).map(String));
  const inner = walls.filter(({ x, y, side }) => isInner(x, y, side));
  // These stay straight, whatever they are in.
  const fixed = new Set([...doors, ...windows, ...inner.filter((edge) => state.styles[keyOf(edge)] === 'smooth')].flatMap(ends).map(String));
  const isRough = (x, y) => {
    const near = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].filter(([a, b]) => isInside(a, b));
    return near.length > 0 && near.every(([a, b]) => state.rough[b][a]) && !fixed.has(`${x},${y}`);
  };
  const corner = (x, y) => (isRough(x, y) ? pushed(x, y, { wobble: 0.2, width, height }) : [x, y]).map((n) => round(n * S));
  const isSoft = (x, y) => isRough(x, y) && !onLine.has(`${x},${y}`);
  // Corners in the middle of a floor, where only rough walls meet, are pushed out of place too.
  const straight = new Set(inner.filter((edge) => styleOf(state, keyOf(edge)) === 'smooth').flatMap(ends).map(String));
  const isLoose = (x, y) => !fixed.has(`${x},${y}`) && !straight.has(`${x},${y}`)
    && [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].every(([a, b]) => isFloor(a, b) && isOpen(a, b) === isOpen(x, y));
  const wallCorner = (x, y) => (onLine.has(`${x},${y}`) && isLoose(x, y) ? pushed(x, y, { wobble: 0.2, width, height }).map((n) => round(n * S)) : corner(x, y));
  /** A loop as path data that curves round its soft corners. */
  const wallLoop = (loop, corner, isSoft) => {
    const [before, after] = [(i) => (i + loop.length - 1) % loop.length, (i) => (i + 1) % loop.length];
    const turns = loop.map(([x, y], i) => {
      const [[ax, ay], [bx, by]] = [loop[before(i)], loop[after(i)]];
      return (x - ax) * (by - y) - (y - ay) * (bx - x);
    });
    const placed = loop.map(([x, y]) => corner(x, y));
    // Rough walls cut across small steps, which would make a round cave look like a cog.
    const isStep = (i) => turns[i] !== 0 && [before(i), after(i)].some((j) => turns[j] === -turns[i]) && isSoft(...loop[i]);
    const points = placed.map((point, i) => (isStep(i) ? point.map((n, axis) => round(n / 2 + (placed[before(i)][axis] + placed[after(i)][axis]) / 4)) : point));
    const half = ([ax, ay], [bx, by]) => `${round((ax + bx) / 2)} ${round((ay + by) / 2)}`;
    return `M${half(points.at(-1), points[0])}${points.map((point, i) => {
      const end = half(point, points[(i + 1) % points.length]);
      return isSoft(...loop[i]) ? `Q${point.join(' ')} ${end}` : `L${point.join(' ')}L${end}`;
    }).join('')}z`;
  };

  // ---------- The floor, in overlapping pieces that all go round the same way ----------
  const circles = state.rounds.filter(({ shape: name }) => name === 'round');
  const curved = new Set(state.rounds.flatMap(squaresOfRound).map(String));
  const isCurved = (x, y) => curved.has(`${x},${y}`);
  const plain = outlines(width, height, (x, y) => isInside(x, y) && !isCurved(x, y)).map((loop) => wallLoop(loop, corner, isSoft)).join('');
  const halls = state.rounds.map((r) => {
    const [x, y, w, h] = [r.x * S, r.y * S, r.width * S, r.height * S];
    const c = r.shape === 'round' ? roundness(r) * S : S;
    return `M${x + c} ${y}h${w - 2 * c}a${c} ${c} 0 0 1 ${c} ${c}v${h - 2 * c}a${c} ${c} 0 0 1 ${-c} ${c}h${2 * c - w}a${c} ${c} 0 0 1 ${-c} ${-c}v${2 * c - h}a${c} ${c} 0 0 1 ${c} ${-c}z`;
  }).join('');
  // Floor beside a round piece carries on into it as far as its curve, where the side furthest from the middle meets it.
  const neck = (circle, [x, y], [a, b]) => {
    const r = roundness(circle);
    const [along, across] = b === y ? ['x', 'y'] : ['y', 'x'];
    const [size, breadth] = b === y ? [circle.width, circle.height] : [circle.height, circle.width];
    const [from, to, beside] = b === y ? [x, a, y] : [y, b, x];
    const off = Math.max(0, Math.abs(beside + 0.5 - circle[across] - breadth / 2) + 0.5 - (breadth / 2 - r));
    const curve = size / 2 - r + Math.sqrt(Math.max(0, r ** 2 - off ** 2)); // from the middle of the room
    const middle = circle[along] + size / 2;
    const [start, end] = to > from ? [Math.min(from + 0.5, middle + curve), to + 0.5] : [to + 0.5, Math.max(from + 0.5, middle - curve)];
    return b === y ? box(start * S, y * S, (end - start) * S, S) : box(x * S, start * S, S, (end - start) * S);
  };
  const shut = new Set(walls.map(keyOf));
  const necks = circles.flatMap((circle) => {
    const squares = squaresOfRound(circle);
    const own = new Set(squares.map(String));
    return squares.flatMap(([x, y]) => around([x, y])
      .filter(([a, b]) => isInside(a, b) && !own.has(`${a},${b}`)
        && !shut.has(keyOf({ x: Math.max(x, a), y: Math.max(y, b), side: a === x ? 'north' : 'west' })))
      .map((to) => neck(circle, [x, y], to)));
  }).join('');
  const pieces = [plain, necks, halls];
  const whole = pieces.join('');
  const parts = [];

  // ---------- Rock ----------
  // A longer shadow fades in more steps, and is just as dark at the wall.
  const shades = Math.max(6, Math.round(shadow * 7));
  const opacity = (1 - 0.53 ** (1 / shades)).toFixed(3);
  const dark = shadow >= REACH.most ? `<rect width="${width * S}" height="${height * S}" fill="#666"/>` // one dark grey all over, in dark mode too
    : Array.from({ length: shadow > 0 ? shades : 0 }, (_, i) => line(whole, round(2 * S * shadow * (1 - i / shades)), `stroke-opacity="${opacity}" `)).join('');
  // The pattern is cut off at an even distance from the walls, fading over the last part of it.
  const isFull = background >= REACH.most;
  let pattern = background > 0 ? PATTERNS[kind](state, isInside, isFull ? Infinity : background).map(([size, d]) => line(d, size)).join('') : '';
  if (pattern && !isFull) {
    const steps = Math.max(4, Math.round(background * 5));
    const fade = Array.from({ length: steps }, (_, i) => `<path fill="none" stroke="#fff" stroke-opacity="${round((i + 1) / steps)}" stroke-width="${round(2 * S * background * (1 - (0.3 * i) / (steps - 1)))}" stroke-linejoin="round" d="${whole}"/>`).join('');
    pattern = `<mask id="${idName}-rock" maskUnits="userSpaceOnUse" x="0" y="0" width="${width * S}" height="${height * S}">${fade}</mask><g mask="url(#${idName}-rock)">${pattern}</g>`;
  }
  parts.push(`<svg width="${width * S}" height="${height * S}">${dark}${pattern}</svg>`);

  // ---------- What the ground is made of, for open ground and then for the floors of rooms ----------
  const dress = (name, squares, groundAt, isUnder) => {
    const cover = [];
    const region = (ground, isStraight = false) => {
      const has = (x, y) => groundAt(x, y) === ground;
      // It meets the walls where they are, and wanders everywhere else.
      const isFree = (x, y) => !onLine.has(`${x},${y}`);
      const place = (x, y) => (isFree(x, y) ? pushed(x, y, { wobble: isStraight ? 0 : 0.14, width, height }).map((n) => round(n * S)) : wallCorner(x, y));
      return outlines(width, height, (x, y) => has(x, y) || isUnder(x, y, has)).map((loop) => wallLoop(loop, place, isStraight ? () => false : isFree)).join('');
    };
    let grid = '';
    for (const [x, y] of squares) {
      if (groundAt(x, y) === 'water') continue;
      const joins = (a, b, side) => isInner(a, b, side) && groundAt(a, b) !== 'water' && !isBarrier(state, `${a},${b},${side}`);
      if (joins(x + 1, y, 'west')) grid += `M${(x + 1) * S} ${y * S}v${S}`;
      if (joins(x, y + 1, 'north')) grid += `M${x * S} ${(y + 1) * S}h${S}`;
    }
    // In a round room, the lines go on past the last whole square, up to the curve.
    if (name === 'rooms') for (const room of circles) {
      const outside = ([x, y]) => !isInside(x, y);
      for (const [x, y] of squaresIn(room)) {
        if (x > room.x && (outside([x, y]) || outside([x - 1, y]))) grid += `M${x * S} ${y * S}v${S}`;
        if (y > room.y && (outside([x, y]) || outside([x, y - 1]))) grid += `M${x * S} ${y * S}h${S}`;
      }
    }
    cover.push(`<path fill="none" stroke="${fore}" stroke-width="1" stroke-dasharray="1 3" d="${grid}"/>`);
    const on = (ground) => squares.filter(([x, y]) => groundAt(x, y) === ground);
    cover.push(line(on('grass').filter(([x, y]) => scatter(x, y, 62) < 0.65).map(([x, y]) => {
      const [cx, cy] = [round(x * S + 6 + scatter(x, y, 60) * 8), round(y * S + 11 + scatter(x, y, 61) * 4)];
      return `M${cx} ${cy}l-3 -4M${cx} ${cy}v-6M${cx} ${cy}l3 -4`;
    }).join(''), 0.8));
    cover.push(line(region('dirt'), 1, 'stroke-dasharray="5 2.5" '));
    cover.push(line(on('dirt').flatMap(([x, y]) => [0, 1, 2].map((n) => `M${round((x + 0.2 + scatter(x, y, 70 + n) * 0.6) * S)} ${round((y + 0.2 + scatter(x, y, 80 + n) * 0.6) * S)}h1.5`)).join(''), 1.6));
    const turf = region('grass');
    if (turf) {
      // Short dashes on a wide line stand across it, like blades. Each pattern of them is a different length and spacing,
      // so that the edge is ragged. They take the place of the edge of any dirt, and stop short of the edge of the map.
      const blades = [[2.6, '0.7 2.9 0.7 4.3 0.7 2.3'], [4.6, '0.7 5.3 0.7 7.9'], [7, '0.7 8.9 0.7 13.7 0.7 6.1']];
      const along = (color, size, dashes = 'none') => `<path fill="none" stroke="${color}" stroke-width="${size}" stroke-dasharray="${dashes}" d="${turf}"/>`;
      cover.push(`<clipPath id="${idName}-grass-${name}"><path d="${box(4, 4, width * S - 8, height * S - 8)}"/></clipPath><g clip-path="url(#${idName}-grass-${name})">${along(back, 2.4)}${blades.map(([size, dashes]) => along(fore, size, dashes)).join('')}</g>`);
    }
    // Those on or beside some ground, as paint can go a little past its squares
    const near = (ground) => all.filter(([x, y]) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => groundAt(x + dx, y + dy) === ground)));
    const deck = region('wood', true);
    if (deck) {
      // Three boards to a square, each with an end every few squares
      const boards = near('wood').flatMap(([x, y]) => [0, 1, 2].map((n) => {
        const top = round((y + n / 3) * S);
        const end = (x + Math.floor(scatter(n, y, 90) * 4)) % 4 === 0 ? `M${round((x + 0.5) * S)} ${top}v${round(S / 3)}` : '';
        return `M${x * S} ${top}h${S}${end}`;
      })).join('');
      cover.push(`<clipPath id="${idName}-wood-${name}"><path d="${deck}"/></clipPath><g clip-path="url(#${idName}-wood-${name})">${line(boards, 0.5)}</g>`, line(deck, 0.9));
    }
    const roof = region('roof', true);
    if (roof) {
      // Rounded tiles, two across and four down to a square, with every other row moved along by half a tile
      const tile = `a${S / 4} ${S / 4} 0 0 0 ${S / 2} 0`;
      const tiles = near('roof').map(([x, y]) => [0, 1, 2, 3].map((n) => `M${(x + (n % 2) / 4) * S} ${(y + n / 4) * S}${tile}${tile}`).join('')).join('');
      // It covers the grid, and the edges of any grass or dirt beside it.
      cover.push(`<clipPath id="${idName}-roof-${name}"><path d="${roof}"/></clipPath><g clip-path="url(#${idName}-roof-${name})">${blank(roof)}${line(tiles, 0.5)}</g>`, line(roof, 1.4));
    }
    const shore = region('water');
    if (shore) {
      const wet = (x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => groundAt(Math.floor(x / S) + dx, Math.floor(y / S) + dy) === 'water'));
      let waves = '';
      for (let y = 0; y < height * S; y += 5.5) {
        let drawing = false;
        for (let x = 0; x <= width * S; x += 2.5) {
          const wanted = wet(x, y);
          if (wanted) waves += `${drawing ? 'L' : 'M'}${round(x)} ${round(y + 1.5 * Math.sin(x / 5 + y / 9) + 2.6 * Math.sin(x / 27 - y / 21))}`;
          drawing = wanted;
        }
      }
      cover.push(shape(shore, 1.3), `<clipPath id="${idName}-water-${name}"><path d="${shore}"/></clipPath><g clip-path="url(#${idName}-water-${name})">${line(waves, 0.7)}</g>`);
    }
    return cover.join('');
  };

  const open = all.filter(([x, y]) => isOpen(x, y));
  if (open.length) {
    // It goes on under the edge of a room, where the wall may curve away from it.
    const beyond = new Map(open.flatMap(([x, y]) => [...around([x, y]), [x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1]]
      .filter(([a, b]) => isInside(a, b)).map((square) => [String(square), state.ground[y][x]])));
    const spread = all.filter(([x, y]) => isOpen(x, y) || beyond.has(`${x},${y}`));
    parts.push(blank(spread.map(([x, y]) => box(x * S, y * S, S, S)).join('')));
    parts.push(dress('open', open, (x, y) => (isOpen(x, y) ? state.ground[y][x] : beyond.get(`${x},${y}`) ?? null), () => false));
  }
  if (isFramed) parts.push(line(box(0, 0, width * S, height * S), 1.4));

  // Every piece is outlined and then blanked, which leaves only the line round them all.
  parts.push(...pieces.map((d) => line(d, WALL * 2)), ...pieces.map(blank));
  // A gap between a room and open ground is rubbed out of that line, further in where the wall is curved.
  for (const { x, y, side } of [...state.opens].map(readLine)) {
    const [a, b] = side === 'west' ? [x - 1, y] : [x, y - 1];
    if (isInner(x, y, side)) continue;
    const [from, to] = ends({ x, y, side }).map((end) => corner(...end).join(' '));
    parts.push(`<path fill="none" stroke="${back}" stroke-width="${isCurved(x, y) || isCurved(a, b) ? S : WALL * 2 + 1}" d="M${from}L${to}"/>`);
  }
  // Paint goes on under a wall that is all its own, which may bulge outwards.
  const bulge = (x, y, has) => {
    if (isInside(x, y)) return false;
    const near = around([x, y]).filter(([a, b]) => isInside(a, b));
    return near.length > 0 && near.every(([a, b]) => has(a, b));
  };
  const floor = dress('rooms', all.filter(([x, y]) => isInside(x, y)), (x, y) => (isInside(x, y) ? state.ground[y][x] : null), bulge);
  parts.push(`<clipPath id="${idName}-floor"><path d="${whole || 'M0 0'}"/></clipPath><g clip-path="url(#${idName}-floor)">${floor}</g>`);

  // ---------- Walls between floors, doors and windows ----------
  // A wall between a round piece and what is beside it runs on into the line round them, which is just outside the floor.
  // It is moved over by as much, to be in line with that. One with a door or window in it stays in line with those.
  const [innerKeys, fitted] = [new Set(inner.map(keyOf)), new Set([...doors, ...windows].map(keyOf))];
  const roundSquares = circles.map((circle) => new Set(squaresOfRound(circle).map(String)));
  const besideFitting = ({ x, y, side }) => [-1, 1].some((step) => {
    const next = (n) => keyOf(side === 'west' ? { x, y: y + n * step, side } : { x: x + n * step, y, side });
    let n = 1;
    while (innerKeys.has(next(n))) n++;
    return fitted.has(next(n));
  });
  const shiftOf = (edge) => {
    const { x, y, side } = edge;
    const [a, b] = side === 'west' ? [`${x - 1},${y}`, `${x},${y}`] : [`${x},${y - 1}`, `${x},${y}`];
    const own = roundSquares.find((squares) => squares.has(a) !== squares.has(b));
    if (!own || roundSquares.some((squares) => squares !== own && (squares.has(a) || squares.has(b))) || !innerKeys.has(keyOf(edge)) || besideFitting(edge)) return [0, 0];
    const by = own.has(a) ? -WALL / 2 : WALL / 2;
    return side === 'west' ? [by, 0] : [0, by];
  };
  parts.push(line(inner.map((edge) => {
    const [from, to] = ends(edge).map(([x, y]) => wallCorner(x, y));
    if (styleOf(state, keyOf(edge)) === 'smooth') {
      const shift = shiftOf(edge);
      return `M${[from, to].map((point) => point.map((n, axis) => round(n + shift[axis])).join(' ')).join('L')}`;
    }
    // A rough wall wavers on its way from one corner to the next.
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const [p, q] = [1 / 3, 2 / 3].map((part, i) => {
      const off = (scatter(edge.x, edge.y, (edge.side === 'west' ? 100 : 110) + i) - 0.5) * 0.2;
      return [round(from[0] + dx * part - dy * off), round(from[1] + dy * part + dx * off)];
    });
    return `M${from.join(' ')}Q${p.join(' ')} ${round((p[0] + q[0]) / 2)} ${round((p[1] + q[1]) / 2)}Q${q.join(' ')} ${to.join(' ')}`;
  }).join(''), WALL));
  // A wall that ends at the last whole square of a round piece carries on too, and stops at the curve.
  let [reach, joined] = ['', '']; // what is joined is already in the line round the floor beside it
  for (const edge of [...inner, ...[...doors, ...windows].filter(({ x, y, side }) => isInner(x, y, side))]) for (const r of circles) for (const step of [-1, 1]) {
    const { x, y, side } = edge;
    const [shiftX, shiftY] = shiftOf(edge);
    const [dx, dy] = side === 'west' ? [0, step] : [step, 0];
    const within = (a, b) => (side === 'west' ? a > r.x && a < r.x + r.width && b >= r.y && b < r.y + r.height : b > r.y && b < r.y + r.height && a >= r.x && a < r.x + r.width);
    if (!within(x, y)) continue;
    let [endX, endY] = [x + dx, y + dy];
    while (within(endX, endY) && !isInner(endX, endY, side)) [endX, endY] = [endX + dx, endY + dy];
    // If there is open floor before the curve, it would be left hanging. The side of what is beside the room carries on to meet it instead.
    if (within(endX, endY) && !isBarrier(state, keyOf({ x: endX, y: endY, side }))) {
      const own = roundSquares[circles.indexOf(r)];
      const sides = side === 'west' ? [[x - 1, y], [x, y]] : [[x, y - 1], [x, y]];
      const outer = sides.filter((square) => !own.has(String(square)));
      if (outer.length === 1) {
        const [[a, b]] = outer;
        const by = (step * WALL) / 2;
        if (!isInside(a + dx, b + dy) && (shiftX || shiftY)) {
          const [cornerX, cornerY] = [(x + (dx > 0 ? 1 : 0)) * S, (y + (dy > 0 ? 1 : 0)) * S];
          joined += side === 'west' ? `M${round(cornerX + shiftX)} ${cornerY}V${round(cornerY + by)}H${cornerX}` : `M${cornerX} ${round(cornerY + shiftY)}H${round(cornerX + by)}V${cornerY}`;
        }
        if (!isInside(a + dx, b + dy)) joined += side === 'west' ? `M${a * S} ${round((b + (step > 0 ? 1 : 0)) * S + by)}h${S}` : `M${round((a + (step > 0 ? 1 : 0)) * S + by)} ${b * S}v${S}`;
        continue;
      }
    }
    for (let [a, b] = [x + dx, y + dy]; a !== endX || b !== endY; a += dx, b += dy) {
      const d = `M${round(a * S + shiftX)} ${round(b * S + shiftY)}${side === 'west' ? 'v' : 'h'}${S}`;
      if ((shiftX || shiftY) && isInside(a, b) !== (side === 'west' ? isInside(a - 1, b) : isInside(a, b - 1))) joined += d;
      else reach += d;
    }
  }
  // Two that have been moved over still meet at their corner.
  const moved = new Map();
  for (const edge of inner) {
    const shift = shiftOf(edge);
    if (shift[0] || shift[1]) for (const end of ends(edge)) (moved.get(String(end)) ?? moved.set(String(end), [0, 0]).get(String(end)))[shift[0] ? 0 : 1] = shift[0] || shift[1];
  }
  for (const [end, [dx, dy]] of moved) if (dx && dy) {
    const [x, y] = end.split(',').map((n) => n * S);
    joined += `M${round(x + dx)} ${y}V${round(y + dy)}H${x}`;
  }
  parts.push(line(joined, WALL));
  if (reach) parts.push(`<clipPath id="${idName}-rounds"><path d="${halls}"/></clipPath><g clip-path="url(#${idName}-rounds)">${line(reach, WALL)}</g>`);
  const along = ({ x, y, side }, from, to) => (side === 'west' ? `M${x * S} ${y * S + from}V${y * S + to}` : `M${x * S + from} ${y * S}H${x * S + to}`);
  parts.push(...fittings.map((fitting) => fittingAt(fitting, { line, shape, along, letter, solid: (d) => `<path fill="${fore}" d="${d}"/>`, blank })));

  parts.push(...[...state.things].filter((thing) => !forPlayers || !isSecret(thing)).sort((a, b) => levelOf(a) - levelOf(b)).map((thing) => drawThing({ ...thing, number: numbers.get(thing.id) }, { fore, back })));
  for (const way of [state.entrance, ...state.exits].filter(Boolean)) {
    const { x, y, side } = way;
    const isExit = way !== state.entrance;
    const [dx, dy, turn] = { west: [-1, 0, 0], east: [1, 0, 180], north: [0, -1, 90], south: [0, 1, 270] }[side];
    const mouth = entranceLine(way);
    const key = keyOf(mouth);
    // A way in or out is a gap in the wall, unless there is a door or it is by stairs.
    const isStairs = state.things.some((thing) => thing.kind === 'stairs' && x >= thing.x && y >= thing.y && x < thing.x + thing.width && y < thing.y + thing.height);
    if (!isStairs && !state.doors.has(key) && !state.windows.has(key) && !isOpen(x, y)) {
      const [from, to] = ends(mouth).map((end) => corner(...end));
      const near = (a, b) => a.map((n, i) => round(n + (b[i] - n) * 0.15)).join(' ');
      parts.push(`<path fill="none" stroke="${back}" stroke-width="${isRough(...ends(mouth)[0]) ? WALL * 2 + 2 : WALL * 2 + 0.6}" d="M${near(from, to)}L${near(to, from)}"/>`);
    }
    parts.push(`<path data-${isExit ? 'exit' : 'entrance'}="" fill="${fore}" stroke="${back}" stroke-width="4" paint-order="stroke" stroke-linejoin="round" transform="translate(${(x + 0.5 + dx) * S} ${(y + 0.5 + dy) * S}) rotate(${isExit ? turn + 180 : turn})" d="M-7 -1h7v-4l7 5l-7 5v-4h-7z"/>`);
  }
  const [w, h] = [(width + 2) * S, (height + 2) * S];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Map, ${width} by ${height} squares, ${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}">`
    + `<rect width="${w}" height="${h}" fill="${back}"/><g transform="translate(${S} ${S})">${parts.join('')}</g></svg>`;
}

/** A door or window of any length, in the line of its wall. */
function fittingAt({ kind, x, y, side, length }, { line, shape, along, letter, solid, blank }) {
  const long = length * S;
  const edge = { x, y, side };
  // Something `thick` across the wall, from one place along it to another
  const across = (from, to, thick) => (side === 'west' ? box(x * S - thick / 2, y * S + from, thick, to - from) : box(x * S + from, y * S - thick / 2, to - from, thick));
  const jambs = line(along(edge, 0, 3) + along(edge, long - 3, long), WALL);
  // Those more than a square wide open in the middle.
  const leaves = length > 1 ? [[3, long / 2], [long / 2, long - 3]] : [[3, long - 3]];
  const evenly = (from, to, gap) => {
    const count = Math.max(2, Math.round((to - from) / gap));
    return Array.from({ length: count - 1 }, (_, i) => from + ((i + 1) * (to - from)) / count);
  };
  if (kind === 'window') {
    // Thinner and longer than a door, with glass down the middle and a bar at each square
    const bars = Array.from({ length: length - 1 }, (_, i) => across((i + 1) * S, (i + 1) * S, 4.4)).join('');
    return line(along(edge, 0, 2) + along(edge, long - 2, long), WALL) + shape(across(1.5, long - 1.5, 4.4), 0.9) + line(along(edge, 1.5, long - 1.5) + bars, 0.8);
  }
  if (kind === 'secret') {
    // Only a wall, with the usual S on it
    const [x1, y1] = side === 'west' ? [x * S, y * S + long / 2] : [x * S + long / 2, y * S];
    return line(along(edge, 0, long), WALL) + letter('S', x1, y1 + 5, 15);
  }
  if (kind === 'gate') {
    // Posts at the ends, and rails with bars across them
    const rails = leaves.map(([from, to]) => along(edge, from, to) + evenly(from, to, 3.2).map((n) => across(n, n, 5.6)).join('')).join('');
    const middle = length > 1 ? across(long / 2, long / 2, 9) : '';
    return blank(across(0, long, 7)) + jambs + line(rails, 0.9) + line(middle, 1.4) + solid(across(0.5, 4, 7) + across(long - 4, long - 0.5, 7));
  }
  if (kind === 'portcullis') {
    // The ends of its bars, in the slot that it drops through
    return jambs + shape(across(3, long - 3, 6.4), 0.9) + solid(evenly(3, long - 3, 4.2).map((n) => across(n - 1.2, n + 1.2, 2.4)).join(''));
  }
  return jambs + shape(leaves.map(([from, to]) => across(from, to, 5.2)).join(''), 1.2);
}
