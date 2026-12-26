// Draws a world map as SVG text, in two colours. Nothing here depends on a stylesheet, so pictures look the same as the page.
import { outlines, scatter } from '../map/maps/map-lines.js';
import { awayFrom, bridgeTurn, LABELS, TERRAINS, treeAt } from './world.js';

export const S = 5; // units to a square, a quarter of one on a battle map
export const MARGIN = 8; // units round the map
const round = (n) => Math.round(n * 10) / 10;

// ---------- Terrain ----------

/**
 * The marks that fill each terrain. `across` and `down` are how far apart they are, in squares, and `width` is how thick
 * their lines are. `mark` gives the path data for one, with its foot at 0,0, from a function for chances from 0 to 1.
 * Those that are `solid` hide what is behind them, and `shade` is more to draw on top in a finer line.
 */
const MARKS = {
  grass: { across: 3.4, down: 2.6, width: 0.6, mark: () => 'm-1.6 -2l1 2m.6 0v-2.6m.6 2.6l1 -2' },
  plains: { across: 5, down: 3, width: 0.6, mark: (chance) => `m${-2 - chance(1) * 2} 0h${round(4 + chance(1) * 4)}m-3 -1.6h1.6` },
  swamp: { across: 4.6, down: 2.8, width: 0.7, mark: () => 'm-4 0h8m-6 -.9l-.8 -2m2.8 2v-3m2 3l.8 -2m-4 4.6h4' },
  hills: { across: 4.6, down: 2.8, width: 1, isSolid: true, mark: (chance) => { const [w, h] = [6 + chance(1) * 2.5, 9 + chance(2) * 4]; return `m${round(-w)} 0q${round(w)} ${round(-h * 1.5)} ${round(w * 2)} 0`; }, shade: () => 'm2.4 -4.2q2 1.4 2.8 3.4' },
  mountains: {
    across: 4.4, down: 2.9, width: 1.2, isSolid: true,
    mark: (chance) => { const [w, h, lean] = sizeOfPeak(chance); return `m${-w} 0l${round(w * 0.55 + lean)} ${round(-h * 0.62)}l${round(w * 0.45 - lean)} ${round(-h * 0.38)}l${round(w * 0.35)} ${round(h * 0.3)}l${round(w * 0.65)} ${round(h * 0.7)}`; },
    // The side away from the light
    shade: (chance) => { const [w, h] = sizeOfPeak(chance); return `m0 ${-h}l${round(-w * 0.12)} ${round(h * 0.35)}l${round(w * 0.22)} ${round(h * 0.25)}l${round(-w * 0.1)} ${round(h * 0.25)}m${round(w * 0.42)} ${round(-h * 0.45)}l${round(-w * 0.12)} ${round(h * 0.42)}m${round(w * 0.36)} ${round(-h * 0.22)}l${round(-w * 0.1)} ${round(h * 0.22)}`; },
  },
  desert: { across: 1.7, down: 1.4, width: 0.9, mark: () => 'h0' },
  ocean: { across: 7.5, down: 4, width: 0.6, mark: () => 'm-4 0q2 -2.4 4 0q2 2.4 4 0' },
  tundra: { across: 4, down: 3, width: 0.6, mark: (chance) => (chance(1) < 0.55 ? 'm0 -1.8v3.6m-1.6 -2.7l3.2 1.8m0 -1.8l-3.2 1.8' : 'h0m2 1.6h0') },
};
function sizeOfPeak(chance) {
  return [round(6 + chance(1) * 3), round(12 + chance(2) * 7), (chance(3) - 0.5) * 1.6];
}

// Every square in an order that looks random but is always the same, for the last size of map
let shuffled = { size: '', squares: [] };
function squaresOf(width, height) {
  const size = `${width},${height}`;
  if (shuffled.size !== size) {
    const squares = Array.from({ length: width * height }, (_, i) => [i % width, Math.floor(i / width)]);
    shuffled = { size, squares: squares.map((square) => [scatter(...square, 20), square]).sort((a, b) => a[0] - b[0]).map(([, square]) => square) };
  }
  return shuffled.squares;
}

