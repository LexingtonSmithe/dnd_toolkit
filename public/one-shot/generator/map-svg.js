// Draws a map as an SVG: thin lines on a plain ground, so that it is cheap to print.
import { hatching, inRound, outlines, pushed, roundness, scatter, smooth, straight } from './map-lines.js';
import { REACH } from './map.js';

const S = 20; // units to a square
const WALL = 2.2;
const FINE = 0.9;
const round = (n) => Math.round(n * 10) / 10;

/** Everything is one of two colours, given by whoever is drawing. */
const pen = ({ fore, back }) => ({
  line: (d, width = FINE, extra = '') => (d ? `<path fill="none" stroke="${fore}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}d="${d}"/>` : ''),
  shape: (d, width = FINE, extra = '') => (d ? `<path fill="${back}" stroke="${fore}" stroke-width="${width}" stroke-linejoin="round" fill-rule="evenodd" ${extra}d="${d}"/>` : ''),
  blank: (d) => (d ? `<path fill="${back}" d="${d}"/>` : ''),
  solid: (d) => (d ? `<path fill="${fore}" d="${d}"/>` : ''),
  rub: (d, width) => `<path fill="none" stroke="${back}" stroke-width="${width}" d="${d}"/>`,
});

const box = (x, y, w, h) => `M${round(x)} ${round(y)}h${round(w)}v${round(h)}h${round(-w)}z`;
const circle = (cx, cy, r) => `M${round(cx - r)} ${round(cy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** The two ends of the line between two squares, in units. */
const ends = ({ x, y, side }) => (side === 'west' ? [x * S, y * S, x * S, (y + 1) * S] : [x * S, y * S, (x + 1) * S, y * S]);

// ---------- Things on squares, each as path data round the middle of its square ----------

const centre = (x, y) => [(x + 0.5) * S, (y + 0.5) * S];

/** A tree from above: a leafy ring, a little different each time. */
function tree(x, y, most = 0.8) {
  const [cx, cy] = [centre(x, y)[0] + (scatter(x, y, 3) - 0.5) * 5, centre(x, y)[1] + (scatter(x, y, 4) - 0.5) * 5];
  const r = S * (0.48 + scatter(x, y, 5) * (most - 0.48));
  const lobes = 7 + Math.floor(scatter(x, y, 6) * 3);
  const point = (i) => {
    const angle = ((i + scatter(x, y, 7)) / lobes) * Math.PI * 2;
    return `${round(cx + Math.cos(angle) * r * 0.86)} ${round(cy + Math.sin(angle) * r * 0.86)}`;
  };
  const lobe = round(r * Math.sin(Math.PI / lobes) * 0.95);
  const ring = `M${point(0)}${Array.from({ length: lobes }, (_, i) => `A${lobe} ${lobe} 0 0 1 ${point(i + 1)}`).join('')}z`;
  return { ring, trunk: `M${round(cx - 1.5)} ${round(cy)}h3M${round(cx)} ${round(cy - 1.5)}v3` };
}

/** A plain hexagon, so that it isn't mistaken for a round pillar. */
const boulder = (x, y) => `M${x * S + 4} ${y * S + 10}l3 -5.2h6l3 5.2l-3 5.2h-6z`;

const tuft = (x, y) => {
  const [cx, cy] = [x * S + 6 + scatter(x, y, 60) * 8, y * S + 11 + scatter(x, y, 61) * 4];
  return `M${round(cx)} ${round(cy)}l-3 -4M${round(cx)} ${round(cy)}v-6M${round(cx)} ${round(cy)}l3 -4`;
};

/** A flight of stairs in a box that fills its squares. The treads get shorter on the way down. */
function stairs({ x, y, width, height, direction, leads }) {
  const upright = direction === 'north' || direction === 'south';
  const [left, top, w, h] = [x * S, y * S, width * S, height * S];
  const [length, across] = upright ? [h, w] : [w, h];
  const steps = Math.max(4, Math.round(length / 4));
  // Going down, the low end is the one people leave by. Going up, it is the one they start from.
  const lowLast = (direction === 'south' || direction === 'east') === (leads === 'down');
  let treads = '';
  for (let i = 1; i < steps; i++) {
    const down = lowLast ? i / steps : 1 - i / steps;
    const size = across * (1 - down * 0.75);
    const [along, inset] = [(i * length) / steps, (across - size) / 2];
    treads += upright ? `M${round(left + inset)} ${round(top + along)}h${round(size)}` : `M${round(left + along)} ${round(top + inset)}v${round(size)}`;
  }
  return { frame: box(left, top, w, h), treads };
}

/** A slope as wedges that run downhill and thin out on the way, long and short by turns. */
function slope({ x, y, width, height, direction }) {
  const upright = direction === 'north' || direction === 'south';
  const [length, across] = upright ? [height * S, width * S] : [width * S, height * S];
  const count = Math.round((across - 8) / 4);
  const point = (side, down) => {
    const along = direction === 'south' || direction === 'east' ? down : length - down;
    return upright ? `${round(x * S + side)} ${round(y * S + along)}` : `${round(x * S + along)} ${round(y * S + side)}`;
  };
  return Array.from({ length: count + 1 }, (_, i) => {
    const side = 4 + (i * (across - 8)) / count;
    return `M${point(side - 1.1, 2)}L${point(side + 1.1, 2)}L${point(side, i % 2 ? length * 0.5 : length - 2)}z`;
  }).join('');
}

/** A door as a narrow box across its opening. */
function door(edge) {
  const [ax, ay] = ends(edge);
  return edge.side === 'west' ? box(ax - 2.6, ay + 3, 5.2, S - 6) : box(ax + 3, ay - 2.6, S - 6, 5.2);
}
/** The bits of wall on either side of it. */
function jambs(edge) {
  const [ax, ay] = ends(edge);
  return edge.side === 'west' ? `M${ax} ${ay}v3M${ax} ${ay + S - 3}v3` : `M${ax} ${ay}h3M${ax + S - 3} ${ay}h3`;
}

function bridge({ x, y, width, height, direction }) {
  const upright = direction === 'north-south';
  let planks = '';
  const [w, h] = [width * S, height * S];
  for (let at = 5; at < (upright ? h : w); at += 5) planks += upright ? `M${x * S} ${y * S + at}h${w}` : `M${x * S + at} ${y * S}v${h}`;
  const rails = upright ? `M${x * S} ${y * S - 3}v${h + 6}M${x * S + w} ${y * S - 3}v${h + 6}` : `M${x * S - 3} ${y * S}h${w + 6}M${x * S - 3} ${y * S + h}h${w + 6}`;
  return { deck: box(x * S, y * S, w, h), planks, rails };
}

/** A roof from above, with its ridge along the longer side. */
function roof({ x, y, width, height }) {
  const [l, t, r, b] = [x * S + 1, y * S + 1, (x + width) * S - 1, (y + height) * S - 1];
  const inset = Math.min(r - l, b - t) / 2;
  const [p, q] = width >= height ? [[l + inset, t + inset], [r - inset, t + inset]] : [[l + inset, t + inset], [l + inset, b - inset]];
  const near = width >= height ? [[l, b], [r, t]] : [[r, t], [l, b]];
  return {
    outline: box(l, t, r - l, b - t),
    ridge: `M${l} ${t}L${p.join(' ')}L${near[0].join(' ')}M${near[1].join(' ')}L${q.join(' ')}L${r} ${b}M${p.join(' ')}L${q.join(' ')}`,
  };
}

const WAVES = 5.5; // units between one wave and the next
/** Where a wave has got to at x. The drift is shared by the whole map, so waves never cross and run on from one pool to the next. */
const wave = (x, y) => y + 1.5 * Math.sin(x / 5 + y / 9) + 2.6 * Math.sin(x / 27 - y / 21);

/** Waves right across the map, leaving out the parts that are nowhere near water. Whoever draws them trims them to the shore. */
function waves(width, height, isWet) {
  const step = 2.5;
  const near = (x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => isWet(Math.floor(x / S) + dx, Math.floor(y / S) + dy)));
  let d = '';
  for (let y = -WAVES; y < height * S + WAVES; y += WAVES) {
    let drawing = false;
    for (let x = 0; x <= width * S; x += step) {
      const wanted = near(x, y);
      if (wanted) d += `${drawing ? 'L' : 'M'}${round(x)} ${round(wave(x, y))}`;
      drawing = wanted;
    }
  }
  return d;
}

// ---------- The whole map ----------

const COLOURS = { fore: '#000', back: '#fff' };
const wrap = (width, height, label, body, back) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}">`
  + `<rect width="${width}" height="${height}" fill="${back}"/>${body}</svg>`;

