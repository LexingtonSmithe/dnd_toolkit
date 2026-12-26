// The rules of a world map: its terrain, and what each tool does to it. Nothing here draws anything or needs a page.
// Every change gives a new map, and gives the same one back if there was nothing to change.
import { scatter } from '../map/maps/map-lines.js';

/** Each terrain, with its letter in a file and the tree that grows on it, if any does. */
export const TERRAINS = {
  grass: { letter: 'g', tree: 'oak' },
  plains: { letter: 'p', tree: 'acacia' },
  swamp: { letter: 's', tree: 'dead' },
  desert: { letter: 'd', tree: 'cactus' },
  ocean: { letter: 'o' },
  tundra: { letter: 't', tree: 'pine' },
};
export const LETTERS = Object.fromEntries(Object.entries(TERRAINS).map(([name, { letter }]) => [letter, name]));
/** Hills, mountains and volcanoes stand on any land, and `across` and `down` are how far apart they are when scattered, in squares. */
export const PEAKS = { hill: { across: 4.6, down: 2.8 }, mountain: { across: 4.4, down: 2.9 }, volcano: { across: 5, down: 4.2 } };
/** Letters that were terrain in older files, when hills and mountains were painted. */
export const OLD_PEAKS = { h: 'hill', m: 'mountain' };
/** How many squares across each brush is. */
export const BRUSHES = { small: 1, medium: 5, large: 11 };
export const PATHS = ['river', 'road', 'dotted'];
/** Points of interest, which are part of the land and have it cleared for them. */
export const PLACES = ['farm', 'church', 'village', 'city', 'castle', 'tower', 'dock', 'bridge', 'ruins', 'cave', 'stones', 'camp', 'temple', 'lighthouse'];
/** Symbols to mark a map with, which go on top of whatever is there. */
export const MARKERS = ['arrow', 'skull', 'x', 'fire', 'mushroom', 'dragon', 'anchor', 'flag', 'swords', 'pickaxes', 'question mark', 'number'];
/** The ways an arrow can point, and how far each is turned from north, in degrees. */
export const DIRECTIONS = Object.fromEntries(['north', 'north east', 'east', 'south east', 'south', 'south west', 'west', 'north west'].map((name, i) => [name, i * 45]));
/** What a label can name, with the size of its letters, in squares, and about how wide each one is as a part of that. */
export const LABELS = { town: { size: 2.2, wide: 0.55 }, sea: { size: 2.8, wide: 0.7 }, region: { size: 3, wide: 0.95 } };
export const LABEL_MOST = 40; // characters
/** Where the scale bar and the key can go. */
export const CORNERS = ['bottom left', 'bottom right', 'top left', 'top right', 'none'];
/** How many miles across a square can be. A new map has the `usual`, which is a common size for a hex on a travel map. */
export const MILES = { usual: 6, least: 0.1, most: 1000 };
export const NO_SCALE = { miles: MILES.usual, corner: 'none' };
/** How many squares there can be between the lines of the grid, and how strong they can be, as a percentage. A new map has the `usual`. */
export const GRID = { size: { usual: 1, least: 1, most: 10 }, opacity: { usual: 35, least: 5, most: 100 } };
export const NO_GRID = { isShown: false, size: GRID.size.usual, opacity: GRID.opacity.usual };

const FINER = 4; // squares along each side of one on a battle map
/** In squares. `least` and `most` are for either side. */
export const SIZE = { width: 30 * FINER, height: 20 * FINER, least: 10 * FINER, most: 60 * FINER };
const APART = 2.2; // squares between scattered trees
const STEP = 1.5; // squares between the points of a path
const CLEAR = 1.4; // squares a river or road keeps clear of trees on each side
const CLEAR_PEAK = 1.7; // and of the middles of peaks

/** The size for a map that fills a space so many times wider than it is tall, with about as many squares as the usual size. */
export function sizeFor(shape) {
  const within = (n) => Math.max(SIZE.least, Math.min(SIZE.most, Math.round(n)));
  const height = within(Math.sqrt((SIZE.width * SIZE.height) / shape));
  return { width: within(height * shape), height };
}