/**
 * Where the marks go, as { name: [[x, y]] }. A square has one unless there is another too close, so even a single
 * square of mountain has a peak, and painting in one place leaves the marks everywhere else alone.
 */
export function marksOn({ width, height, terrain }) {
  const places = Object.fromEntries(Object.keys(MARKS).map((name) => [name, []]));
  const names = Object.fromEntries(Object.entries(TERRAINS).map(([name, { letter }]) => [letter, name]));
  const isUsed = new Uint8Array(width * height);
  for (const [x, y] of squaresOf(width, height)) {
    const letter = terrain[y][x];
    const { across, down } = MARKS[names[letter]];
    const [far, high] = [Math.floor(across), Math.floor(down)];
    let isFree = true;
    for (let b = Math.max(0, y - high); isFree && b <= Math.min(height - 1, y + high); b++) {
      for (let a = Math.max(0, x - far); a <= Math.min(width - 1, x + far); a++) {
        if (isUsed[b * width + a] && terrain[b][a] === letter && ((a - x) / across) ** 2 + ((b - y) / down) ** 2 < 1) {
          isFree = false;
          break;
        }
      }
    }
    if (!isFree) continue;
    isUsed[y * width + x] = 1;
    places[names[letter]].push([x, y]);
  }
  return places;
}

/** A loop of corners as path data, with the steps in it smoothed out. */
function smoothLoop(loop) {
  let points = loop;
  for (let pass = 0; pass < (loop.length > 12 ? 2 : loop.length > 8 ? 1 : 0); pass++) {
    points = points.map(([x, y], i) => {
      const [[ax, ay], [bx, by]] = [points.at(i - 1), points[(i + 1) % points.length]];
      return [(ax + 2 * x + bx) / 4, (ay + 2 * y + by) / 4];
    });
  }
  const middle = ([ax, ay], [bx, by]) => `${round(((ax + bx) / 2) * S)} ${round(((ay + by) / 2) * S)}`;
  return `M${middle(points.at(-1), points[0])}${points.map(([x, y], i) => `Q${round(x * S)} ${round(y * S)} ${middle([x, y], points[(i + 1) % points.length])}`).join('')}z`;
}

/** A dot at each corner of the squares */
function drawGrid({ width, height, hasGrid }, { fore }) {
  if (!hasGrid) return '';
  const d = Array.from({ length: height - 1 }, (_, y) => `M${S} ${(y + 1) * S}H${(width - 1) * S + 0.1}`).join('');
  return `<path fill="none" stroke="${fore}" stroke-width="0.5" stroke-linecap="round" stroke-dasharray="0 ${S}" d="${d}"/>`;
}

/** The terrain, with the rivers, which run under the sea and so end at the coast. Hills and mountains make way for rivers and roads. */
function drawTerrain(state, { fore, back, name }) {
  const { width, height, terrain, paths } = state;
  const within = (n, most) => Math.max(0, Math.min(most - 1, n));
  // The terrain goes on past the edges, so that there is no coast along them.
  const past = 3;
  const region = (letter) => outlines(width + 2 * past, height + 2 * past, (x, y) => x >= 0 && y >= 0 && x < width + 2 * past && y < height + 2 * past
    && terrain[within(y - past, height)][within(x - past, width)] === letter)
    .map((loop) => smoothLoop(loop.map(([x, y]) => [x - past, y - past]))).join('');
  const line = (d, size) => (d ? `<path fill="none" stroke="${fore}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>` : '');
  const places = marksOn(state);
  const ways = paths.filter(({ kind }) => kind !== 'dotted').flatMap(({ points }) => points.slice(1).map((point, i) => [points[i], point]));
  const flat = {};
  const solid = [];
  for (const [kind, { width: size, isSolid, mark, shade }] of Object.entries(MARKS)) {
    let d = '';
    for (const [x, y] of places[kind]) {
      if (isSolid && ways.some((way) => awayFrom([x + 0.5, y], ...way) < 1.7)) continue;
      const chance = (salt) => scatter(x, y, 30 + salt);
      const at = `M${round((x + 0.2 + chance(8) * 0.6) * S)} ${round((y + (isSolid ? 0.9 : 0.2 + chance(9) * 0.6)) * S)}`;
      if (isSolid) solid.push([y, `<path fill="${back}" stroke="${fore}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round" d="${at}${mark(chance)}"/>${line(at + shade(chance), 0.6)}`]);
      else d += at + mark(chance);
    }
    flat[kind] = line(d, size);
  }
  const sea = region(TERRAINS.ocean.letter);
  // Two ripples follow the coast, only on the side with the sea.
  const ripple = (far, size) => `<path fill="none" stroke="${fore}" stroke-width="${far + size}" d="${sea}"/><path fill="none" stroke="${back}" stroke-width="${far - size}" d="${sea}"/>`;
  const coast = sea && `<clipPath id="${name}-sea"><path clip-rule="evenodd" d="${sea}"/></clipPath><g clip-path="url(#${name}-sea)">${ripple(11, 0.5)}${ripple(5.5, 0.7)}</g>${line(sea, 1.6)}`;
  // From the back to the front, so that nearer peaks stand in front of the ones behind
  const { ocean, ...land } = flat;
  return Object.values(land).join('') + drawPaths(state, { fore, back }, ['river']) + (sea && `<path fill="${back}" fill-rule="evenodd" d="${sea}"/>`)
    + drawGrid(state, { fore }) + ocean + coast + solid.sort((a, b) => a[0] - b[0]).map(([, svg]) => svg).join('');
}

