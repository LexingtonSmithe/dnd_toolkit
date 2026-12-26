import assert from 'node:assert/strict';
import { test } from 'node:test';
import { marksOn, toSvg } from '../../public/world/draw.js';
import { MapFileError, readLink, readWorld, writeLink, writeWorld } from '../../public/world/world-file.js';
import { addLabel, addMarker, blank, bridgeTurn, brushed, BRUSHES, changeLabel, changeMarker, changePath, erase, evenly, LABELS, lay, markerNear, MARKERS, moveLabel, moveMarker, paint, pathNear, PATHS, plant, scatterTrees, SIZE, sizeFor, terrainAt, TERRAINS, treeAt } from '../../public/world/world.js';

const INK = { fore: '#000', back: '#fff' };
const spot = (state, place, size = 'large') => brushed(state, place, place, BRUSHES[size]);
const sound = (state) => assert.doesNotMatch(toSvg(state, INK), /NaN|undefined|Infinity|null|\$\{/);

/** A map with some of everything. */
function full() {
  let state = blank();
  Object.keys(TERRAINS).forEach((terrain, i) => { state = paint(state, brushed(state, [10 + i * 13, 10], [10 + i * 13, 70], 11), terrain); });
  state = scatterTrees(state, brushed(state, [5, 60], [115, 60], 11));
  PATHS.forEach((kind, i) => { state = lay(state, kind, [[5, 15 + i * 8], [60, 20 + i * 8], [110, 15 + i * 8]]); });
  MARKERS.forEach((kind, i) => { state = addMarker(state, kind, [10 + i * 12, 45]); });
  Object.keys(LABELS).forEach((kind, i) => { state = addLabel(state, kind, `<Tom & "Jo"> ${kind}`, [30 + i * 30, 30]); });
  return state;
}

test('its squares are a quarter of the size of those on a battle map', () => {
  assert.deepEqual([SIZE.width, SIZE.height], [120, 80]);
  for (const shape of [0.1, 0.5, 1.5, 3, 20]) for (const side of Object.values(sizeFor(shape))) assert.ok(side >= SIZE.least && side <= SIZE.most && Number.isInteger(side));
});

test('each brush covers more than the last, and none goes off the map', () => {
  const state = blank();
  const counts = Object.keys(BRUSHES).map((size) => spot(state, [50, 40], size).length);
  assert.equal(counts[0], 1);
  assert.ok(counts[0] < counts[1] && counts[1] < counts[2]);
  for (const place of [[0, 0], [119.9, 79.9], [-3, 85]]) for (const [x, y] of spot(state, place)) assert.ok(x >= 0 && y >= 0 && x < 120 && y < 80);
  // A quick drag with the smallest leaves no gaps.
  const line = new Set(brushed(state, [10, 10], [40, 27], 1).map(String));
  for (let i = 0; i <= 100; i++) assert.ok(line.has(`${Math.floor(10.5 + i * 0.3)},${Math.floor(10.5 + i * 0.17)}`));
});

test('trees are the kind for their terrain, and none grow on hills, mountains or ocean', () => {
  const kinds = { grass: 'oak', plains: 'acacia', swamp: 'dead', desert: 'cactus', tundra: 'pine', hills: null, mountains: null, ocean: null };
  for (const [terrain, kind] of Object.entries(kinds)) {
    const state = blank(120, 80, terrain);
    assert.equal(treeAt(state, [50, 40]), kind);
    assert.equal(plant(state, [50, 40]).trees.length, kind ? 1 : 0, terrain);
    assert.equal(scatterTrees(state, spot(state, [50, 40])).trees.length > 5, Boolean(kind), terrain);
  }
});

test('scattered trees have space between them, and going over them again adds none', () => {
  const state = scatterTrees(blank(120, 80, 'grass'), spot(blank(), [50, 40]));
  state.trees.forEach(([x, y], i) => state.trees.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(a - x, b - y) >= 2.2)));
  assert.equal(scatterTrees(state, spot(state, [50, 40])), state);
});

