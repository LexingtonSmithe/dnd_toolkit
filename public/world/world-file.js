// A world map as a file, which is also how maps are kept in the browser and in links.
import { FILE_MOST, MapFileError, readLink, TITLE_MOST, writeLink } from '../map/toolbox/map-file.js';
import { cleanName, isOn, LABEL_MOST, LABELS, LETTERS, MARKERS, PATHS, SIZE, treeAt } from './world.js';

export { FILE_MOST, MapFileError, readLink, TITLE_MOST, writeLink };
const FORMAT = 'rapid-world';
const VERSION = 1;

/** The text of a file. `hasGrid` is whether its squares are shown. */
export function writeWorld({ width, height, terrain, trees, paths, markers, labels }, { title = '', hasGrid = true } = {}) {
  return JSON.stringify({ format: FORMAT, version: VERSION, ...(title && { title }), width, height, grid: hasGrid, terrain, trees, paths, markers, labels });
}

/** Checks the text of a file, which could have come from anywhere. Returns { state, title, hasGrid }, or throws a MapFileError. */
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

  const { title = '', width, height, grid = true, terrain, trees, paths, markers, labels = [] } = file; // the first maps had no labels
  const isNumber = (n, most) => typeof n === 'number' && n >= 0 && n <= most;
  const isPlace = (place) => Array.isArray(place) && place.length === 2 && isNumber(place[0], width) && isNumber(place[1], height);
  const isList = (list, most = width * height) => Array.isArray(list) && list.length <= most;
  check(typeof title === 'string' && title.length <= TITLE_MOST, 'title');
  check([width, height].every((size) => Number.isInteger(size) && size >= SIZE.least && size <= SIZE.most), 'size');
  check(typeof grid === 'boolean', 'grid');
  check(isList(terrain) && terrain.length === height && terrain.every((row) => typeof row === 'string' && row.length === width && [...row].every((letter) => Object.hasOwn(LETTERS, letter))), 'terrain');
  const state = { width, height, terrain: [...terrain] };
  check(isList(trees) && trees.every((tree) => isPlace(tree) && isOn(state, tree) && treeAt(state, tree)), 'trees');
  check(isList(paths) && paths.every((path) => PATHS.includes(path?.kind) && isList(path.points) && path.points.length > 1 && path.points.every(isPlace)), 'paths');
  check(isList(markers) && markers.every((marker) => MARKERS.includes(marker?.kind) && isPlace([marker.x, marker.y])), 'markers');
  check(isList(labels) && labels.every((label) => typeof label?.kind === 'string' && Object.hasOwn(LABELS, label.kind) && isPlace([label.x, label.y])
    && typeof label.text === 'string' && label.text !== '' && label.text.length <= LABEL_MOST && cleanName(label.text) === label.text), 'labels');
  Object.assign(state, {
    trees: trees.map(([x, y]) => [x, y]),
    paths: paths.map(({ kind, points }) => ({ kind, points: points.map(([x, y]) => [x, y]) })),
    markers: markers.map(({ kind, x, y }) => ({ kind, x, y })),
    labels: labels.map(({ kind, text, x, y }) => ({ kind, text, x, y })),
  });
  return { state, title: title.replace(/\s+/g, ' ').trim(), hasGrid: grid };
}