// ---------- Trees ----------

/** Each tree, as path data round its middle. The first is filled in, and the second is only lines. */
const TREES = {
  oak: ['M-.8 5V1.5H.8V5zM-2.6 2.4a2.3 2.3 0 0 1-1.2-4a2.6 2.6 0 0 1 2.6-3.2a2.8 2.8 0 0 1 4.4 1.2a2.4 2.4 0 0 1 .6 4.6a2.4 2.4 0 0 1-3.2 1.6a2.6 2.6 0 0 1-3.2-.2z', ''],
  acacia: ['M-5.4-1.4Q-4.6-4.6 0-4.6T5.4-1.4Q2.6-.4 0-1T-5.4-1.4z', 'M0 5V2L-2.6-.9M0 2L2.6-.9'],
  dead: ['', 'M0 5V-4.6M0 1.6L-3.2-1.4V-3.6M-1.8-.2L-3.8 .2M0-.4L2.8-2.8L3-4.8M1.6-1.8L3.8-1.4'],
  cactus: ['M-1.1 5V1.4H-2.4Q-3.8 1.4-3.8 0V-2H-2.4V-.1H-1.1V-3.6Q-1.1-4.8 0-4.8T1.1-3.6V.9H2.4V-1.2H3.8V1Q3.8 2.4 2.4 2.4H1.1V5z', ''],
  pine: ['M-.7 5V3H.7V5zM0-5.6L2.4-1.6H1.4L3.8 3H-3.8L-1.4-1.6H-2.4z', ''],
};

const drawTree = (kind, x, y, { fore, back }) => {
  const [solid, lines] = TREES[kind];
  const at = `transform="translate(${round(x * S)} ${round(y * S)})" stroke="${fore}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"`;
  return `${lines && `<path ${at} fill="none" d="${lines}"/>`}${solid && `<path ${at} fill="${back}" d="${solid}"/>`}`;
};
const drawTrees = (state, ink) => [...state.trees].sort((a, b) => a[1] - b[1]).map(([x, y]) => drawTree(treeAt(state, [x, y]), x, y, ink)).join('');

// ---------- Paths ----------

/** A path as a curve through the middles of its pieces, from its first point to its last. */
function curve(points) {
  const at = ([x, y]) => `${round(x * S)} ${round(y * S)}`;
  const middles = points.slice(1).map(([x, y], i) => [(points[i][0] + x) / 2, (points[i][1] + y) / 2]);
  return `M${at(points[0])}L${at(middles[0])}${points.slice(1, -1).map((point, i) => `Q${at(point)} ${at(middles[i + 1])}`).join('')}L${at(points.at(-1))}`;
}