/**
 * `terrain` has a letter for each square, in rows. `trees` are [x, y], and which kind each is comes from the terrain under it.
 * `peaks` are { kind, x, y } from the middle of their foot. `paths` are { kind, points } and `markers` are { kind, x, y }, with the `turn` of an arrow and the
 * `number` of a number, and are places as well as symbols. `labels` are { kind, text, x, y } from their middle. `scale`
 * is how many `miles` across a square is, and the `corner` that the bar for it is in. `key` is the corner that the key is in.
 * `grid` is whether the grid `isShown`, the `size` of its squares, in squares of the map, and its `opacity`. Places are in squares, from the top left corner of the map.
 */
export const blank = (width = SIZE.width, height = SIZE.height, terrain = 'ocean') => ({
  width, height, terrain: Array(height).fill(TERRAINS[terrain].letter.repeat(width)), trees: [], peaks: [], paths: [], markers: [], labels: [], scale: { ...NO_SCALE, corner: 'bottom left' }, key: 'bottom right', grid: NO_GRID,
});

const tidy = (n) => Math.round(n * 10) / 10;
export const isOn = ({ width, height }, [x, y]) => x >= 0 && y >= 0 && x < width && y < height;
export const terrainAt = (state, [x, y]) => LETTERS[state.terrain[Math.floor(y)]?.[Math.floor(x)]] ?? null;
/** The kind of tree that grows at a place, or null if none does. */
export const treeAt = (state, place) => TERRAINS[terrainAt(state, place)]?.tree ?? null;

const isLand = (state, place) => ![null, 'ocean'].includes(terrainAt(state, place));

// ---------- Brushes ----------

/** The middle of the square a brush is centred on, which is the one it is over. */
const middleOf = ([x, y]) => [Math.floor(x) + 0.5, Math.floor(y) + 0.5];

/** Every square on the map that a brush so many squares across covers on its way from one place to another. */
export function brushed({ width, height }, from, to, across) {
  const [[ax, ay], [bx, by]] = [middleOf(from), middleOf(to)];
  const reach = across / 2;
  const squares = [];
  for (let y = Math.max(0, Math.floor(Math.min(ay, by) - reach)); y < Math.min(height, Math.max(ay, by) + reach); y++) {
    for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - reach)); x < Math.min(width, Math.max(ax, bx) + reach); x++) {
      if (awayFrom([x + 0.5, y + 0.5], [ax, ay], [bx, by]) <= Math.max(reach, 0.71)) squares.push([x, y]);
    }
  }
  // The smallest brush would leave gaps at the corners of a slanting line if it only had the squares it is exactly over,
  // but a click with it is still one square.
  return across === 1 && ax === bx && ay === by ? squares.filter(([x, y]) => x + 0.5 === ax && y + 0.5 === ay) : squares;
}

const BAY = 3; // squares across a bay in a ragged edge
/** Luck from 0 to 1 that is much the same for squares that are close together, so that gaps join up. */
function sharedLuck(x, y, salt) {
  const [i, j] = [Math.floor(x / BAY), Math.floor(y / BAY)];
  const [across, down] = [x / BAY - i, y / BAY - j].map((n) => n * n * (3 - 2 * n));
  const row = (b) => scatter(i, b, salt) * (1 - across) + scatter(i + 1, b, salt) * across;
  // Blending brings everything towards the middle, so it is spread out again.
  return Math.max(0, Math.min(1, (row(j) * (1 - down) + row(j + 1) * down - 0.5) * 1.5 + 0.5));
}

/**
 * The squares of a brush that a rough one leaves paint on. `rough` goes from 0, which is all of them, to 1, which is a loose
 * scatter. First the edge gets bays in it, then the middle gets gaps, and then it all breaks up into squares. A square has the same luck all through a stroke, which is what
 * `stroke` is a number for, so that going slowly doesn't fill it in, but another stroke does.
 */