export function toSvg(map, colours = COLOURS) {
  const { fore, back } = colours;
  const { line, shape, blank, solid, rub } = pen(colours);
  const { rows, rooms, entrance } = map;
  const { width, height, environment, origin, hatching: hatchReach, shadow: shadowReach } = map.settings;
  const kind = `${environment}-${origin}`;
  const at = (x, y) => rows[y]?.[x];
  const squares = rows.flatMap((row, y) => [...row].map((tile, x) => [x, y, tile]));
  const marks = (wanted, draw) => squares.filter(([, , tile]) => tile === wanted).map(([x, y]) => draw(x, y)).join('');
  const region = (tiles, wobble) => outlines(width, height, (x, y) => at(x, y) !== undefined && tiles.includes(at(x, y)))
    .map((loop) => (wobble ? smooth(loop, S, { wobble, width, height }) : straight(loop, S))).join('');
  const parts = [];

  const border = line(box(0, 0, width * S, height * S), 1.4);
  let hatched = '';
  const isWet = (x, y) => ['~', '='].includes(at(x, y)); // it carries on under a bridge
  // The rock outside the walls: a shadow that fades out, with the hatching over it. The inner svg trims both at the border.
  const rock = (walls) => {
    // A longer shadow fades in more steps, and is just as dark at the wall.
    const shades = Math.max(6, Math.round(shadowReach * 7));
    const opacity = (1 - 0.53 ** (1 / shades)).toFixed(3);
    const flat = `<rect width="${width * S}" height="${height * S}" fill="#666"/>`; // one dark grey all over, in dark mode too
    const shadow = shadowReach >= REACH.most ? flat : shadowReach > 0
      ? Array.from({ length: shades }, (_, i) => line(walls, round(2 * S * shadowReach * (1 - i / shades)), `stroke-opacity="${opacity}" `)).join('') : '';
    // The hatching is cut off at an even distance from the walls, fading over the last part of it.
    const id = `hatching-${map.seed}-${origin}`;
    const steps = Math.max(4, Math.round(hatchReach * 5));
    const shown = Array.from({ length: steps }, (_, i) => [1 - (0.3 * i) / (steps - 1), round((i + 1) / steps)])
      .map(([part, light]) => `<path fill="none" stroke="#fff" stroke-opacity="${light}" stroke-width="${round(2 * S * hatchReach * part)}" stroke-linejoin="round" d="${walls}"/>`).join('');
    const strokes = hatchReach >= REACH.most ? hatched : hatched && `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${width * S}" height="${height * S}">${shown}</mask><g mask="url(#${id})">${hatched}</g>`;
    parts.push(`<svg width="${width * S}" height="${height * S}"><g id="rock-${map.seed}-${origin}">${shadow}${strokes}</g></svg>`, border);
  };

  let holes = ''; // rock in the middle of a room

  // Water is one pattern of waves, trimmed to the shore.
  const pourWater = (shore) => {
    if (!shore) return;
    const id = `water-${map.seed}-${environment}`;
    parts.push(shape(shore, 1.3), `<clipPath id="${id}"><path clip-rule="evenodd" d="${shore}"/></clipPath><g clip-path="url(#${id})">${line(waves(width, height, isWet), 0.7)}</g>`);
  };

  // The ground, and the walls round it
  if (environment === 'indoors') {
    const strokes = hatching(width, height, (x, y) => at(x, y) !== undefined && at(x, y) !== '#', hatchReach >= REACH.most ? Infinity : hatchReach);
    hatched = line(strokes.map(([ax, ay, bx, by]) => `M${round(ax * S)} ${round(ay * S)}L${round(bx * S)} ${round(by * S)}`).join(''), 0.6);
  }
  // Rough walls stay straight beside steps, slopes and doors, so that they can't wander into them.
  const sharp = (x, y) => [...map.stairs, ...map.slopes].some((s) => x >= s.x && x <= s.x + s.width && y >= s.y && y <= s.y + s.height);
  const still = (x, y) => sharp(x, y)
    || map.doors.some((d) => (d.x === x && d.y === y) || (d.side === 'west' ? d.x === x && d.y + 1 === y : d.x + 1 === x && d.y === y));
  if (kind === 'indoors-natural') {
    const everything = Object.keys(map.legend).filter((tile) => tile !== '#').join('');
    const cave = outlines(width, height, (x, y) => at(x, y) !== undefined && everything.includes(at(x, y)));
    const walls = cave.map((loop) => smooth(loop, S, { wobble: 0.2, width, height, still, sharp })).join('');
    rock(walls);
    parts.push(shape(walls, WALL));
    // A pool against the wall has the same bends as the wall, which goes over it.
    pourWater(outlines(width, height, isWet).map((loop) => smooth(loop, S, { wobble: 0.2, width, height, still, sharp })).join(''));
    parts.push(line(walls, WALL));
  }
  const circles = rooms.filter((room) => room.shape === 'round');
  const circleAt = (x, y) => circles.find((room) => inRound(room, x, y));
  // A room of no particular shape is drawn square by square, as passages are.
  const neat = rooms.filter((room) => room.shape !== 'irregular');
  const walled = new Set([...map.walls, ...map.doors].map((edge) => `${edge.x},${edge.y},${edge.side}`));
  if (kind === 'indoors-construct') {
    // Every shape is outlined and then blanked, which leaves only the line round them all.
    const inRoom = (x, y) => neat.some((r) => x >= r.x && y >= r.y && x < r.x + r.width && y < r.y + r.height && (r.shape !== 'round' || inRound(r, x, y)));
    const passages = squares.filter(([x, y, tile]) => tile !== '#' && !inRoom(x, y)).map(([x, y]) => box(x * S, y * S, S, S)).join('');
    // Passages carry on a little way into a round room, to meet its curve.
    const solidLine = new Set(map.walls.map((edge) => `${edge.x},${edge.y},${edge.side}`));
    const necks = circles.flatMap((r) => squares.filter(([x, y]) => inRound(r, x, y)).flatMap(([x, y]) => [[-1, 0], [1, 0], [0, -1], [0, 1]]
      .filter(([dx, dy]) => ![undefined, '#'].includes(at(x + dx, y + dy)) && !inRound(r, x + dx, y + dy)
        && !solidLine.has(`${x + Math.max(0, dx)},${y + Math.max(0, dy)},${dx ? 'west' : 'north'}`))
      .map(([dx, dy]) => box((x + dx / 2) * S, (y + dy / 2) * S, S, S)))).join('');
    const halls = neat.map((r) => {
      const [x, y, w, h] = [r.x * S, r.y * S, r.width * S, r.height * S];
      if (r.shape === 'square') return box(x, y, w, h);
      const c = r.shape === 'round' ? roundness(r) * S : S;
      return `M${x + c} ${y}h${w - 2 * c}a${c} ${c} 0 0 1 ${c} ${c}v${h - 2 * c}a${c} ${c} 0 0 1 ${-c} ${c}h${2 * c - w}a${c} ${c} 0 0 1 ${-c} ${-c}v${2 * c - h}a${c} ${c} 0 0 1 ${c} ${-c}z`;
    }).join('');
    const all = [passages, necks, halls];
    holes = outlines(width, height, (x, y) => at(x, y) === '#' && inRoom(x, y)).map((loop) => straight(loop, S)).join('');
    rock(all.join('') + holes);
    parts.push(...all.map((d) => line(d, WALL * 2)), ...all.map(blank));
  }
  if (environment === 'indoors' && at(entrance.x, entrance.y) !== '>') {
    // Opens the way in, unless it is by stairs.
    const mouth = { west: { ...entrance, side: 'west' }, north: { ...entrance, side: 'north' }, east: { x: width, y: entrance.y, side: 'west' }, south: { x: entrance.x, y: height, side: 'north' } }[entrance.side];
    const [ax, ay, bx, by] = ends(mouth);
    parts.push(rub(ax === bx ? `M${ax} ${ay + 3}V${by - 3}` : `M${ax + 3} ${ay}H${bx - 3}`, WALL + 1.5));
  }
  if (kind === 'outdoors-construct') parts.push(line(region(':O', 0), FINE));
  if (kind === 'outdoors-natural') {
    const shore = outlines(width, height, isWet).map((loop) => smooth(loop, S, { wobble: 0.15, width, height })).join('');
    // A road is only seen by its two edges, which carry on under the bridge.
    parts.push(line(region(':=', 0.16), FINE, 'stroke-dasharray="5 2.5" '));
    pourWater(shore);
  }

  // The grid is dotted, and only goes where people can
  let grid = '';
  const walkable = (x, y) => at(x, y) !== undefined && !'#H~'.includes(at(x, y));
  for (const [x, y] of squares) {
    if (!walkable(x, y)) continue;
    const together = (nx, ny) => walkable(nx, ny) && !(circleAt(x, y) && circleAt(x, y) === circleAt(nx, ny));
    if (together(x + 1, y) && !walled.has(`${x + 1},${y},west`)) grid += `M${(x + 1) * S} ${y * S}v${S}`;
    if (together(x, y + 1) && !walled.has(`${x},${y + 1},north`)) grid += `M${x * S} ${(y + 1) * S}h${S}`;
  }
  for (const r of circles) {
    const radius = roundness(r);
    // Each line stops at the curve.
    const inset = (i, size) => {
      const off = Math.max(0, Math.abs(i - size / 2) - (size / 2 - radius));
      return radius - Math.sqrt(radius ** 2 - off ** 2);
    };
    for (let i = 1; i < r.width; i++) grid += `M${(r.x + i) * S} ${round((r.y + inset(i, r.width)) * S)}v${round((r.height - 2 * inset(i, r.width)) * S)}`;
    for (let i = 1; i < r.height; i++) grid += `M${round((r.x + inset(i, r.height)) * S)} ${(r.y + i) * S}h${round((r.width - 2 * inset(i, r.height)) * S)}`;
  }
  parts.push(`<path fill="none" stroke="${fore}" stroke-width="1" stroke-dasharray="1 3" d="${grid}"/>`);
  if (holes) {
    // The same rock again, seen through the hole.
    const id = `holes-${map.seed}`;
    parts.push(`<clipPath id="${id}"><path d="${holes}"/></clipPath><g clip-path="url(#${id})">${blank(holes)}<use href="#rock-${map.seed}-${origin}"/></g>`, line(holes, WALL));
  }

  // Buildings, walls and what is in them. Stairs come before doors, which can stand on their edge.
  parts.push(solid(map.slopes.map(slope).join('')));
  const flights = map.stairs.map(stairs);
  parts.push(shape(flights.map((f) => f.frame).join(''), 1.1), line(flights.map((f) => f.treads).join(''), 0.9));
  const roofs = map.houses.map(roof);
  parts.push(shape(roofs.map((r) => r.outline).join(''), 1.4), line(roofs.map((r) => r.ridge).join(''), 0.7));
  // In a cave, the walls people add are as rough as the rest.
  const corner = (x, y) => (kind === 'indoors-natural' ? pushed(x, y, { wobble: 0.2, width, height, still, sharp }) : [x, y]).map((n) => round(n * S)).join(' ');
  parts.push(line(map.walls.map(({ x, y, side }) => `M${corner(x, y)}L${side === 'west' ? corner(x, y + 1) : corner(x + 1, y)}`).join(''), WALL));
  parts.push(line(map.doors.map(jambs).join(''), WALL), shape(map.doors.map(door).join(''), 1.2));
  const bridges = map.bridges.map(bridge);
  parts.push(shape(bridges.map((b) => b.deck).join(''), FINE), line(bridges.map((b) => b.planks).join(''), 0.7), line(bridges.map((b) => b.rails).join(''), 1.8));
  parts.push(line(marks(',', tuft), 0.8));
  parts.push(shape(marks('o', (x, y) => circle(...centre(x, y), 6)), 1.4), line(marks('o', (x, y) => circle(...centre(x, y), 3.5)), 0.7));
  parts.push(shape(marks('*', boulder), 1.1));
  parts.push(shape(marks('O', (x, y) => circle(...centre(x, y), 8)), 1.4), line(marks('O', (x, y) => circle(...centre(x, y), 5)), 0.8));
  // One at a time, so that each hides part of the one behind.
  parts.push(squares.filter(([, , tile]) => tile === 'T').map(([x, y]) => {
    const { ring, trunk } = tree(x, y, x && y && x < width - 1 && y < height - 1 ? 0.8 : 0.52);
    return shape(ring) + line(trunk, 0.7);
  }).join(''));

  if (environment === 'outdoors') parts.push(border);
  parts.push(...rooms.map(({ number, label }) => {
    const [x, y] = centre(label.x, label.y);
    return `<text x="${x}" y="${y + 6}" fill="${fore}" stroke="${back}" stroke-width="4" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="17" font-weight="700">${number}</text>`;
  }));
  // An arrow in the margin shows the way in.
  const [ax, ay] = centre(entrance.x, entrance.y);
  const [out, turn] = { west: [[-S, 0], 0], east: [[S, 0], 180], north: [[0, -S], 90], south: [[0, S], 270] }[entrance.side];
  parts.push(`<path fill="${fore}" transform="translate(${ax + out[0]} ${ay + out[1]}) rotate(${turn})" d="M-7 -1h7v-4l7 5l-7 5v-4h-7z"/>`);

  const count = `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}`;
  return wrap((width + 2) * S, (height + 2) * S, `${map.name} map, ${width} by ${height} squares, ${count}, entrance on the ${entrance.side}`,
    `<g transform="translate(${S} ${S})">${parts.join('')}</g>`, back);
}