/** The widths of the lines that each kind of path is drawn with, from the bottom up, and whether each is in ink. The widest keeps it clear of the terrain. */
const PENS = { river: [[5, false], [2.6, true]], road: [[6.4, false], [4, true], [2.2, false]], dotted: [[4, false], [1.7, true]] };

/** Everything of one kind is drawn at once, so that where two meet they run into each other. */
function drawPaths({ paths }, { fore, back }, kinds) {
  return kinds.map((kind) => {
    const d = paths.filter((path) => path.kind === kind).map(({ points }) => curve(points)).join('');
    return d && PENS[kind].map(([width, isInk]) => `<path fill="none" stroke="${isInk ? fore : back}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${kind === 'dotted' && isInk ? 'stroke-dasharray="0 4" ' : ''}d="${d}"/>`).join('');
  }).join('');
}

// ---------- Markers ----------

const house = (x, y, w, h) => `M${x} ${y}v${-h}l${w / 2} ${-w / 2}l${w / 2} ${w / 2}v${h}z`;
/** A tower with battlements, from its foot at the left */
const keep = (x, y, w, h) => `M${x} ${y}v${-h}h${w / 5}v1.4h${w / 5}v-1.4h${w / 5}v1.4h${w / 5}v-1.4h${w / 5}v${h}z`;
/** Each marker, as path data round its middle: what is filled in, from back to front, then what is only lines, then what is solid. */
const LOOKS = {
  farm: [['M-6 7V-1L-4.4-5L0-8L4.4-5L6-1V7z'], 'M-2.4 7V1.4H2.4V7M-2.4 1.4L2.4 7M2.4 1.4L-2.4 7M-10 7V3M-8 7V3M-10.6 4.6H-6M8 7V3M10 7V3M6 4.6H10.6', 'M-1-4.4h2v2h-2z'],
  church: [['M-2 8V.6L3.5-3.4L9 .6V8z', 'M-8 8V-3L-5-8L-2-3V8z'], 'M-5-8V-12.6M-6.8-11H-3.2', 'M-6 8V5a1 1 0 0 1 2 0V8zM-5.6-2h1.2v3h-1.2zM1.4 3h1.4v2.4H1.4zM5 3h1.4v2.4H5z'],
  village: [[house(-3.6, 0, 7, 3.6), house(-10, 7, 7.4, 4), house(1.6, 7.6, 8, 4.2)], '', 'M-7.2 7v-2.6h1.8V7zM4.8 7.6V5h1.8v2.6zM-.8-3h1.6v1.6H-.8z'],
  city: [[keep(-9.6, 2, 4.4, 10), keep(5.4, 2, 4.4, 9), house(-5.4, 1, 5.4, 6), house(.4, 1, 5, 4.6), house(-2.6, 2, 5.4, 9), 'M-12 9V1h2v1.6h2V1h2v1.6h2V1h2v1.6h4V1h2v1.6h2V1h2v1.6h2V1h2V9z'], '', 'M-2 9V6.4a2 2 0 0 1 4 0V9zM-.6-6h1.2v2.4H-.6z'],
  castle: [[keep(-3.6, 4, 7.2, 13), 'M-7 8V0H7V8z', keep(-10, 8, 5, 12), keep(5, 8, 5, 12)], 'M0-9V-14', 'M-2 8V5a2 2 0 0 1 4 0V8zM0-14l4 1.6L0-10.8zM-8-1h1.2v2.6H-8zM6.9-1h1.2v2.6H6.9zM-.6-6H.6v2.6H-.6z'],
  tower: [['M-3.4 8L-2.8-5H2.8L3.4 8z', keep(-4.4, -4, 8.8, 5)], '', 'M-1.3 8V5.4a1.3 1.3 0 0 1 2.6 0V8zM-.6-2H.6V.8H-.6z'],
  dock: [['M0-9a2 2 0 1 0 .01 0z'], '', 'M-.9-5.2H.9V-3.4H4.4V-1.8H.9V5.6Q4.6 5 5.6 1.8L4 2.4L7-1.6L8.6 3L7.4 2.4Q5.6 7.6 0 8.6Q-5.6 7.6-7.4 2.4L-8.6 3L-7-1.6L-4 2.4L-5.6 1.8Q-4.6 5-.9 5.6V-1.8H-4.4V-3.4H-.9z'],
  bridge: [['M-7-3H7V3H-7z'], 'M-9.6-5.4L-7-3H7L9.6-5.4M-9.6 5.4L-7 3H7L9.6 5.4M-4.2-3V3M-1.4-3V3M1.4-3V3M4.2-3V3', ''],
};