export function roughened(squares, from, to, across, rough, stroke) {
  if (!rough) return squares;
  const [a, b] = [middleOf(from), middleOf(to)];
  return squares.filter(([x, y]) => {
    const out = Math.min(1, awayFrom([x + 0.5, y + 0.5], a, b) / (across / 2));
    const middle = 0.5 * rough ** 3;
    const lost = middle + (0.9 * rough ** 0.7 - middle) * out ** 3;
    const alone = rough ** 3;
    return sharedLuck(x, y, 1000 + stroke) * (1 - alone) + scatter(x, y, 2000 + stroke) * alone >= lost;
  });
}

/** How far a place is from the nearest part of a straight line. */
export function awayFrom([px, py], [ax, ay], [bx, by]) {
  const [dx, dy] = [bx - ax, by - ay];
  const along = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - ax - dx * along, py - ay - dy * along);
}

const pieces = ({ points }) => points.slice(1).map((point, i) => [points[i], point]);
const offPath = (place, path) => Math.min(...pieces(path).map(([a, b]) => awayFrom(place, a, b)));

/** Paints squares. Trees and peaks go from wherever they can't be any more, and the rest of the trees become the kind for their new terrain. */
export function paint(state, squares, terrain) {
  const { letter, tree } = TERRAINS[terrain];
  const rows = new Map();
  for (const [x, y] of squares) {
    if (state.terrain[y][x] === letter) continue;
    if (!rows.has(y)) rows.set(y, [...state.terrain[y]]);
    rows.get(y)[x] = letter;
  }
  if (!rows.size) return state;
  const next = { ...state, terrain: state.terrain.map((row, y) => rows.get(y)?.join('') ?? row) };
  if (!tree) {
    next.trees = without(state.trees, (place) => !treeAt(next, place));
    next.peaks = without(state.peaks, ({ x, y }) => !isLand(next, [x, y]));
  }
  return next;
}

/** Paints everything of one terrain that is joined to a place, side by side. */
export function fill(state, [x, y], terrain) {
  if (!isOn(state, [x, y])) return state;
  const from = [Math.floor(x), Math.floor(y)];
  const letter = state.terrain[from[1]][from[0]];
  const found = [from];
  const isFound = new Uint8Array(state.width * state.height);
  isFound[from[1] * state.width + from[0]] = 1;
  for (const [a, b] of found) {
    for (const [c, d] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) {
      if (state.terrain[d]?.[c] !== letter || isFound[d * state.width + c]) continue;
      isFound[d * state.width + c] = 1;
      found.push([c, d]);
    }
  }
  return paint(state, found, terrain);
}

/** A list without some of it. It is the same list if none of it goes, so that it isn't drawn again. */
function without(list, goes) {
  const rest = list.filter((one) => !goes(one));
  return rest.length === list.length ? list : rest;
}

// ---------- Trees ----------

const isNear = (trees, [x, y], apart) => trees.some(([a, b]) => Math.hypot(a - x, b - y) < apart);

/** Plants one tree, wherever one can grow. */
export function plant(state, [x, y]) {
  if (!isOn(state, [x, y]) || !treeAt(state, [x, y])) return state;
  return { ...state, trees: [...state.trees, [tidy(x), tidy(y)].map((n, i) => Math.min(n, [state.width, state.height][i] - 0.1))] };
}

export const treeNear = (state, [x, y]) => state.trees.findLast(([a, b]) => Math.hypot(a - x, b - y) < 0.9) ?? null;
export const fell = (state, tree) => ({ ...state, trees: state.trees.filter((other) => other !== tree) });

/**
 * Scatters trees over squares, with a space between them. Going over the same squares again adds no more.
 * They stay off peaks, rivers, roads and places.
 */
