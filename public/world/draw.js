// Draws a world map as SVG text, in two colours. Nothing here depends on a stylesheet, so pictures look the same as the page.
import { outlines, scatter } from '../map/maps/map-lines.js';
import { barOf, LABELS, PLACES, TERRAINS, terrainsOn, treeAt, turnOf } from './world.js';

export const S = 5; // units to a square, a quarter of one on a battle map
export const MARGIN = 8; // units round the map
const round = (n) => Math.round(n * 10) / 10;

// ---------- Terrain ----------

/**
 * What fills each terrain: a tile of simple strokes that repeats, and how thick they are. They differ in tone as well as
 * in direction, so that they can be told apart when they are too small to make out. Tundra is bare, and the ocean has waves.
 * Each tile is a whole number of squares, with its strokes in the middle of them, so that they line up with the grid.
 */
export const FILLS = {
  grass: { tile: [10, 10], width: 0.6, d: 'M2.5 1.2v2.6M7.5 6.2v2.6' },
  plains: { tile: [20, 10], width: 0.6, d: 'M.6 3.2L4.4 1.8M10.6 8.2L14.4 6.8' },
  swamp: { tile: [20, 20], width: 0.7, d: 'M1 2.5q2-.45 4 0t4 0M11 12.5q2-.45 4 0t4 0' },
  desert: { tile: [5, 5], width: 0.9, d: 'M1.25 1.25h0M3.75 3.75h0' },
};