test('trees change with the terrain painted under them, or go', () => {
  const state = plant(blank(120, 80, 'grass'), [50.2, 40.3]);
  const desert = paint(state, spot(state, [50, 40]), 'desert');
  assert.equal(treeAt(desert, desert.trees[0]), 'cactus');
  assert.deepEqual(paint(state, spot(state, [50, 40]), 'mountains').trees, []);
  assert.equal(paint(state, spot(state, [50, 40]), 'grass'), state);
});

test('rivers and roads clear trees, join what they end near, and can be changed', () => {
  const wood = scatterTrees(blank(120, 80, 'grass'), brushed(blank(), [20, 40], [100, 40], 11));
  const state = lay(wood, 'river', [[10, 40], [110, 40]]);
  assert.ok(state.trees.length < wood.trees.length);
  assert.ok(state.trees.every(([, y]) => Math.abs(y - 40) >= 1.4));
  assert.equal(lay(wood, 'dotted', [[10, 40], [110, 40]]).trees, wood.trees);
  assert.deepEqual(lay(state, 'river', [[60, 20], [60, 39]]).paths[1].points.at(-1), [60, 40]);
  assert.equal(lay(state, 'road', [[60, 20], [60.2, 20]]), state);
  const path = pathNear(state, [50, 40.5]);
  assert.equal(changePath(state, path, 'road').paths[0].kind, 'road');
  assert.deepEqual(changePath(state, path, 'river').paths, []);
  assert.equal(pathNear(state, [50, 45]), null);
});

test('a line keeps its ends, with its points evenly apart', () => {
  const points = evenly([[0, 0], [0.4, 0], [0.8, 0.1], [9, 0], [9, 7.2]]);
  assert.deepEqual([points[0], points.at(-1)], [[0, 0], [9, 7.2]]);
  points.slice(1, -1).forEach(([x, y], i) => assert.ok(Math.hypot(x - points[i][0], y - points[i][1]) <= 1.7));
});

test('markers can be moved, changed and taken away', () => {
  const state = addMarker(blank(), 'village', [50.2, 40.8]);
  const marker = markerNear(state, [51, 41]);
  assert.deepEqual(marker, { kind: 'village', x: 50.5, y: 40.5 });
  assert.deepEqual(moveMarker(state, marker, [500, -5]).markers, [{ kind: 'village', x: 119.5, y: 0.5 }]);
  assert.equal(moveMarker(state, marker, [50.9, 40.1]), state);
  assert.equal(changeMarker(state, marker, 'city').markers[0].kind, 'city');
  assert.deepEqual(changeMarker(state, marker, 'village').markers, []);
});

test('labels can be moved, changed and taken away, and a town goes under its marker', () => {
  const state = addLabel(blank(), 'sea', '  The \n Cold\u0000  Sea ', [50.04, 40]);
  const [label] = state.labels;
  assert.deepEqual(label, { kind: 'sea', text: 'The Cold Sea', x: 50, y: 40 });
  assert.equal(addLabel(state, 'sea', ' \u0000 ', [5, 5]), state);
  assert.deepEqual(moveLabel(state, label, [500, -5]).labels, [{ ...label, x: 120, y: 0 }]);
  assert.equal(moveLabel(state, label, [50, 40]), state);
  assert.equal(changeLabel(state, label, 'region').labels[0].kind, 'region');
  assert.deepEqual(changeLabel(state, label, 'sea').labels, []);
  const town = addMarker(blank(), 'city', [20, 20]);
  const { x, y } = addLabel(town, 'town', 'Bree', [21, 20]).labels[0];
  assert.ok(x === 20.5 && y > 22);
  // Any part of it can be rubbed out, not only its middle.
  assert.deepEqual(erase(state, [57, 40], [57, 40], 1).labels, []);
  assert.equal(erase(state, [50, 50], [50, 50], 5), state);
});