export function scatterTrees(state, squares) {
  const added = [];
  const open = squares.filter((square) => treeAt(state, square));
  const paths = state.paths.filter(({ kind }) => kind !== 'dotted');
  for (const [x, y] of open.sort((a, b) => scatter(...a, 1) - scatter(...b, 1))) {
    const place = [tidy(x + 0.1 + scatter(x, y, 2) * 0.8), tidy(y + 0.1 + scatter(x, y, 3) * 0.8)];
    if (isNear(state.trees, place, APART) || isNear(added, place, APART) || state.peaks.some((peak) => isHidden(peak, place))) continue;
    if (state.markers.some((marker) => isPlace(marker) && Math.hypot(marker.x - place[0], marker.y - place[1]) < 3)) continue;
    if (paths.some((path) => offPath(place, path) < CLEAR)) continue;
    added.push(place);
  }
  return added.length ? { ...state, trees: [...state.trees, ...added] } : state;
}

// ---------- Hills and mountains ----------

/** Whether a tree would be behind a peak, or stand on it. */
const isHidden = (peak, [x, y]) => Math.abs(x - peak.x) < 1.9 && y > peak.y - 2.8 && y < peak.y + 0.8;
const middleOfPeak = ({ x, y }) => [x, y - 0.9];
const isInWay = (peak, marker) => isPlace(marker) && Math.hypot(marker.x - peak.x, marker.y - peak.y + 0.9) < 2.8;

function withPeaks(state, added) {
  return { ...state, peaks: [...state.peaks, ...added], trees: without(state.trees, (tree) => added.some((peak) => isHidden(peak, tree))) };
}

/** Puts one peak round a place on land. Any trees there make way for it. */
export function raise(state, kind, [x, y]) {
  // Its middle goes where it was put, unless that would leave its foot in the sea.
  const foot = [y + 0.9, y].map((low) => [tidy(x), tidy(low)]).find((place) => isLand(state, place));
  return foot ? withPeaks(state, [{ kind, x: foot[0], y: foot[1] }]) : state;
}

/** The peak at a place. The one in front counts if there are several. */
export const peakNear = (state, [x, y]) => state.peaks.filter((peak) => Math.abs(peak.x - x) < 1.5 && y > peak.y - 2.6 && y < peak.y + 0.3).sort((a, b) => b.y - a.y)[0] ?? null;

/** Takes a peak away, or makes it another kind. */
export const changePeak = (state, peak, kind) => ({
  ...state, peaks: peak.kind === kind ? state.peaks.filter((other) => other !== peak) : state.peaks.map((other) => (other === peak ? { ...peak, kind } : other)),
});

/** Scatters peaks of one kind over squares, close enough to make a range. Going over the same squares again adds no more. */
export function scatterPeaks(state, squares, kind) {
  const { across, down } = PEAKS[kind];
  const added = [];
  const isClose = (x, y) => (peak) => ((peak.x - x) / across) ** 2 + ((peak.y - y) / down) ** 2 < 1;
  const ways = state.paths.filter((path) => path.kind !== 'dotted');
  for (const [a, b] of squares.filter((square) => isLand(state, square)).sort((one, other) => scatter(...one, 20) - scatter(...other, 20))) {
    const [x, y] = [tidy(a + 0.2 + scatter(a, b, 38) * 0.6), tidy(b + 0.9)];
    const peak = { kind, x, y };
    if (state.peaks.some(isClose(x, y)) || added.some(isClose(x, y)) || state.markers.some((marker) => isInWay(peak, marker))) continue;
    if (ways.some((path) => offPath(middleOfPeak(peak), path) < CLEAR_PEAK)) continue;
    added.push(peak);
  }
  return added.length ? withPeaks(state, added) : state;
}

/** The terrain of an older map without its painted hills and mountains. The nearest other land takes their place. */
export function levelled(terrain) {
  const rows = terrain.map((row) => [...row]);
  const isPeak = (letter) => Object.hasOwn(OLD_PEAKS, letter ?? '');
  const found = rows.flatMap((row, y) => row.flatMap((letter, x) => (isPeak(letter) || letter === TERRAINS.ocean.letter ? [] : [[x, y]])));
  for (const [x, y] of found) {
    for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (!isPeak(rows[b]?.[a])) continue;
      rows[b][a] = rows[y][x];
      found.push([a, b]);
    }
  }
  return rows.map((row) => row.map((letter) => (isPeak(letter) ? TERRAINS.grass.letter : letter)).join(''));
}

