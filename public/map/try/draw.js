// Draws the try-out's map. Unlike maps/map-svg.js, one map can have smooth and rough walls, and any mix of floors.
import { hatching, outlines, pushed, roundness, scatter, smooth } from '../maps/map-lines.js';
import { at, isBarrier, isOpenGround, keyOf, layout, readLine, squaresIn, squaresOfRound } from './floor.js';

const S = 20; // units to a square
const WALL = 2.2;
const REACH = { hatching: 0.8, shadow: 0.9 };
const round = (n) => Math.round(n * 10) / 10;
const box = (x, y, w, h) => `M${round(x)} ${round(y)}h${round(w)}v${round(h)}h${round(-w)}z`;
const around = ([x, y]) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];

/** The map as SVG text, in two colours. Objects and labels go on top of it. */
export function toSvg(state, { fore, back }) {
  const { width, height } = state;
  const { rooms, walls, doors, windows } = layout(state);
  const line = (d, size = 0.9, extra = '') => (d ? `<path fill="none" stroke="${fore}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round" ${extra}d="${d}"/>` : '');
  const shape = (d, size) => (d ? `<path fill="${back}" stroke="${fore}" stroke-width="${size}" stroke-linejoin="round" d="${d}"/>` : '');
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
  const fixed = new Set([...doors, ...windows].flatMap(ends).map(String)); // so that they stay straight
  const isRough = (x, y) => {
    const near = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].filter(([a, b]) => isInside(a, b));
    return near.length > 0 && near.every(([a, b]) => state.rough[b][a]) && !fixed.has(`${x},${y}`);
  };
  const corner = (x, y) => (isRough(x, y) ? pushed(x, y, { wobble: 0.2, width, height }) : [x, y]).map((n) => round(n * S));
  const isSoft = (x, y) => isRough(x, y) && !onLine.has(`${x},${y}`);
  const wallLoop = (loop) => {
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
  const plain = outlines(width, height, (x, y) => isInside(x, y) && !isCurved(x, y)).map(wallLoop).join('');
  const halls = state.rounds.map((r) => {
    const [x, y, w, h] = [r.x * S, r.y * S, r.width * S, r.height * S];
    const c = r.shape === 'round' ? roundness(r) * S : S;
    return `M${x + c} ${y}h${w - 2 * c}a${c} ${c} 0 0 1 ${c} ${c}v${h - 2 * c}a${c} ${c} 0 0 1 ${-c} ${c}h${2 * c - w}a${c} ${c} 0 0 1 ${-c} ${-c}v${2 * c - h}a${c} ${c} 0 0 1 ${c} ${-c}z`;
  }).join('');
  // Floor beside a round piece carries on a little way into it, to meet its curve.
  const shut = new Set(walls.map(keyOf));
  const necks = circles.map((circle) => squaresOfRound(circle)).flatMap((squares) => {
    const own = new Set(squares.map(String));
    return squares.flatMap(([x, y]) => around([x, y])
      .filter(([a, b]) => isInside(a, b) && !own.has(`${a},${b}`)
        && !shut.has(keyOf({ x: Math.max(x, a), y: Math.max(y, b), side: a === x ? 'north' : 'west' })))
      .map(([a, b]) => box(((x + a) / 2) * S, ((y + b) / 2) * S, S, S)));
  }).join('');
  const pieces = [plain, necks, halls];
  const whole = pieces.join('');
  const parts = [];

  // ---------- Rock ----------
  const shades = Array.from({ length: 6 }, (_, i) => line(whole, round(2 * S * REACH.shadow * (1 - i / 6)), 'stroke-opacity="0.1" '));
  const strokes = hatching(width, height, isInside, REACH.hatching).map(([ax, ay, bx, by]) => `M${round(ax * S)} ${round(ay * S)}L${round(bx * S)} ${round(by * S)}`).join('');
  const fade = [0.25, 0.5, 0.75, 1].map((light, i) => `<path fill="none" stroke="#fff" stroke-opacity="${light}" stroke-width="${round(2 * S * REACH.hatching * (1 - 0.1 * i))}" stroke-linejoin="round" d="${whole}"/>`).join('');
  parts.push(`<svg width="${width * S}" height="${height * S}">${shades.join('')}<mask id="try-rock" maskUnits="userSpaceOnUse" x="0" y="0" width="${width * S}" height="${height * S}">${fade}</mask><g mask="url(#try-rock)">${line(strokes, 0.6)}</g></svg>`);

  // ---------- What the ground is made of, for open ground and then for the floors of rooms ----------
  const dress = (name, squares, groundAt, isUnder) => {
    const cover = [];
    const region = (ground) => {
      const has = (x, y) => groundAt(x, y) === ground;
      const still = (x, y) => onLine.has(`${x},${y}`);
      return outlines(width, height, (x, y) => has(x, y) || isUnder(x, y, has)).map((loop) => smooth(loop, S, { wobble: 0.14, width, height, still, sharp: still })).join('');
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
    cover.push(line(on('outdoor').filter(([x, y]) => scatter(x, y, 62) < 0.65).map(([x, y]) => {
      const [cx, cy] = [round(x * S + 6 + scatter(x, y, 60) * 8), round(y * S + 11 + scatter(x, y, 61) * 4)];
      return `M${cx} ${cy}l-3 -4M${cx} ${cy}v-6M${cx} ${cy}l3 -4`;
    }).join(''), 0.8));
    cover.push(line(region('path'), 1, 'stroke-dasharray="5 2.5" '));
    cover.push(line(on('path').flatMap(([x, y]) => [0, 1, 2].map((n) => `M${round((x + 0.2 + scatter(x, y, 70 + n) * 0.6) * S)} ${round((y + 0.2 + scatter(x, y, 80 + n) * 0.6) * S)}h1.5`)).join(''), 1.6));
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
      cover.push(shape(shore, 1.3), `<clipPath id="try-water-${name}"><path d="${shore}"/></clipPath><g clip-path="url(#try-water-${name})">${line(waves, 0.7)}</g>`);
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
  parts.push(line(box(0, 0, width * S, height * S), 1.4));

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
  parts.push(`<clipPath id="try-floor"><path d="${whole || 'M0 0'}"/></clipPath><g clip-path="url(#try-floor)">${floor}</g>`);

  // ---------- Walls between floors, doors and windows ----------
  const inner = walls.filter(({ x, y, side }) => isInner(x, y, side));
  parts.push(line(inner.map((wall) => ends(wall).map(([x, y]) => corner(x, y).join(' ')).join('L')).map((d) => `M${d}`).join(''), WALL));
  // The same goes for a wall that ends at the last whole square of a round piece.
  let reach = '';
  for (const { x, y, side } of [...inner, ...[...doors, ...windows].filter((edge) => isInner(edge.x, edge.y, edge.side))]) for (const r of circles) for (const step of [-1, 1]) {
    const [dx, dy] = side === 'west' ? [0, step] : [step, 0];
    const within = (a, b) => (side === 'west' ? a > r.x && a < r.x + r.width && b >= r.y && b < r.y + r.height : b > r.y && b < r.y + r.height && a >= r.x && a < r.x + r.width);
    for (let [a, b] = [x + dx, y + dy]; within(x, y) && within(a, b) && !isInner(a, b, side); a += dx, b += dy) reach += `M${a * S} ${b * S}${side === 'west' ? 'v' : 'h'}${S}`;
  }
  parts.push(`<g clip-path="url(#try-floor)">${line(reach, WALL)}</g>`);
  const across = ({ x, y, side }, inset, thick) => (side === 'west' ? box(x * S - thick / 2, y * S + inset, thick, S - 2 * inset) : box(x * S + inset, y * S - thick / 2, S - 2 * inset, thick));
  const along = ({ x, y, side }, from, to) => (side === 'west' ? `M${x * S} ${y * S + from}V${y * S + to}` : `M${x * S + from} ${y * S}H${x * S + to}`);
  parts.push(line([...doors, ...windows].map((edge) => along(edge, 0, 3) + along(edge, S - 3, S)).join(''), WALL));
  parts.push(shape(doors.map((edge) => across(edge, 3, 5.2)).join(''), 1.2));
  // A window is thinner and longer than a door, with a pane of glass down the middle.
  parts.push(shape(windows.map((edge) => across(edge, 1.5, 4.4)).join(''), 0.9), line(windows.map((edge) => along(edge, 1.5, S - 1.5)).join(''), 0.8));

  parts.push(...rooms.map(({ number, label }) => `<text x="${(label.x + 0.5) * S}" y="${(label.y + 0.5) * S + 6}" fill="${fore}" stroke="${back}" stroke-width="4" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="17" font-weight="700">${number}</text>`));
  if (state.entrance) {
    const { x, y, side } = state.entrance;
    const [dx, dy, turn] = { west: [-1, 0, 0], east: [1, 0, 180], north: [0, -1, 90], south: [0, 1, 270] }[side];
    const mouth = { west: { x, y, side: 'west' }, north: { x, y, side: 'north' }, east: { x: width, y, side: 'west' }, south: { x, y: height, side: 'north' } }[side];
    parts.push(`<path fill="none" stroke="${back}" stroke-width="${WALL + 1.5}" d="${along(mouth, 3, S - 3)}"/>`);
    parts.push(`<path fill="${fore}" transform="translate(${(x + 0.5 + dx) * S} ${(y + 0.5 + dy) * S}) rotate(${turn})" d="M-7 -1h7v-4l7 5l-7 5v-4h-7z"/>`);
  }
  const [w, h] = [(width + 2) * S, (height + 2) * S];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Map, ${width} by ${height} squares, ${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}">`
    + `<rect width="${w}" height="${h}" fill="${back}"/><g transform="translate(${S} ${S})">${parts.join('')}</g></svg>`;
}