test('maps from before there were labels still open', () => {
  const { labels: _labels, ...old } = JSON.parse(writeWorld(full()));
  assert.deepEqual(readWorld(JSON.stringify(old)).state.labels, []);
});

test('a bridge goes across a river, or along a road', () => {
  const river = lay(blank(), 'river', [[50, 10], [50, 70]]);
  assert.equal(Math.abs(bridgeTurn(river, { x: 50.5, y: 40.5 })) % 180, 0);
  const both = lay(river, 'road', [[20, 10], [80, 70]]);
  assert.equal(bridgeTurn(both, { x: 50.5, y: 40.5 }), 45);
  assert.equal(bridgeTurn(blank(), { x: 50.5, y: 40.5 }), 0);
});

test('erasing cuts a path, and leaves the terrain', () => {
  const state = addMarker(plant(lay(blank(120, 80, 'grass'), 'road', [[10, 40], [110, 40]]), [60, 41]), 'farm', [90, 40]);
  const next = erase(state, [60, 40], [60, 40], 5);
  assert.equal(next.paths.length, 2);
  assert.ok(next.paths[0].points.at(-1)[0] <= 58 && next.paths[1].points[0][0] >= 62);
  assert.deepEqual([next.trees, next.terrain, next.markers], [[], state.terrain, state.markers]);
  assert.deepEqual(erase(state, [90, 40], [90, 40], 1).markers, []);
  assert.equal(erase(state, [60, 10], [60, 10], 5), state);
});

test('even one square of a terrain has something drawn on it', () => {
  for (const terrain of Object.keys(TERRAINS)) {
    const around = blank(120, 80, terrain === 'grass' ? 'ocean' : 'grass');
    const state = paint(around, [[33, 21]], terrain);
    assert.equal(terrainAt(state, [33.5, 21.5]), terrain);
    assert.deepEqual(marksOn(state)[terrain], [[33, 21]]);
    sound(state);
  }
});

test('a map comes back from its file and its link just as it was', async () => {
  const state = full();
  sound(state);
  const text = writeWorld(state, { title: 'The Reach', hasGrid: false });
  assert.deepEqual(readWorld(text), { state, title: 'The Reach', hasGrid: false });
  assert.equal(await readLink(await writeLink(text)), text);
});

test('damaged files are refused', () => {
  const good = JSON.parse(writeWorld(full()));
  const damage = [
    { version: 2 }, { version: 0 }, { width: 10 }, { width: 121 }, { height: 1e9 }, { grid: 1 }, { title: 5 }, { terrain: good.terrain.slice(1) }, { terrain: good.terrain.map((row) => row.replace('g', 'x')) },
    { terrain: null }, { trees: [[1]] }, { trees: [[1, '2']] }, { trees: [[500, 2]] }, { trees: [[0.5, 0.5]] }, { trees: 'no' }, { paths: [null] }, { paths: [{ kind: 'canal', points: [[1, 1], [2, 2]] }] },
    { paths: [{ kind: 'river', points: [[1, 1]] }] }, { markers: [{ kind: '"><script>', x: 1, y: 1 }] }, { markers: [{ kind: 'farm', x: -1, y: 1 }] },
    ...[{ kind: 'constructor' }, { text: '' }, { text: 5 }, { text: 'a'.repeat(41) }, { text: 'a\u0000b' }, { x: 999 }].map((change) => ({ labels: [{ kind: 'sea', text: 'Sea', x: 1, y: 1, ...change }] })), { labels: [null] },
  ];
  for (const change of damage) assert.throws(() => readWorld(JSON.stringify({ ...good, ...change })), MapFileError, JSON.stringify(change).slice(0, 80));
  for (const text of ['', 'null', '[]', '{}', '{"format":"rapid-map"}']) assert.throws(() => readWorld(text), MapFileError);
});