// ---------- Paths ----------

/** A line as points that are evenly apart, which takes the shake out of it. */
export function evenly(line) {
  const points = [line[0]];
  let left = STEP;
  for (let i = 1; i < line.length; i++) {
    let from = line[i - 1];
    for (let far = Math.hypot(line[i][0] - from[0], line[i][1] - from[1]); far >= left; far = Math.hypot(line[i][0] - from[0], line[i][1] - from[1])) {
      from = [0, 1].map((n) => from[n] + ((line[i][n] - from[n]) * left) / far);
      points.push(from);
      left = STEP;
    }
    left -= Math.hypot(line[i][0] - from[0], line[i][1] - from[1]);
  }
  // The end is always where it was left, in place of a point that is nearly there.
  const end = line.at(-1);
  if (points.length > 1 && Math.hypot(points.at(-1)[0] - end[0], points.at(-1)[1] - end[1]) < STEP / 2) points.pop();
  return [...points, end].map((point) => point.map(tidy));
}

/** The nearest place on a path to join, if one is close, or else the place itself. */
function joining(state, place) {
  let best = { off: 1.5, at: place };
  for (const path of state.paths) {
    for (const [a, b] of pieces(path)) {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const along = dx || dy ? Math.max(0, Math.min(1, ((place[0] - a[0]) * dx + (place[1] - a[1]) * dy) / (dx * dx + dy * dy))) : 0;
      const at = [a[0] + dx * along, a[1] + dy * along];
      const off = Math.hypot(at[0] - place[0], at[1] - place[1]);
      if (off < best.off) best = { off, at };
    }
  }
  return best.at;
}

/** Lays a path along a line that was drawn. Its ends join any path they are close to, and trees and peaks make way for a river or road. */
export function lay(state, kind, line) {
  const inside = line.map(([x, y]) => [Math.max(0, Math.min(state.width, x)), Math.max(0, Math.min(state.height, y))]);
  const points = evenly([joining(state, inside[0]), ...inside.slice(1, -1), joining(state, inside.at(-1))]);
  const path = { kind, points };
  if (pieces(path).reduce((sum, [a, b]) => sum + Math.hypot(a[0] - b[0], a[1] - b[1]), 0) < 1) return state;
  const next = { ...state, paths: [...state.paths, path] };
  if (kind === 'dotted') return next;
  next.trees = without(state.trees, (tree) => offPath(tree, path) < CLEAR);
  next.peaks = without(state.peaks, (peak) => offPath(middleOfPeak(peak), path) < CLEAR_PEAK);
  return next;
}

export const pathNear = (state, place) => state.paths.findLast((path) => offPath(place, path) < 1) ?? null;

/** Takes a path away, or makes it another kind. */
export const changePath = (state, path, kind) => ({
  ...state, paths: path.kind === kind ? state.paths.filter((other) => other !== path) : state.paths.map((other) => (other === path ? { ...path, kind } : other)),
});

// ---------- Markers ----------

/** Markers go in the middle of a square. */
export const spotFor = ({ width, height }, [x, y]) => [Math.max(0, Math.min(width - 1, Math.floor(x))) + 0.5, Math.max(0, Math.min(height - 1, Math.floor(y))) + 0.5];
const isPlace = ({ kind }) => PLACES.includes(kind);
/** The marker at a place, out of those of some kinds. */
export const markerNear = (state, [x, y], kinds = PLACES) => state.markers.findLast((marker) => kinds.includes(marker.kind) && Math.max(Math.abs(marker.x - x), Math.abs(marker.y - y)) < 2) ?? null;

