// A world map as a file, which is also how maps are kept in the browser and in links.
import { FILE_MOST, MapFileError, readLink, TITLE_MOST, writeLink } from '../map/toolbox/map-file.js';
import { cleanName, CORNERS, DIRECTIONS, GRID, isOn, LABEL_MOST, LABELS, LETTERS, levelled, MARKERS, MILES, NO_GRID, NO_SCALE, OLD_PEAKS, PATHS, PEAKS, PLACES, scatterPeaks, SIZE, terrainAt, treeAt } from './world.js';

export { FILE_MOST, MapFileError, readLink, TITLE_MOST, writeLink };
const FORMAT = 'rapid-world';
const VERSION = 1;

/** The text of a file. */
export function writeWorld({ width, height, terrain, trees, peaks, paths, markers, labels, scale, key, grid }, { title = '' } = {}) {
  return JSON.stringify({ format: FORMAT, version: VERSION, ...(title && { title }), width, height, grid, terrain, trees, peaks, paths, markers, labels, scale, key });
}

/** Checks the text of a file, which could have come from anywhere. Returns { state, title }, or throws a MapFileError. */
export function readWorld(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    file = null;
  }
  if (file?.format === 'rapid-map') throw new MapFileError('That is a battle map. Open it in the map maker.');
  if (file?.format !== FORMAT) throw new MapFileError('That isn’t a world map file.');
  if (Number.isInteger(file.version) && file.version > VERSION) throw new MapFileError('That map file is from a newer version of this page.');
  const check = (ok, what) => { if (!ok) throw new MapFileError(`That map file is damaged (${what}).`); };
  check(file.version === VERSION, 'version');

  const { title = '', width, height, grid = true, terrain, trees, peaks = [], paths, markers, labels = [], scale = NO_SCALE, key = 'none' } = file; // the first maps had no peaks, labels, scale or key
  const isNumber = (n, most) => typeof n === 'number' && n >= 0 && n <= most;
  const isPlace = (place) => Array.isArray(place) && place.length === 2 && isNumber(place[0], width) && isNumber(place[1], height);
  const isList = (list, most = width * height) => Array.isArray(list) && list.length <= most;
  check(typeof title === 'string' && title.length <= TITLE_MOST, 'title');
  check([width, height].every((size) => Number.isInteger(size) && size >= SIZE.least && size <= SIZE.most), 'size');
  // It was only whether the grid is shown, at first.
  const lines = typeof grid === 'boolean' ? { ...NO_GRID, isShown: grid } : grid;
  check(typeof lines?.isShown === 'boolean' && Object.entries(GRID).every(([name, { least, most }]) => Number.isInteger(lines[name]) && lines[name] >= least && lines[name] <= most), 'grid');
  check(isList(terrain) && terrain.length === height && terrain.every((row) => typeof row === 'string' && row.length === width && [...row].every((letter) => Object.hasOwn(LETTERS, letter) || Object.hasOwn(OLD_PEAKS, letter))), 'terrain');
  const state = { width, height, terrain: levelled(terrain) };
  check(isList(trees) && trees.every((tree) => isPlace(tree) && isOn(state, tree) && treeAt(state, tree)), 'trees');
  check(isList(peaks) && peaks.every((peak) => typeof peak?.kind === 'string' && Object.hasOwn(PEAKS, peak.kind) && isPlace([peak.x, peak.y]) && ![null, 'ocean'].includes(terrainAt(state, [peak.x, peak.y]))), 'peaks');
  check(isList(paths) && paths.every((path) => PATHS.includes(path?.kind) && isList(path.points) && path.points.length > 1 && path.points.every(isPlace)), 'paths');
  check(isList(markers) && markers.every((marker) => (PLACES.includes(marker?.kind) || MARKERS.includes(marker?.kind)) && isPlace([marker.x, marker.y])
    && (marker.kind !== 'arrow' || Object.values(DIRECTIONS).includes(marker.turn))
    && (marker.kind !== 'number' || (Number.isInteger(marker.number) && marker.number > 0 && isNumber(marker.number, width * height)))), 'markers');
  check(isList(labels) && labels.every((label) => typeof label?.kind === 'string' && Object.hasOwn(LABELS, label.kind) && isPlace([label.x, label.y])
    && typeof label.text === 'string' && label.text !== '' && label.text.length <= LABEL_MOST && cleanName(label.text) === label.text), 'labels');
  check(CORNERS.includes(scale?.corner) && isNumber(scale.miles, MILES.most) && scale.miles >= MILES.least, 'scale');
  check(CORNERS.includes(key), 'key');
  Object.assign(state, {
    key,
    grid: { isShown: lines.isShown, size: lines.size, opacity: lines.opacity },
    scale: { miles: scale.miles, corner: scale.corner },
    trees: trees.map(([x, y]) => [x, y]),
    peaks: peaks.map(({ kind, x, y }) => ({ kind, x, y })),
    paths: paths.map(({ kind, points }) => ({ kind, points: points.map(([x, y]) => [x, y]) })),
    markers: markers.map(({ kind, x, y, turn, number }) => ({ kind, x, y, ...(kind === 'arrow' && { turn }), ...(kind === 'number' && { number }) })),
    labels: labels.map(({ kind, text, x, y }) => ({ kind, text, x, y })),
  });
  // Hills and mountains that were painted are now scattered where they were.
  const painted = (letter) => terrain.flatMap((row, y) => [...row].flatMap((one, x) => (one === letter ? [[x, y]] : [])));
  const now = Object.entries(OLD_PEAKS).reduce((map, [letter, kind]) => scatterPeaks(map, painted(letter), kind), state);
  return { state: now, title: title.replace(/\s+/g, ' ').trim() };
}