/** A marker as SVG text, with a clear edge round it. `turn` is in degrees. */
export function drawMarker({ kind, x, y }, turn, { fore, back }) {
  const [solid, lines, dark] = LOOKS[kind];
  const pen = (colour, size) => `stroke="${colour}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round"`;
  const everything = [...solid, lines, dark].join('');
  return `<g transform="translate(${round(x * S)} ${round(y * S)})${turn ? ` rotate(${turn})` : ''}"><path fill="none" ${pen(back, 4)} d="${everything}"/>${solid.map((d) => `<path fill="${back}" ${pen(fore, 1.1)} d="${d}"/>`).join('')}${lines && `<path fill="none" ${pen(fore, 1)} d="${lines}"/>`}${dark && `<path fill="${fore}" d="${dark}"/>`}</g>`;
}
const drawMarkers = (state, ink) => [...state.markers].sort((a, b) => a.y - b.y).map((marker) => drawMarker(marker, marker.kind === 'bridge' ? bridgeTurn(state, marker) : 0, ink)).join('');

// ---------- Labels ----------

const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The lettering for each kind: towns upright, seas in italics and regions in spaced capitals, as on an old map. */
const LETTERING = { town: { weight: 700, space: 0 }, sea: { weight: 400, space: 1.6, more: 'font-style="italic" ' }, region: { weight: 700, space: 3.5, isCapitals: true } };

/** A label as SVG text, with a clear edge round its letters. */
export function drawLabel({ kind, text, x, y }, { fore, back }) {
  const { weight, space, more = '', isCapitals } = LETTERING[kind];
  const size = LABELS[kind].size * S;
  // The space after the last letter counts as part of the line, so it is moved over by half of one.
  return `<text x="${round(x * S + space / 2)}" y="${round(y * S + size * 0.33)}" fill="${fore}" stroke="${back}" stroke-width="3" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${size}" font-weight="${weight}" letter-spacing="${space}" ${more}>${escape(isCapitals ? text.toUpperCase() : text)}</text>`;
}

// ---------- All of it ----------

/** What a map is made of, from the bottom up, and the parts of it that each depends on, so that a page only draws what has changed. */
export const LAYERS = {
  terrain: { needs: ['terrain', 'paths', 'hasGrid'], draw: drawTerrain },
  paths: { needs: ['paths'], draw: (state, ink) => drawPaths(state, ink, ['road', 'dotted']) },
  trees: { needs: ['trees', 'terrain'], draw: drawTrees },
  markers: { needs: ['markers', 'paths'], draw: drawMarkers },
  labels: { needs: ['labels'], draw: (state, ink) => state.labels.map((label) => drawLabel(label, ink)).join('') },
};

/** The size of the drawing in units, margin and all. */
export const extent = ({ width, height }) => [width * S + 2 * MARGIN, height * S + 2 * MARGIN];

/** The map as SVG text. `name` keeps its ids apart from those of other maps on the same page. */
export function toSvg(state, { fore, back, name = 'world', hasGrid = true }) {
  const [across, down] = extent(state);
  const [w, h] = [state.width * S, state.height * S];
  const layers = Object.entries(LAYERS).map(([layer, { draw }]) => `<g data-layer="${layer}">${draw({ ...state, hasGrid }, { fore, back, name })}</g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MARGIN} ${-MARGIN} ${across} ${down}" width="${across}" height="${down}">`
    + `<rect x="${-MARGIN}" y="${-MARGIN}" width="${across}" height="${down}" fill="${back}"/>`
    + `<clipPath id="${name}-edge"><path d="M0 0H${w}V${h}H0z"/></clipPath><g clip-path="url(#${name}-edge)">${layers}</g>`
    + `<path fill="none" stroke="${fore}" stroke-width="2" d="M0 0H${w}V${h}H0z"/></svg>`;
}