/** The first number that isn't on the map yet. */
function nextNumber({ markers }) {
  const used = new Set(markers.map(({ number }) => number));
  let number = 1;
  while (used.has(number)) number++;
  return number;
}

/** What a new marker of a kind has besides its place. `turn` is only for an arrow. */
const extrasFor = (state, kind, turn) => ({ ...(kind === 'arrow' && { turn }), ...(kind === 'number' && { number: nextNumber(state) }) });
/** A marker that isn't on the map yet. */
export function newMarker(state, kind, place, turn = 0) {
  const [x, y] = spotFor(state, place);
  return { kind, x, y, ...extrasFor(state, kind, turn) };
}

export function addMarker(state, kind, place, turn) {
  const marker = newMarker(state, kind, place, turn);
  const next = { ...state, markers: [...state.markers, marker] };
  if (!isPlace(marker)) return next;
  const { x, y } = marker;
  // Any trees and peaks there make way for a place.
  return { ...next, peaks: without(state.peaks, (peak) => isInWay(peak, marker)), trees: without(state.trees, (tree) => Math.hypot(tree[0] - x, tree[1] - y) < 2.5) };
}

const NAME_REACH = 5; // squares that a town's name can be from its marker
/** The names of towns that belong to a place, which are those that are close to it and no closer to another. */
const namesOf = (state, marker) => (isPlace(marker) ? state.labels : []).filter((label) => {
  const off = ({ x, y }) => Math.hypot(x - label.x, y - label.y);
  return label.kind === 'town' && off(marker) <= NAME_REACH && state.markers.every((other) => !isPlace(other) || off(other) >= off(marker));
});

/** Moves a marker, and its name with it. */
export function moveMarker(state, marker, place) {
  const [x, y] = spotFor(state, place);
  if (x === marker.x && y === marker.y) return state;
  const names = new Set(namesOf(state, marker));
  const moved = (n, by, most) => tidy(Math.max(0, Math.min(most, n + by)));
  return {
    ...state,
    markers: state.markers.map((other) => (other === marker ? { ...marker, x, y } : other)),
    labels: names.size ? state.labels.map((label) => (names.has(label) ? { ...label, x: moved(label.x, x - marker.x, state.width), y: moved(label.y, y - marker.y, state.height) } : label)) : state.labels,
  };
}

/** Takes a marker away, or makes it another kind, or turns it if it is an arrow that points another way. */
export function changeMarker(state, marker, kind, turn = 0) {
  if (marker.kind === kind && (kind !== 'arrow' || marker.turn === turn)) return { ...state, markers: state.markers.filter((other) => other !== marker) };
  const { x, y } = marker;
  return { ...state, markers: state.markers.map((other) => (other === marker ? { kind, x, y, ...extrasFor(state, kind, turn) } : other)) };
}

// ---------- Labels ----------

/** What can't be in a label, as it would stop the whole map from being drawn. */
export const UNDRAWABLE = /[\p{Cc}\p{Cs}\uFFFE\uFFFF]/gu;
/** A name as it was typed, without anything that can't be drawn. */
export const cleanName = (text) => text.replace(/\s+/g, ' ').replace(UNDRAWABLE, '').trim().slice(0, LABEL_MOST).trim();

/** Where a label goes. The name of a town goes under its place, if it is put on one. */
export function labelSpot(state, kind, [x, y]) {
  const marker = kind === 'town' ? markerNear(state, [x, y]) : null;
  const [a, b] = marker ? [marker.x, marker.y + 3.2] : [x, y];
  return [tidy(Math.max(0, Math.min(state.width, a))), tidy(Math.max(0, Math.min(state.height, b)))];
}

/** Adds a label, if there is anything in it. */
export function addLabel(state, kind, text, place) {
  const name = cleanName(text);
  const [x, y] = labelSpot(state, kind, place);
  return name ? { ...state, labels: [...state.labels, { kind, text: name, x, y }] } : state;
}

