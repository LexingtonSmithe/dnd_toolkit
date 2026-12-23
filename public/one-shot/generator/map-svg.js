// Draws a map as an SVG: thin lines on a plain ground, so that it is cheap to print.
import { outlines, scatter, smooth, straight } from './map-lines.js';

const S = 20; // units to a square
const WALL = 2.2;
const FINE = 0.9;
const round = (n) => Math.round(n * 10) / 10;

/** Everything is one of two colours, given by whoever is drawing. */
const pen = ({ fore, back }) => ({
  line: (d, width = FINE, extra = '') => (d ? `<path fill="none" stroke="${fore}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}d="${d}"/>` : ''),
  shape: (d, width = FINE, extra = '') => (d ? `<path fill="${back}" stroke="${fore}" stroke-width="${width}" stroke-linejoin="round" fill-rule="evenodd" ${extra}d="${d}"/>` : ''),
  blank: (d) => (d ? `<path fill="${back}" d="${d}"/>` : ''),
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

function boulder(x, y) {
  const [cx, cy] = centre(x, y);
  const points = Array.from({ length: 7 }, (_, i) => {
    const [angle, r] = [(i / 7) * Math.PI * 2, S * (0.26 + scatter(x, y, 20 + i) * 0.16)];
    return [round(cx + Math.cos(angle) * r), round(cy + Math.sin(angle) * r * 0.85)];
  });
  return `M${points.map((p) => p.join(' ')).join('L')}zM${points[5].join(' ')}L${round(cx)} ${round(cy)}L${points[1].join(' ')}`;
}

const pebbles = (x, y) => [0, 1, 2, 3].map((i) => {
  const size = 1.6 + scatter(x, y, 30 + i) * 1.8;
  const [px, py] = [x * S + 4 + scatter(x, y, 40 + i) * 12, y * S + 4 + scatter(x, y, 50 + i) * 12];
  return `M${round(px - size)} ${round(py)}l${round(size)} ${round(-size)}l${round(size)} ${round(size * 0.8)}l${round(-size * 0.7)} ${round(size)}z`;
}).join('');

const tuft = (x, y) => {
  const [cx, cy] = [x * S + 6 + scatter(x, y, 60) * 8, y * S + 11 + scatter(x, y, 61) * 4];
  return `M${round(cx)} ${round(cy)}l-3 -4M${round(cx)} ${round(cy)}v-6M${round(cx)} ${round(cy)}l3 -4`;
};

/** Treads that get shorter on the way down. */
function stairs({ x, y, width, height, direction, leads }) {
  const upright = direction === 'north' || direction === 'south';
  const [length, across] = upright ? [height * S, width * S] : [width * S, height * S];
  const steps = Math.round(length / 5);
  const towards = direction === 'south' || direction === 'east';
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const done = towards ? i / steps : 1 - i / steps;
    const half = (across / 2 - 1.5) * (leads === 'down' ? 1 - done * 0.65 : 1);
    const [along, mid] = [(i * length) / steps, across / 2];
    d += upright ? `M${round(x * S + mid - half)} ${round(y * S + along)}h${round(half * 2)}` : `M${round(x * S + along)} ${round(y * S + mid - half)}v${round(half * 2)}`;
  }
  return d;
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

/** A few short strokes in the rock beside a room, which show what is solid without filling it in. */
function hatch(x, y) {
  const [cx, cy] = centre(x, y);
  const angle = Math.floor(scatter(x, y, 70) * 4) * (Math.PI / 4) + 0.35;
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  return [-5, 0, 5].map((off) => `M${round(cx - dy * off - dx * 5)} ${round(cy + dx * off - dy * 5)}l${round(dx * 10)} ${round(dy * 10)}`).join('');
}

const ripple = (x, y) => `M${round(x * S + 3)} ${round(y * S + 10)}q3.5 -3 7 0t7 0`;

// ---------- The whole map ----------

const COLOURS = { fore: '#000', back: '#fff' };
const wrap = (width, height, label, body, back) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}">`
  + `<rect width="${width}" height="${height}" fill="${back}"/>${body}</svg>`;

export function toSvg(map, colours = COLOURS) {
  const { fore, back } = colours;
  const { line, shape, blank, rub } = pen(colours);
  const { rows, rooms, entrance } = map;
  const { width, height, environment, origin } = map.settings;
  const kind = `${environment}-${origin}`;
  const at = (x, y) => rows[y]?.[x];
  const squares = rows.flatMap((row, y) => [...row].map((tile, x) => [x, y, tile]));
  const marks = (wanted, draw) => squares.filter(([, , tile]) => tile === wanted).map(([x, y]) => draw(x, y)).join('');
  const region = (tiles, wobble) => outlines(width, height, (x, y) => at(x, y) !== undefined && tiles.includes(at(x, y)))
    .map((loop) => (wobble ? smooth(loop, S, { wobble, width, height }) : straight(loop, S))).join('');
  const parts = [];

  // The ground, and the walls round it
  if (environment === 'indoors') {
    const rock = squares.filter(([x, y, tile]) => tile === '#' && [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => at(x + dx, y + dy) !== undefined && at(x + dx, y + dy) !== '#')));
    parts.push(line(rock.map(([x, y]) => hatch(x, y)).join(''), 0.7));
  }
  if (kind === 'indoors-natural') {
    const everything = Object.keys(map.legend).filter((tile) => tile !== '#').join('');
    parts.push(shape(region(everything, 0.2), WALL));
    // Opens the mouth of the cave.
    const mouth = { west: { ...entrance, side: 'west' }, north: { ...entrance, side: 'north' }, east: { x: width, y: entrance.y, side: 'west' }, south: { x: entrance.x, y: height, side: 'north' } }[entrance.side];
    const [ax, ay, bx, by] = ends(mouth);
    parts.push(rub(ax === bx ? `M${ax} ${ay + 3}V${by - 3}` : `M${ax + 3} ${ay}H${bx - 3}`, WALL + 1.5));
  }
  const circles = rooms.filter((room) => room.shape === 'round');
  const inRound = (x, y) => circles.find((r) => Math.hypot(x + 0.5 - r.x - r.width / 2, y + 0.5 - r.y - r.height / 2) <= r.width / 2 - 0.1);
  if (kind === 'indoors-construct') {
    // Every shape is outlined and then blanked, which leaves only the line round them all.
    const inRoom = (x, y) => rooms.some((r) => x >= r.x && y >= r.y && x < r.x + r.width && y < r.y + r.height && (r.shape !== 'round' || inRound(x, y)));
    const passages = squares.filter(([x, y, tile]) => tile !== '#' && !inRoom(x, y)).map(([x, y]) => box(x * S, y * S, S, S)).join('');
    // Passages carry on a little way into a round room, to meet its curve.
    const necks = circles.flatMap((r) => [[r.label.x, r.y, 0, -1], [r.label.x, r.y + r.height - 1, 0, 1], [r.x, r.label.y, -1, 0], [r.x + r.width - 1, r.label.y, 1, 0]])
      .filter(([x, y, dx, dy]) => ![undefined, '#'].includes(at(x + dx, y + dy)) && !map.walls.some((w) => w.x === x + Math.max(0, dx) && w.y === y + Math.max(0, dy) && w.side === (dx ? 'west' : 'north')))
      .map(([x, y, dx, dy]) => box((x + dx / 2) * S, (y + dy / 2) * S, S, S)).join('');
    const halls = rooms.map((r) => {
      const [x, y, w, h] = [r.x * S, r.y * S, r.width * S, r.height * S];
      if (r.shape === 'round') return circle(x + w / 2, y + h / 2, w / 2);
      if (r.shape === 'square') return box(x, y, w, h);
      const c = S;
      return `M${x + c} ${y}h${w - 2 * c}a${c} ${c} 0 0 1 ${c} ${c}v${h - 2 * c}a${c} ${c} 0 0 1 ${-c} ${c}h${2 * c - w}a${c} ${c} 0 0 1 ${-c} ${-c}v${2 * c - h}a${c} ${c} 0 0 1 ${c} ${-c}z`;
    }).join('');
    const all = [passages, necks, halls];
    parts.push(...all.map((d) => line(d, WALL * 2)), ...all.map(blank));
  }
  if (kind === 'outdoors-construct') parts.push(line(region(':O', 0), FINE));
  if (kind === 'outdoors-natural') {
    const wet = outlines(width, height, (x, y) => ['~', '='].includes(at(x, y)));
    // A road is only seen by its two edges, which carry on under the bridge.
    parts.push(line(region(':=', 0.16), FINE, 'stroke-dasharray="5 2.5" '), shape(wet.map((loop) => smooth(loop, S, { wobble: 0.15, width, height })).join(''), 1.4));
  }

  // The grid is dotted, and only goes where people can
  let grid = '';
  const walled = new Set([...map.walls, ...map.doors].map((edge) => `${edge.x},${edge.y},${edge.side}`));
  const walkable = (x, y) => at(x, y) !== undefined && !'#H~'.includes(at(x, y));
  for (const [x, y] of squares) {
    if (!walkable(x, y)) continue;
    const together = (nx, ny) => walkable(nx, ny) && !(inRound(x, y) && inRound(nx, ny));
    if (together(x + 1, y) && !walled.has(`${x + 1},${y},west`)) grid += `M${(x + 1) * S} ${y * S}v${S}`;
    if (together(x, y + 1) && !walled.has(`${x},${y + 1},north`)) grid += `M${x * S} ${(y + 1) * S}h${S}`;
  }
  for (const r of circles) for (let i = 1; i < r.width; i++) {
    const [radius, cx, cy] = [(r.width / 2) * S, (r.x + r.width / 2) * S, (r.y + r.height / 2) * S];
    const half = round(Math.sqrt(radius ** 2 - (i * S - radius) ** 2));
    grid += `M${(r.x + i) * S} ${round(cy - half)}v${2 * half}M${round(cx - half)} ${(r.y + i) * S}h${2 * half}`;
  }
  parts.push(`<path fill="none" stroke="${fore}" stroke-width="1" stroke-dasharray="1 3" d="${grid}"/>`);

  // Water, with a second line inside the shore and a few ripples
  if (kind === 'indoors-natural') parts.push(shape(region('~', 0.15), 1.2));
  const deep = (x, y) => '~='.includes(at(x, y) ?? '~') && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => '~='.includes(at(x + dx, y + dy) ?? '~'));
  parts.push(line(squares.filter(([x, y, tile]) => tile === '~' && scatter(x, y, 80) < (deep(x, y) ? 0.45 : 0.25)).map(([x, y]) => ripple(x, y)).join('')));

  // Buildings, walls and what is in them
  const roofs = map.houses.map(roof);
  parts.push(shape(roofs.map((r) => r.outline).join(''), 1.4), line(roofs.map((r) => r.ridge).join(''), 0.7));
  parts.push(line(map.walls.map((edge) => { const [ax, ay, bx, by] = ends(edge); return `M${ax} ${ay}L${bx} ${by}`; }).join(''), WALL));
  parts.push(line(map.doors.map(jambs).join(''), WALL), shape(map.doors.map(door).join(''), 1.2));
  const bridges = map.bridges.map(bridge);
  parts.push(shape(bridges.map((b) => b.deck).join(''), FINE), line(bridges.map((b) => b.planks).join(''), 0.7), line(bridges.map((b) => b.rails).join(''), 1.8));
  parts.push(line(map.stairs.map(stairs).join(''), 1.1));
  parts.push(line(marks('%', pebbles), 0.8), line(marks(',', tuft), 0.8));
  if (kind === 'indoors-construct') parts.push(shape(marks('o', (x, y) => circle(...centre(x, y), 6)), 1.4), line(marks('o', (x, y) => circle(...centre(x, y), 3.5)), 0.7));
  else parts.push(shape(marks('o', boulder), 1.1));
  parts.push(shape(marks('O', (x, y) => circle(...centre(x, y), 8)), 1.4), line(marks('O', (x, y) => circle(...centre(x, y), 5)), 0.8));
  // One at a time, so that each hides part of the one behind.
  parts.push(squares.filter(([, , tile]) => tile === 'T').map(([x, y]) => {
    const { ring, trunk } = tree(x, y, x && y && x < width - 1 && y < height - 1 ? 0.8 : 0.52);
    return shape(ring) + line(trunk, 0.7);
  }).join(''));

  if (environment === 'outdoors') parts.push(line(box(0, 0, width * S, height * S), 1.4));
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
  const { line, shape } = pen(colours);
  const ruined = map.name === 'Forest' && map.walls.length;
  const leafy = tree(0, 0, 0.5);
  const crossing = bridge({ x: 0, y: 0, width: 1, height: 1, direction: 'east-west' });
  const house = roof({ x: 0, y: 0, width: 1, height: 1 });
  const samples = {
    '>': line(stairs({ x: 0, y: 0, width: 1, height: 1, direction: 'east', leads: 'down' }), 1.1),
    o: map.name === 'Dungeon' ? shape(circle(10, 10, 6), 1.4) + line(circle(10, 10, 3.5), 0.7) : shape(boulder(0, 0), 1.1),
    '%': line(pebbles(0, 0), 0.8),
    '~': shape(circle(10, 10, 9), 1.2) + line(ripple(0, 0)),
    ':': line('M0 4H20M0 16H20', FINE, map.name === 'Forest' ? 'stroke-dasharray="5 2.5" ' : ''),
    H: shape(house.outline, 1.4) + line(house.ridge, 0.7),
    O: shape(circle(10, 10, 8), 1.4) + line(circle(10, 10, 5), 0.8),
    T: shape(leafy.ring) + line(leafy.trunk, 0.7),
    '=': shape(crossing.deck) + line(crossing.planks, 0.7) + line(crossing.rails, 1.8),
    ',': line(tuft(0, 0), 0.8),
  };
  const entries = Object.entries(map.legend).filter(([tile]) => samples[tile]).map(([tile, name]) => [name, samples[tile]]);
  if (map.doors.length) entries.unshift(['Door', line('M10 -3V3M10 17V23', WALL) + shape(box(7.4, 3, 5.2, 14), 1.2)]);
  if (ruined) entries.push(['Ruined wall', line('M2 10H8M12 10H18', WALL)]);
  return entries.map(([name, body]) => ({ name, svg: wrap(S + 4, S + 4, name, `<g transform="translate(2 2)">${body}</g>`, colours.back) }));
}