const WAVES = 2 * S; // units between one wave and the next, each along the middle of a row of squares
/** Waves right across the map, like the water on a battle map but further apart. Whoever draws them trims them to the coast. */
let waves = { size: '', d: '' };
function wavesOver(wide, high) {
  const size = `${wide},${high}`;
  if (waves.size === size) return waves.d;
  let d = '';
  for (let y = S / 2; y < high; y += WAVES) {
    // Some stretches are calmer than others, but none leaves its row. It takes 4 squares to rise and fall, half of that out of step with the next.
    for (let x = 0; x <= wide; x += 1.25) d += `${x ? 'L' : 'M'}${round(x)} ${round(y + (1.3 + 0.6 * Math.sin(x / 27 - y / 21)) * Math.sin(((x + y) * Math.PI) / (2 * S)))}`;
  }
  waves = { size, d };
  return d;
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

/** Lines between the squares, or round so many of them. The fainter they are, the bigger the gaps where they would cross, and at full strength there are none. */
function drawGrid({ width, height, grid: { isShown, size, opacity } }, { fore }) {
  if (!isShown) return '';
  const gap = round(1.5 * (1 - opacity / 100) * Math.sqrt(size)); // on each side of a crossing
  const lines = (side) => Array.from({ length: Math.ceil(side / size) - 1 }, (_, i) => (i + 1) * size * S);
  const d = lines(height).map((y) => `M0 ${y}H${width * S}`).join('') + lines(width).map((x) => `M${x} 0V${height * S}`).join('');
  const dashes = gap ? ` stroke-dasharray="${round(size * S - 2 * gap)} ${2 * gap}" stroke-dashoffset="${-gap}"` : '';
  return `<path fill="none" stroke="${fore}" stroke-opacity="${opacity / 100}" stroke-width="${round(0.3 + 0.1 * Math.min(4, size))}"${dashes} d="${d}"/>`;
}

/** The terrain, with the rivers, which run under the sea and so end at the coast. */
function drawTerrain(state, { fore, back, name }) {
  const { width, height, terrain } = state;
  const within = (n, most) => Math.max(0, Math.min(most - 1, n));
  // The terrain goes on past the edges, so that there is no coast along them.
  const past = 3;
  const region = (letter) => outlines(width + 2 * past, height + 2 * past, (x, y) => x >= 0 && y >= 0 && x < width + 2 * past && y < height + 2 * past
    && terrain[within(y - past, height)][within(x - past, width)] === letter)
    .map((loop) => smoothLoop(loop.map(([x, y]) => [x - past, y - past]))).join('');
  const line = (d, size) => `<path fill="none" stroke="${fore}" stroke-width="${size}" stroke-linejoin="round" d="${d}"/>`;
  const land = Object.keys(TERRAINS).filter((kind) => kind !== 'ocean').map((kind) => [kind, region(TERRAINS[kind].letter)]).filter(([, d]) => d);
  const tiles = land.filter(([kind]) => FILLS[kind]).map(([kind]) => {
    const { tile: [w, h], width: size, d } = FILLS[kind];
    return `<pattern id="${name}-${kind}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><path fill="none" stroke="${fore}" stroke-width="${size}" stroke-linecap="round" d="${d}"/></pattern>`;
  }).join('');
  const filled = (kind, d) => (FILLS[kind] ? `<path fill="url(#${name}-${kind})" fill-rule="evenodd" d="${d}"/>` : '');
  const sea = region(TERRAINS.ocean.letter);
  // The waves stop just short of the coast, which keeps it clear.
  const water = sea && `<clipPath id="${name}-sea"><path clip-rule="evenodd" d="${sea}"/></clipPath><path fill="${back}" fill-rule="evenodd" d="${sea}"/>`
    + `<g clip-path="url(#${name}-sea)">${line(wavesOver(width * S, height * S), 0.5)}<path fill="none" stroke="${back}" stroke-width="6" d="${sea}"/></g>${line(sea, 1.8)}`;
  return tiles + land.map(([kind, d]) => filled(kind, d)).join('') + land.map(([, d]) => line(d, 0.8)).join('') + drawPaths(state, { fore, back }, ['river'])
    + water;
}

// ---------- Trees ----------

/** Each tree, as path data round its middle: what is filled in, from back to front, then what is only lines, then what is solid. */
const TREES = {
  oak: [['M-1 5.6V1H1V5.6z', 'M-2.6 2.3A2.2 2.2 0 0 1-4.1-1.3A2.3 2.3 0 0 1-1.9-4.2A2.3 2.3 0 0 1 1.9-4.2A2.3 2.3 0 0 1 4.1-1.3A2.2 2.2 0 0 1 2.6 2.3A3.6 3.6 0 0 1-2.6 2.3z'], '', ''],
  acacia: [['M-5.4-1.4Q-4.6-4.6 0-4.6T5.4-1.4Q2.6-.4 0-1T-5.4-1.4z'], 'M0 5V2L-2.6-.9M0 2L2.6-.9', ''],
  dead: [[], '', 'M-1 5.6L-.6 2.6L-.9 1L-2-.2L-4.6 .4L-2.9-.9L-5.7-2.4L-2.4-1.7L-3.1-5L-1.5-1.7L-.1-.3L.5-1.7L.3-6L1.4-2.6L3.8-5.6L2.3-2.1L5.8-2.6L2.2-1L1.2 .8L1.1 2.6L1.7 5.6z'],
  cactus: [['M-1.1 5V1.4H-2.4Q-3.8 1.4-3.8 0V-2H-2.4V-.1H-1.1V-3.6Q-1.1-4.8 0-4.8T1.1-3.6V.9H2.4V-1.2H3.8V1Q3.8 2.4 2.4 2.4H1.1V5z'], '', ''],
  pine: [['M-.7 5V3H.7V5zM0-5.6L2.4-1.6H1.4L3.8 3H-3.8L-1.4-1.6H-2.4z'], '', ''],
};

function drawTree(kind, x, y, { fore, back }) {
  const [solid, lines, dark] = TREES[kind];
  const pen = (inside, colour, size, d) => (d ? `<path fill="${inside}" stroke="${colour}" stroke-width="${size}" d="${d}"/>` : '');
  // The first is an edge that keeps it apart from the terrain.
  return `<g transform="translate(${round(x * S)} ${round(y * S)})" stroke-linecap="round" stroke-linejoin="round">${pen('none', back, 3.4, [...solid, lines, dark].join(''))}${pen('none', fore, 0.9, lines)}${solid.map((d) => pen(back, fore, 0.9, d)).join('')}${pen(fore, fore, 0.3, dark)}</g>`;
}

// ---------- Hills, mountains and volcanoes ----------

const sizeOfPeak = (chance) => [round(6 + chance(1) * 3), round(12 + chance(2) * 7), (chance(3) - 0.5) * 1.6];
const sizeOfVolcano = (chance) => [round(8 + chance(1) * 2), round(10 + chance(2) * 2)];
/** Each as path data from the middle of its foot, from a function for chances from 0 to 1, so that no two are the same. `shade` is drawn on top in a finer line. */
const SHAPES = {
  hill: { width: 1.4, mark: (chance) => { const [w, h] = [6 + chance(1) * 2.5, 9 + chance(2) * 4]; return `m${round(-w)} 0q${round(w)} ${round(-h * 1.5)} ${round(w * 2)} 0`; }, shade: () => 'm2.4 -4.2q2 1.4 2.8 3.4' },
  mountain: {
    width: 1.3,
    mark: (chance) => { const [w, h, lean] = sizeOfPeak(chance); return `m${-w} 0l${round(w * 0.55 + lean)} ${round(-h * 0.62)}l${round(w * 0.45 - lean)} ${round(-h * 0.38)}l${round(w * 0.35)} ${round(h * 0.3)}l${round(w * 0.65)} ${round(h * 0.7)}`; },
    // The side away from the light
    shade: (chance) => { const [w, h] = sizeOfPeak(chance); return `m0 ${-h}l${round(-w * 0.12)} ${round(h * 0.35)}l${round(w * 0.22)} ${round(h * 0.25)}l${round(-w * 0.1)} ${round(h * 0.25)}m${round(w * 0.42)} ${round(-h * 0.45)}l${round(-w * 0.12)} ${round(h * 0.42)}m${round(w * 0.36)} ${round(-h * 0.22)}l${round(-w * 0.1)} ${round(h * 0.22)}`; },
  },
  volcano: {
    width: 1.3,
    // A cone with a dip at the top, and a puff of smoke over it
    mark: (chance) => { const [w, h] = sizeOfVolcano(chance); return `m${-w} 0q${round(w * 0.55)} ${round(-h * 0.25)} ${round(w * 0.66)} ${-h}q${round(w * 0.34)} ${round(h * 0.18)} ${round(w * 0.68)} 0q${round(w * 0.11)} ${round(h * 0.75)} ${round(w * 0.66)} ${h}m${round(-w - 1.6)} ${round(-h - 1.8)}a1.7 1.7 0 0 1 .2-3.3a2.4 2.4 0 0 1 4.4-1a2.1 2.1 0 0 1 1 4.1q-2.8 .8-5.6 .2z`; },
    // Lava down the side
    shade: (chance) => { const [w, h] = sizeOfVolcano(chance); return `m${round(-w * 0.1)} ${round(-h * 0.88)}l${round(-w * 0.08)} ${round(h * 0.3)}l${round(w * 0.12)} ${round(h * 0.2)}m${round(w * 0.12)} ${round(-h * 0.5)}l${round(w * 0.04)} ${round(h * 0.42)}l${round(w * 0.1)} ${round(h * 0.2)}m${round(w * 0.08)} ${round(-h * 0.5)}l${round(w * 0.08)} ${round(h * 0.28)}`; },
  },
};

function drawPeak({ kind, x, y }, { fore, back }) {
  const { width, mark, shade } = SHAPES[kind];
  const chance = (salt) => scatter(Math.round(x * 10), Math.round(y * 10), 30 + salt);
  const at = `M${round(x * S)} ${round(y * S)}`;
  const pen = (inside, colour, size, d) => `<path fill="${inside}" stroke="${colour}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
  const outline = at + mark(chance);
  return pen(back, back, width + 2, outline) + pen(back, fore, width, outline) + pen('none', fore, 0.6, at + shade(chance));
}

/** Everything that stands on the land, from the back to the front, so that what is nearer is in front. */
const drawStanding = (state, ink) => [
  ...state.trees.map(([x, y]) => [y + 1, () => drawTree(treeAt(state, [x, y]), x, y, ink)]), // from its foot
  ...state.peaks.map((peak) => [peak.y, () => drawPeak(peak, ink)]),
].sort((a, b) => a[0] - b[0]).map(([, draw]) => draw()).join('');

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
  dock: [['M-1.6 2.6H9.6V8H-1.6z', 'M-7-9.6H-1.6V8H-7z'], 'M-7-6.6H-1.6M-7-3.6H-1.6M-7-.6H-1.6M-7 2.4H-1.6M-7 5.2H-1.6M1.4 2.6V8M4.2 2.6V8M7 2.6V8', 'M-7 -7.6a1 1 0 1 0 .01 0zM-1.6 -7.6a1 1 0 1 0 .01 0zM-7 -1.6a1 1 0 1 0 .01 0zM-7 7a1 1 0 1 0 .01 0zM1.4 7a1 1 0 1 0 .01 0zM9.6 7a1 1 0 1 0 .01 0zM9.6 1.6a1 1 0 1 0 .01 0z'],
  bridge: [['M-7-3H7V3H-7z'], 'M-9.6-5.4L-7-3H7L9.6-5.4M-9.6 5.4L-7 3H7L9.6 5.4M-4.2-3V3M-1.4-3V3M1.4-3V3M4.2-3V3', ''],
  ruins: [['M-9.4 7V-4.6L-8-6.4L-6.8-4.4L-5.4-7V7z', 'M-2 7V.4L-.6 2L.6-1L2 .8V7z', 'M5.4 7V-7H9.4V7z', 'M3-7V-9.8H8L9-8.4L10.8-9.8V-7z', 'M-11.4 9.4V7H11.4V9.4z'], 'M-7.4-2.4V5M7.4-5V5', ''],
  cave: [['M-11.4 8L-9.4 1.4L-5.8-1.6L-3.4-7L2-8.6L6-4.8L8.8-1L11.4 8z'], 'M-7.6 4.4L-6.2 1.6M6.4-1.6L7.8 1.8', 'M-4.6 8V3.4Q-4.4-2.2 0-2.6T4.8 3.4V8z'],
  stones: [['M-4.6 4V-6H-1.6V4z', 'M1.6 4V-6H4.6V4z', 'M-6-6V-9.2H6V-6z', 'M-11.6 7L-11-3.4L-8.4-4L-7.8 7z', 'M7.8 7L8.2-1.6L10.8-2.6L11.8 7z', 'M-3.4 8.6L-2.8 6.4H2.4L3.4 8.6z'], '', ''],
  // Half the size of the others, so its logs are plain lines
  camp: [['M0 2.4Q-3.3 2.4-3.3-.2Q-3.3-1.5-2.5-2.7Q-2.3-1.7-1.6-1.5Q-1.7-3.6 .3-5.3Q.3-3.5 1.5-2.1Q2.2-2.5 2.2-3.4Q3.4-1.8 3.3-.2Q3.2 2.4 0 2.4z'], 'M-4.6 2.4L4.6 5M4.6 2.4L-4.6 5', 'M0 1.8Q-1.2 1.8-1.2 .7Q-1.1-.4 .1-1.6Q1.3-.4 1.2 .7Q1.1 1.8 0 1.8z'],
  temple: [['M-9 5.4V-3H9V5.4z', 'M-10.8-3L0-9.8L10.8-3z', 'M-11.2 8V5.4H11.2V8z'], '', 'M-6.2-3H-4V5.4H-6.2zM-1.1-3H1.1V5.4H-1.1zM4-3H6.2V5.4H4z'],
  lighthouse: [['M-3.6 9L-2.4-3.4H2.4L3.6 9z', 'M-1.9-5V-8.2H1.9V-5z', 'M-3.8-3.4V-5H3.8V-3.4z'], '', 'M-2.8-8.2L0-11.2L2.8-8.2zM-2.6-1H2.6L2.9 2H-2.9zM-3.2 5H3.2L3.6 9H-3.6z'],
  arrow: [[], '', 'M0-10L6.4-2.4H2.4V9H-2.4V-2.4H-6.4z'],
  skull: [['M-7.4-2A7.4 7 0 0 1 7.4-2Q7.4 2.4 4.2 3.6V7.8H-4.2V3.6Q-7.4 2.4-7.4-2z'], 'M-1.4 5.4V7.8M1.4 5.4V7.8', 'M-3.2 -3a2 2 0 1 0 .01 0zM3.2 -3a2 2 0 1 0 .01 0zM0 1.4L1.3 3.6H-1.3z'],
  x: [[], '', 'M-7.4-5L-5-7.4L0-2.4L5-7.4L7.4-5L2.4 0L7.4 5L5 7.4L0 2.4L-5 7.4L-7.4 5L-2.4 0z'],
  fire: [['M0 8.4Q-6.8 8.4-6.8 2.2Q-6.8-2-3.2-5Q-3.2-2.6-1.6-1.8Q-2.2-7.4 2.4-10.4Q2-6.2 4.8-3.4Q7-1 6.8 2.6Q6.4 8.4 0 8.4z'], '', 'M0 8.4Q-3.4 8.4-3.4 5Q-3.2 2 0-.6Q3.6 2.2 3.4 5Q3.4 8.4 0 8.4z'],
  mushroom: [['M-2.4 0Q-1.6 4-3 8H3Q1.6 4 2.4 0z', 'M-8.6 0Q-8.2-8.6 0-8.6T8.6 0Q4 1.6 0 1.6T-8.6 0z'], '', 'M-4.2 -4a1.4 1.4 0 1 0 .01 0zM0.6 -6.7a1.5 1.5 0 1 0 .01 0zM4.6 -3.4a1.2 1.2 0 1 0 .01 0z'],
  // Walking to the left with a paw up, like the one on the flag of Wales
  dragon: [[], '', 'M-5.2-3.2L-4.8-3.2L-4.3-3.3L-3.7-3.4L-3.1-3.4L-2.3-3.3L-1.4-3L-.4-2.8L.5-2.6L1.2-2.5L1.9-2.4L2.7-2.3L3.5-2.2L4.4-2L5.3-1.8L6-1.5L6.6-1.4L6.2 .8L5.7 .8L4.9 .8L4.1 .8L3.3 .8L2.7 .9L2 1L1.2 1.1L.3 1.2L-.7 1.3L-1.7 1.4L-2.8 1.4L-3.7 1.4L-4.5 1.2L-5.2 .9L-5.6 .6L-6 .4zM-5.8 .2L-6.1-.4L-6.6-1.3L-7.2-2.4L-7.6-3.5L-7.9-4.5L-8-5.3L-8-5.9L-8.1-6.3L-8.3-6.7L-8.5-7.2L-8.8-7.6L-9-7.9L-7-9.3L-6.8-9L-6.5-8.5L-6.1-8L-5.7-7.3L-5.4-6.5L-5.2-5.8L-5-5.3L-4.8-4.9L-4.3-4.4L-3.5-3.7L-2.7-3.1L-2.2-2.6zM-6.4-6.8L-8.8-6.2L-12-5.9L-12.4-6.7L-10-7.8L-13.1-8L-13.4-8.9L-11.6-9.6L-10.4-9.8L-8-10.2L-6.6-8.8zM-9.2-9.6L-8.3-10.2L-7.3-11L-6.3-11.7L-5.2-12.6L-5.5-11.3L-5.8-10.2L-6.4-9L-7-8zM-3.7 1L-4.3 1.3L-5.4 1.8L-6.5 2.2L-7.8 2.4L-8.9 1.9L-9.5 1.2L-9.9 .5L-10.2 .1L-10.4-.2L-10.7-.4L-10.9-.6L-11.1-.8L-10.1-1.8L-10-1.7L-9.7-1.5L-9.4-1.2L-9-.9L-8.6-.4L-8.2 .2L-7.8 .4L-7.8 .4L-7.5 .1L-6.8-.5L-6.1-1.3L-5.5-1.8zM-10-.7L-12.8-.4L-11.2-1.5L-13-2.5L-10.8-2.5L-11-4L-9.5-1.7zM-1.2-.1L-1.3 .6L-1.3 1.5L-1.4 2.6L-1.6 3.6L-1.7 4.6L-2 5.6L-2.2 6.5L-2.4 7.1L-2.4 7.5L-2.4 7.7L-2.4 7.8L-2.4 8L-3.8 8.1L-3.9 8L-3.9 7.8L-3.9 7.4L-3.8 6.9L-3.8 6.2L-3.7 5.3L-3.6 4.4L-3.6 3.6L-3.9 2.8L-4.2 1.9L-4.5 1.1L-4.8 .5zM-2.4 7.4L-2.3 8.8L-6.4 8.8L-5 7.9L-3.8 7.2zM7.2 1.1L6.8 1.6L6.2 2.3L5.7 2.9L5.4 3.1L5.4 3.2L5.8 3.7L6.5 4.4L7 5.2L7.1 6.2L6.9 7.1L6.6 7.8L6.5 8.3L5.1 7.8L5.3 7.4L5.5 6.7L5.6 6.1L5.6 5.8L5.3 5.5L4.7 5.1L3.8 4.6L3.2 3.5L3.2 2.1L3.5 .9L3.8 0L4-.7zM6.5 7.4L6.6 8.8L2.5 8.8L3.9 7.9L5.1 7.2zM7.9-.6L8.1 0L8.4 .7L8.7 1.5L9 2.1L9.4 2.6L10 3.1L10.7 3.7L11.3 4.6L11.4 5.6L11.3 6.7L11.1 7.6L11 8.2L9.6 7.9L9.7 7.3L9.9 6.4L10 5.6L9.9 5L9.7 4.8L9.1 4.4L8.4 4L7.6 3.5L6.9 2.8L6.2 2L5.7 1.4L5.3 1zM11 7.4L11.1 8.8L7 8.8L8.4 7.9L9.6 7.2zM4.8-2.1L5.4-1.9L6.3-1.7L7.2-1.4L8-1.3L8.8-1.3L9.6-1.3L10.3-1.4L10.8-1.5L11.2-1.8L11.5-2.2L11.8-2.7L11.9-3L11.9-3.3L11.6-3.8L11.3-4.4L11-5L11-5.8L11-6.5L11.1-7L11.1-7.4L12.1-7.4L12.1-7L12.1-6.4L12.1-5.8L12.2-5.4L12.4-4.9L12.7-4.4L13.1-3.8L13.3-3L13.1-2.2L12.8-1.4L12.3-.7L11.6-.1L10.8 .3L9.9 .6L8.9 .8L8 .9L7 1L5.9 .9L5 .9L4.4 .9zM11.6-6.9L9.9-6.6L11.6-10.4L13.5-6.6zM-3.4-2L-3-2.8L-2.5-3.8L-2-4.9L-1.7-6.1L-1.7-7.4L-1.9-8.9L-2.1-10.4L-2.3-11.7L-2.4-12.5L-2.5-13.2L-2.6-13.8L-2.7-14.1L-2.5-14.3L-2.2-13.9L-1.9-13.5L-1.4-12.9L-1.1-11.9L-.7-10.7L-.4-9.1L-.2-7.5L-.1-5.9L-.3-4.5L-.7-3.1L-1.1-1.9L-1.4-1.2zM-1.6-12.2L-.4-13L.9-13.5L2.2-13.9L3.6-14.1L5-14L6.4-13.8L6.2-13L6.3-12.2L6.7-11.6L7.3-11L8.2-10.4L9.4-10L8.5-9.4L7.9-8.8L7.6-8L7.4-7.2L7.6-6.2L8-5.2L7-5.1L6.1-4.8L5.2-4.2L4.5-3.4L3.9-2.3L3.4-1L-2.2-1L-.9-6zM-.3-11.2L7.5-9.6L7.7-10.4L-.3-11.6zM-.5-10.4L6.4-6L6.8-6.6L-.3-10.8zM-.6-9.5L2.8-3.4L3.4-3.8L-.2-9.7z'],
  anchor: [['M0-9a2 2 0 1 0 .01 0z'], '', 'M-.9-5.2H.9V-3.4H4.4V-1.8H.9V5.6Q4.6 5 5.6 1.8L4 2.4L7-1.6L8.6 3L7.4 2.4Q5.6 7.6 0 8.6Q-5.6 7.6-7.4 2.4L-8.6 3L-7-1.6L-4 2.4L-5.6 1.8Q-4.6 5-.9 5.6V-1.8H-4.4V-3.4H-.9z'],
  flag: [[], 'M-5 9V-10', 'M-5-10L8-6L-5-2z'],
  swords: [[], '', 'M-3.4 2L5.4 -6.8L8.1 -8.1L6.8 -5.4L-2 3.4L-.7 4.7L-1.8 5.8L-3.3 4.4L-6.2 7.4L-7.4 6.2L-4.4 3.3L-5.8 1.8L-4.7 0.7zM2 3.4L-6.8 -5.4L-8.1 -8.1L-5.4 -6.8L3.4 2L4.7 0.7L5.8 1.8L4.4 3.3L7.4 6.2L6.2 7.4L3.3 4.4L1.8 5.8L0.7 4.7z'],
  pickaxes: [[], '', 'M6.7 -8L8 -6.7L-7.1 8.4L-8.4 7.1zM0.4 -6.4Q8.2 -8.2 6.4 -.4Q5.4 -5.4 0.4 -6.4zM-8 -6.7L-6.7 -8L8.4 7.1L7.1 8.4zM-6.4 -.4Q-8.2 -8.2 -.4 -6.4Q-5.4 -5.4 -6.4 -.4z'],
  'question mark': [[], '', 'M-5-4.4Q-5-9.8 0-9.8T5-5Q5-2.4 2.8-.9Q1.5 0 1.5 1.4V2.4H-1.5V1Q-1.5-1.4 .6-2.9Q1.9-3.8 1.9-5Q1.9-7 0-7T-2-4.4zM0 4.1a1.9 1.9 0 1 0 .01 0z'],
  number: [['M0 -6.8a6.8 6.8 0 1 0 .01 0z'], '', ''],
};

/** A number, with smaller figures the more of them there are, so that they fit in its circle. */
const drawNumber = (number, fore) => {
  const size = [9.5, 8, 6][String(number).length - 1] ?? 4;
  return `<text y="${round(size * 0.36)}" fill="${fore}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="700">${number}</text>`;
};

/** A marker as SVG text, with a clear edge round it. `turn` is in degrees. */
export function drawMarker({ kind, x, y, number }, turn, { fore, back }) {
  const [solid, lines, dark] = LOOKS[kind];
  const pen = (colour, size) => `stroke="${colour}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round"`;
  const everything = [...solid, lines, dark].join('');
  return `<g transform="translate(${round(x * S)} ${round(y * S)})${turn ? ` rotate(${turn})` : ''}"><path fill="none" ${pen(back, 4)} d="${everything}"/>${solid.map((d) => `<path fill="${back}" ${pen(fore, 1.1)} d="${d}"/>`).join('')}${lines && `<path fill="none" ${pen(fore, 1)} d="${lines}"/>`}${dark && `<path fill="${fore}" d="${dark}"/>`}${kind === 'number' ? drawNumber(number, fore) : ''}</g>`;
}
/** Symbols go on top of places. */
const drawMarkers = (state, ink) => [...state.markers].sort((a, b) => PLACES.includes(b.kind) - PLACES.includes(a.kind) || a.y - b.y).map((marker) => drawMarker(marker, turnOf(state, marker), ink)).join('');

// ---------- Labels ----------

const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The lettering for each kind: towns upright, seas in italics and regions in spaced capitals, as on an old map. */
const LETTERING = { town: { weight: 700, space: 0 }, sea: { weight: 400, space: 1.6, more: 'font-style="italic" ' }, region: { weight: 700, space: 3.5, isCapitals: true } };

/** A label as SVG text, with a clear edge round its letters. */
export function drawLabel({ kind, text, x, y }, { fore, back }) {
  const { weight, space, more = '', isCapitals } = LETTERING[kind];
  const size = LABELS[kind].size * S;
  // The space after the last letter counts as part of the line, so it is moved over by half of one.
  return `<text x="${round(x * S + space / 2)}" y="${round(y * S + size * 0.33)}" fill="${fore}" stroke="${back}" stroke-width="4" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${size}" font-weight="${weight}" letter-spacing="${space}" ${more}>${escape(isCapitals ? text.toUpperCase() : text)}</text>`;
}

// ---------- Scale and key ----------

const GAP = 7; // from a box to the edge of the map, and to another box
const SCALE_HIGH = 22;
/** Where a box goes in a corner, as its top left. `past` is how far it is from its usual place, to clear another. */
const cornerAt = ({ width, height }, corner, wide, high, past = 0) => [
  corner.endsWith('left') ? GAP : width * S - GAP - wide,
  corner.startsWith('top') ? GAP + past : height * S - GAP - high - past,
];

/** The scale bar, in a box of its own in one corner. */
function drawScale(state, { fore, back }) {
  const { scale: { corner } } = state;
  if (corner === 'none') return '';
  const { miles, squares } = barOf(state);
  const text = `${miles.toLocaleString('en-GB')} ${miles === 1 ? 'mile' : 'miles'}`;
  const bar = squares * S;
  const [wide, high] = [Math.max(bar, text.length * 5) + 12, SCALE_HIGH];
  const [x, y] = cornerAt(state, corner, wide, high);
  const from = x + (wide - bar) / 2;
  const box = (a, b, w, h, inside, line) => `<rect x="${round(a)}" y="${round(b)}" width="${round(w)}" height="${round(h)}" fill="${inside}" stroke="${fore}" stroke-width="${line}"/>`;
  return box(x, y, wide, high, back, 1) + [0, 1, 2, 3].map((i) => box(from + (bar * i) / 4, y + 5, bar / 4, 3, i % 2 ? back : fore, 0.8)).join('')
    + `<text x="${round(x + wide / 2)}" y="${round(y + 17.5)}" fill="${fore}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="9">${text}</text>`;
}

/** The key: a patch of each terrain on the map, and its name. A map that is all one terrain needs none. */
function drawKey(state, { fore, back, name }) {
  const kinds = terrainsOn(state);
  if (state.key === 'none' || kinds.length < 2) return '';
  const [row, across, down] = [13, 20, 9];
  const [wide, high] = [across + 70, kinds.length * row + 5];
  const [x, y] = cornerAt(state, state.key, wide, high, state.key === state.scale.corner ? SCALE_HIGH + GAP : 0);
  // Each patch starts where its tile does, so that it always shows the same part of it.
  const patch = (kind, i) => `<g transform="translate(6 ${i * row + 4.5})"><path fill="${FILLS[kind] ? `url(#${name}-${kind})` : 'none'}" stroke="${fore}" stroke-width="0.8" d="M0 0H${across}V${down}H0z"/>`
    + (kind === 'ocean' ? `<path fill="none" stroke="${fore}" stroke-width="0.6" d="M0 3.2q2.5-2 5 0t5 0t5 0t5 0M0 7q2.5-2 5 0t5 0t5 0t5 0"/>` : '')
    + `<text x="${across + 6}" y="7.4" fill="${fore}" font-family="Georgia, 'Times New Roman', serif" font-size="9">${kind[0].toUpperCase()}${kind.slice(1)}</text></g>`;
  return `<g transform="translate(${round(x)} ${round(y)})"><path fill="${back}" stroke="${fore}" d="M0 0H${wide}V${high}H0z"/>${kinds.map(patch).join('')}</g>`;
}

// ---------- All of it ----------

/** What a map is made of, from the bottom up, and the parts of it that each depends on, so that a page only draws what has changed. */
export const LAYERS = {
  terrain: { needs: ['terrain', 'paths'], draw: drawTerrain },
  grid: { needs: ['grid'], draw: drawGrid },
  paths: { needs: ['paths'], draw: (state, ink) => drawPaths(state, ink, ['road', 'dotted']) },
  standing: { needs: ['trees', 'peaks', 'terrain'], draw: drawStanding },
  markers: { needs: ['markers', 'paths', 'terrain'], draw: drawMarkers },
  labels: { needs: ['labels'], draw: (state, ink) => state.labels.map((label) => drawLabel(label, ink)).join('') },
  scale: { needs: ['scale'], draw: drawScale },
  key: { needs: ['key', 'terrain', 'scale'], draw: drawKey },
};

/** The size of the drawing in units, margin and all. */
export const extent = ({ width, height }) => [width * S + 2 * MARGIN, height * S + 2 * MARGIN];

/** The map as SVG text. `name` keeps its ids apart from those of other maps on the same page. */
export function toSvg(state, { fore, back, name = 'world' }) {
  const [across, down] = extent(state);
  const [w, h] = [state.width * S, state.height * S];
  const layers = Object.entries(LAYERS).map(([layer, { draw }]) => `<g data-layer="${layer}">${draw(state, { fore, back, name })}</g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MARGIN} ${-MARGIN} ${across} ${down}" width="${across}" height="${down}">`
    + `<rect x="${-MARGIN}" y="${-MARGIN}" width="${across}" height="${down}" fill="${back}"/>`
    + `<clipPath id="${name}-edge"><path d="M0 0H${w}V${h}H0z"/></clipPath><g clip-path="url(#${name}-edge)">${layers}</g>`
    + `<path fill="none" stroke="${fore}" stroke-width="2" d="M0 0H${w}V${h}H0z"/></svg>`;
}