export function moveLabel(state, label, place) {
  const [x, y] = labelSpot(state, label.kind, place);
  return x === label.x && y === label.y ? state : { ...state, labels: state.labels.map((other) => (other === label ? { ...label, x, y } : other)) };
}

/** Takes a label away, or makes it another kind. */
export const changeLabel = (state, label, kind) => ({
  ...state, labels: label.kind === kind ? state.labels.filter((other) => other !== label) : state.labels.map((other) => (other === label ? { ...label, kind } : other)),
});

/** How far a label goes to each side of its middle, in squares. It is only about right, as that depends on the font. */
const halfOf = ({ kind, text }) => ([...text].length * LABELS[kind].size * LABELS[kind].wide) / 2;

// ---------- Settings ----------

/** Changes how many miles across a square is, or where the bar for it goes. */
export function changeScale(state, change) {
  const next = { ...state.scale, ...change };
  next.miles = Math.round(Math.max(MILES.least, Math.min(MILES.most, next.miles)) * 10) / 10;
  return next.miles === state.scale.miles && next.corner === state.scale.corner ? state : { ...state, scale: next };
}

/** Changes where the key goes. */
export const moveKey = (state, key) => (key === state.key ? state : { ...state, key });

/** Shows or hides the grid, or changes the size of its squares or how strong it is. */
export function changeGrid(state, change) {
  const next = { ...state.grid, ...change };
  for (const [key, { least, most }] of Object.entries(GRID)) next[key] = Math.max(least, Math.min(most, Math.round(next[key])));
  return Object.keys(next).every((key) => next[key] === state.grid[key]) ? state : { ...state, grid: next };
}

/** The parts of a line that are on a map of some size, cut off exactly at its edges. */
function clipped(points, size) {
  const parts = [[]];
  for (const [a, b] of pieces({ points })) {
    let [from, to] = [0, 1]; // how far along the piece the map starts and ends
    for (const n of [0, 1]) {
      const far = b[n] - a[n];
      if (!far && (a[n] < 0 || a[n] > size[n])) to = -1;
      if (!far) continue;
      const [enter, leave] = [-a[n] / far, (size[n] - a[n]) / far].sort((one, other) => one - other);
      [from, to] = [Math.max(from, enter), Math.min(to, leave)];
    }
    const at = (along) => [0, 1].map((n) => Math.max(0, Math.min(size[n], tidy(a[n] + (b[n] - a[n]) * along))));
    if (from >= to || (from > 0 && parts.at(-1).length)) parts.push([]);
    if (from >= to) continue;
    if (!parts.at(-1).length) parts.at(-1).push(at(from));
    parts.at(-1).push(at(to));
    if (to < 1) parts.push([]);
  }
  return parts.filter((part) => part.length > 1);
}

/** Makes the map another size, with what was in the middle still there. New squares are ocean, and what no longer fits is cut off. */
export function resize(state, width, height) {
  const size = [width, height].map((side) => Math.max(SIZE.least, Math.min(SIZE.most, Math.round(side))));
  if (size[0] === state.width && size[1] === state.height) return state;
  // Halves are rounded in the same way every time, so that going up one at a time is the same as all at once.
  const [right, down] = [state.width, state.height].map((was, n) => Math.floor(size[n] / 2) - Math.floor(was / 2));
  const next = {
    ...state, width: size[0], height: size[1],
    terrain: Array.from({ length: size[1] }, (_, y) => Array.from({ length: size[0] }, (_, x) => state.terrain[y - down]?.[x - right] ?? TERRAINS.ocean.letter).join('')),
  };
  const move = ([x, y]) => [tidy(x + right), tidy(y + down)];
  const moved = (things) => things.map((thing) => { const [x, y] = move([thing.x, thing.y]); return { ...thing, x, y }; }).filter(({ x, y }) => isOn(next, [x, y]));
  return {
    ...next, peaks: moved(state.peaks), markers: moved(state.markers), labels: moved(state.labels),
    trees: state.trees.map(move).filter((tree) => isOn(next, tree)),
    paths: state.paths.flatMap(({ kind, points }) => clipped(points.map(move), size).map((part) => ({ kind, points: part }))),
  };
}