/** What the symbols on a map mean, as { name, svg }. Plain ground isn't listed. */
export function mapKey(map, colours = COLOURS) {
  const { line, shape, solid } = pen(colours);
  const ruined = map.name === 'Forest' && map.walls.length;
  const leafy = tree(0, 0, 0.5);
  const crossing = bridge({ x: 0, y: 0, width: 1, height: 1, direction: 'east-west' });
  const house = roof({ x: 0, y: 0, width: 1, height: 1 });
  const samples = {
    o: shape(circle(10, 10, 6), 1.4) + line(circle(10, 10, 3.5), 0.7),
    '*': shape(boulder(0, 0), 1.1),
    '~': shape(circle(10, 10, 9), 1.2) + line([5, 10, 15].map((y) => {
      const half = Math.sqrt(81 - (y - 10) ** 2);
      return `M${round(10 - half)} ${y}q${round(half / 2)} -3 ${round(half)} 0t${round(half)} 0`;
    }).join(''), 0.7),
    ':': line('M0 4H20M0 16H20', FINE, map.name === 'Forest' ? 'stroke-dasharray="5 2.5" ' : ''),
    H: shape(house.outline, 1.4) + line(house.ridge, 0.7),
    O: shape(circle(10, 10, 8), 1.4) + line(circle(10, 10, 5), 0.8),
    T: shape(leafy.ring) + line(leafy.trunk, 0.7),
    '=': shape(crossing.deck) + line(crossing.planks, 0.7) + line(crossing.rails, 1.8),
    ',': line(tuft(0, 0), 0.8),
  };
  const entries = Object.entries(map.legend).filter(([tile]) => samples[tile]).map(([tile, name]) => [name, samples[tile]]);
  // Listed by which way they go, as seen from inside the room.
  for (const leads of ['down', 'up']) {
    if (!map.stairs.some((flight) => flight.leads === leads)) continue;
    const { frame, treads } = stairs({ x: 0, y: 0, width: 1, height: 1, direction: 'east', leads });
    entries.unshift([`${map.legend['>']} ${leads} \u2192`, shape(frame, 1.1) + line(treads, 0.9)]);
  }
  if (map.slopes.length) entries.unshift([`${map.legend['/']} down \u2192`, solid(slope({ x: 0, y: 0, width: 1, height: 1, direction: 'east' }))]);
  if (map.doors.length) entries.unshift(['Door', line('M10 -3V3M10 17V23', WALL) + shape(box(7.4, 3, 5.2, 14), 1.2)]);
  if (ruined) entries.push(['Ruined wall', line('M2 10H8M12 10H18', WALL)]);
  return entries.map(([name, body]) => ({ name, svg: wrap(S + 4, S + 4, name, `<g transform="translate(2 2)">${body}</g>`, colours.back) }));
}