/** The terrains that are on a map, in the order they are listed. The key names these. */
export const terrainsOn = ({ terrain }) => Object.keys(TERRAINS).filter((name) => terrain.some((row) => row.includes(TERRAINS[name].letter)));

/** The longest round number of miles that fits in about a quarter of the map, and how many squares that is. */
export function barOf({ width, scale: { miles } }) {
  const most = Math.max(16, width / 4);
  let length = 0.1;
  for (let power = -1; power < 6; power++) for (const n of [1, 2, 5]) if ((n * 10 ** power) / miles <= most) length = n * 10 ** power;
  return { miles: tidy(length), squares: length / miles };
}

// ---------- Turning ----------

/** How far a marker is turned, in degrees. Only some of them are. */
export function turnOf(state, marker) {
  return marker.kind === 'arrow' ? marker.turn : marker.kind === 'bridge' ? bridgeTurn(state, marker) : marker.kind === 'dock' ? dockTurn(state, marker) : 0;
}

/** A dock starts from the side that has the most land and goes out over the water. */
function dockTurn(state, { x, y }) {
  const landTo = ([dx, dy]) => [1, 2, 3].flatMap((far) => [-1, 0, 1].map((side) => [x + dx * far + dy * side, y + dy * far + dx * side])).filter((place) => isLand(state, place)).length;
  const land = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(landTo);
  const more = land.map((n, i) => n - land[(i + 2) % 4]);
  return more.indexOf(Math.max(...more)) * 90;
}

/** How far a bridge is turned, in degrees. It goes along the road under it, or else across the river. */
export function bridgeTurn(state, { x, y }) {
  const under = (isRiver) => state.paths.filter(({ kind }) => (kind === 'river') === isRiver).flatMap(pieces)
    .map((piece) => ({ piece, off: awayFrom([x, y], ...piece) })).filter(({ off }) => off < 2).sort((a, b) => a.off - b.off)[0]?.piece;
  const slope = ([[ax, ay], [bx, by]]) => (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const [road, river] = [under(false), under(true)];
  return Math.round(road ? slope(road) : river ? slope(river) + 90 : 0) % 180;
}

// ---------- Erasing ----------

/** Rubs out whatever stands on the terrain, on the way from one place to another. A path is only lost where it is rubbed. */
export function erase(state, from, to, across) {
  const [a, b] = [middleOf(from), middleOf(to)];
  const reach = Math.max(1, across / 2);
  const isRubbed = (place, more = 0) => awayFrom(place, a, b) < reach + more;
  const paths = state.paths.flatMap((path) => {
    const kept = [[]];
    pieces(path).forEach(([start, end]) => {
      const middle = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
      if ([start, middle, end].some((place) => isRubbed(place))) kept.push([]);
      else if (kept.at(-1).length) kept.at(-1).push(end);
      else kept.at(-1).push(start, end);
    });
    const parts = kept.filter((points) => points.length);
    return parts.length === 1 && parts[0].length === path.points.length ? [path] : parts.map((points) => ({ kind: path.kind, points }));
  });
  const trees = without(state.trees, (tree) => isRubbed(tree));
  const peaks = without(state.peaks, (peak) => isRubbed(middleOfPeak(peak), 0.5));
  const markers = without(state.markers, ({ x, y }) => isRubbed([x, y], 1));
  const labels = without(state.labels, (label) => {
    const half = halfOf(label);
    const steps = Math.ceil(half);
    return Array.from({ length: 2 * steps + 1 }, (_, i) => label.x + ((i - steps) * half) / steps).some((x) => isRubbed([x, label.y], 0.5));
  });
  const isSame = labels === state.labels && trees === state.trees && peaks === state.peaks && markers === state.markers && paths.length === state.paths.length && paths.every((path, i) => path === state.paths[i]);
  return isSame ? state : { ...state, trees, peaks, markers, paths, labels };
}
