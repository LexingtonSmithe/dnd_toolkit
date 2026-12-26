import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILLS, toSvg } from '../../public/world/draw.js';
import { MapFileError, readLink, readWorld, writeLink, writeWorld } from '../../public/world/world-file.js';
import { addLabel, addMarker, barOf, blank, bridgeTurn, brushed, BRUSHES, changeGrid, changeLabel, changeMarker, changePath, changePeak, changeScale, CORNERS, DIRECTIONS, erase, evenly, fill, GRID, LABELS, lay, markerNear, MARKERS, moveKey, moveLabel, moveMarker, paint, pathNear, PATHS, peakNear, PEAKS, PLACES, plant, raise, resize, roughened, scatterPeaks, scatterTrees, SIZE, sizeFor, terrainAt, TERRAINS, terrainsOn, treeAt, turnOf } from '../../public/world/world.js';

const INK = { fore: '#000', back: '#fff' };
const spot = (state, place, size = 'large') => brushed(state, place, place, BRUSHES[size]);
const sound = (state) => assert.doesNotMatch(toSvg(state, INK), /NaN|undefined|Infinity|null|\$\{/);

/** A map with some of everything. */
function full() {
  let state = blank();
  Object.keys(TERRAINS).forEach((terrain, i) => { state = paint(state, brushed(state, [10 + i * 16, 10], [10 + i * 16, 70], 11), terrain); });
  state = scatterTrees(state, brushed(state, [5, 60], [115, 60], 11));
  Object.keys(PEAKS).forEach((kind, i) => { state = scatterPeaks(state, brushed(state, [10 + i * 20, 32], [25 + i * 20, 32], 5), kind); });
  PATHS.forEach((kind, i) => { state = lay(state, kind, [[5, 15 + i * 8], [60, 20 + i * 8], [110, 15 + i * 8]]); });
  PLACES.forEach((kind, i) => { state = addMarker(state, kind, [5 + i * 10, 45]); });
  MARKERS.forEach((kind, i) => { state = addMarker(state, kind, [10 + i * 12, 55], 90); });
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

test('a rough brush leaves gaps, more of them the rougher it is and nearer its edge', () => {
  const state = blank();
  const [from, to] = [[20, 40], [100, 40]];
  const all = brushed(state, from, to, 11);
  const kept = (rough, stroke = 7) => roughened(all, from, to, 11, rough, stroke);
  assert.equal(kept(0), all);
  const counts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((rough) => kept(rough).length / all.length);
  counts.slice(1).forEach((count, i) => assert.ok(count < counts[i], `${counts}`));
  assert.ok(counts.at(-1) > 0.2 && counts.at(-1) < 0.5, `${counts}`);
  const share = (rough, isIn) => kept(rough).filter(isIn).length / all.filter(isIn).length;
  const [middle, edge] = [([, y]) => Math.abs(y - 40) <= 1, ([, y]) => Math.abs(y - 40) >= 5];
  assert.ok(share(0.3, middle) > 0.9 && share(0.3, edge) < 0.85);
  // Another pass has other gaps, but the same one never changes its mind.
  assert.deepEqual(kept(1), kept(1));
  assert.notDeepEqual(kept(1), kept(1, 8));
  // A click with either of the larger brushes still paints something.
  for (const across of [5, 11]) for (let stroke = 0; stroke < 300; stroke++) {
    const at = [60, 40];
    assert.ok(roughened(brushed(state, at, at, across), at, at, across, 1, stroke).length > 0, `${across} ${stroke}`);
  }
});

test('trees are the kind for their terrain, and none grow in the ocean', () => {
  const kinds = { grass: 'oak', plains: 'acacia', swamp: 'dead', desert: 'cactus', tundra: 'pine', ocean: null };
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
  assert.deepEqual(paint(state, spot(state, [50, 40]), 'ocean').trees, []);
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

test('markers go on top of anything, and leave it and its name alone', () => {
  let state = addMarker(raise(plant(blank(120, 80, 'grass'), [60, 40]), 'hill', [50, 40]), 'city', [20, 20]);
  state = addLabel(state, 'town', 'Ashford', [20, 20]);
  const marked = [[60, 40], [50, 40], [20, 20]].reduce((it, place) => addMarker(it, 'skull', place), state);
  assert.deepEqual([marked.trees, marked.peaks, marked.markers.length], [state.trees, state.peaks, 4]);
  assert.equal(markerNear(marked, [20, 20]).kind, 'city');
  const skull = markerNear(marked, [20, 20], MARKERS);
  assert.equal(skull.kind, 'skull');
  assert.equal(moveMarker(marked, skull, [30, 60]).labels, marked.labels);
});

test('arrows point where they are told, and a click with another direction turns them', () => {
  const state = addMarker(blank(), 'arrow', [50, 40], DIRECTIONS.east);
  const [arrow] = state.markers;
  assert.equal(turnOf(state, arrow), 90);
  const turned = changeMarker(state, arrow, 'arrow', DIRECTIONS.south);
  assert.equal(turned.markers[0].turn, 180);
  assert.deepEqual(changeMarker(turned, turned.markers[0], 'arrow', DIRECTIONS.south).markers, []);
  assert.deepEqual(changeMarker(state, arrow, 'flag').markers, [{ kind: 'flag', x: 50.5, y: 40.5 }]);
});

test('numbers count up, and fill any gap', () => {
  let state = [10, 20, 30].reduce((it, x) => addMarker(it, 'number', [x, 40]), blank());
  assert.deepEqual(state.markers.map(({ number }) => number), [1, 2, 3]);
  state = addMarker(changeMarker(state, state.markers[1], 'number'), 'number', [40, 40]);
  assert.deepEqual(state.markers.map(({ number }) => number), [1, 3, 2]);
});

test('a dock goes out from the shore, whichever side that is on', () => {
  const sides = [['north', [[0, 0], [120, 39]]], ['east', [[61, 0], [120, 80]]], ['south', [[0, 41], [120, 80]]], ['west', [[0, 0], [59, 80]]]];
  sides.forEach(([side, [[left, top], [right, bottom]]], i) => {
    const sea = blank(120, 80, 'ocean');
    const state = { ...sea, terrain: sea.terrain.map((row, y) => [...row].map((it, x) => (x >= left && x < right && y >= top && y < bottom ? TERRAINS.grass.letter : it)).join('')) };
    assert.equal(turnOf(state, addMarker(state, 'dock', [60, 40]).markers[0]), i * 90, side);
  });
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

test('maps from before there were labels, a scale and a key still open, without them', () => {
  const { labels: _labels, scale: _scale, key: _key, ...old } = JSON.parse(writeWorld(full()));
  assert.deepEqual(readWorld(JSON.stringify(old)).state.labels, []);
  assert.deepEqual(readWorld(JSON.stringify(old)).state.scale, { miles: 6, corner: 'none' });
  assert.equal(readWorld(JSON.stringify(old)).state.key, 'none');
});

test('the name of a town goes with its marker, and no other label does', () => {
  let state = addMarker(addMarker(blank(), 'city', [20, 20]), 'farm', [28, 20]);
  state = addLabel(addLabel(addLabel(state, 'town', 'Bree', [20, 20]), 'town', 'Farm', [28, 20]), 'region', 'The North', [20, 22]);
  const [bree, farm, north] = state.labels;
  const moved = moveMarker(state, state.markers[0], [50.2, 40.8]);
  assert.deepEqual(moved.labels, [{ ...bree, x: bree.x + 30, y: bree.y + 20 }, farm, north]);
  const edge = moveMarker(state, state.markers[0], [500, 500]).labels[0];
  assert.deepEqual([edge.x, edge.y], [119.5, 80]);
  assert.equal(moveMarker(state, state.markers[0], [20, 20]), state);
});

test('fill stops at another terrain, and does nothing where there is nothing to change', () => {
  const ring = paint(blank(), brushed(blank(), [20, 10], [20, 70], 5), 'grass');
  const wall = paint(ring, Array.from({ length: 80 }, (_, y) => [60, y]), 'tundra');
  const next = fill(wall, [100, 40], 'desert');
  assert.deepEqual([[100, 40], [61, 0], [60, 40], [40, 40], [20, 40]].map((place) => terrainAt(next, place)), ['desert', 'desert', 'tundra', 'ocean', 'grass']);
  assert.equal(fill(wall, [100, 40], 'ocean'), wall);
  assert.equal(fill(wall, [-1, 40], 'desert'), wall);
  assert.ok(fill(blank(), [5, 5], 'grass').terrain.every((row) => /^g+$/.test(row)));
  assert.equal(fill(plant(blank(120, 80, 'grass'), [50, 40]), [5, 5], 'ocean').trees.length, 0);
});

test('the scale bar is a round number of miles that fits, in any corner', () => {
  for (const [width, height] of [[40, 240], [120, 80], [240, 40]]) for (const miles of [0.1, 0.3, 1, 6, 24, 999, 1000]) for (const corner of CORNERS) {
    const state = changeScale(blank(width, height), { miles, corner });
    const bar = barOf(state);
    assert.match(String(bar.miles), /^(0\.)?[125]0*$/);
    assert.ok(bar.squares >= 5 && bar.squares <= Math.max(16, width / 4), `${width} ${miles} ${bar.squares}`);
    assert.ok(Math.abs(bar.squares * miles - bar.miles) < 1e-6);
    sound(state);
  }
  assert.equal(changeScale(blank(), { miles: 1e9 }).scale.miles, 1000);
  const state = blank();
  assert.equal(changeScale(state, { miles: 6 }), state);
});

test('the key names the terrains on the map, and keeps clear of the scale bar', () => {
  const ink = { fore: '#000', back: '#fff' };
  const keyOf = (state) => toSvg(state, ink).split('<g data-layer="key">')[1];
  const named = (state) => Object.keys(TERRAINS).filter((kind) => keyOf(state).includes(`>${kind[0].toUpperCase()}${kind.slice(1)}</text>`));
  assert.deepEqual(named(blank()), []);
  const some = paint(blank(), brushed(blank(), [20, 20], [40, 20], 5), 'swamp');
  assert.deepEqual(named(some), terrainsOn(some));
  assert.deepEqual(named(some).sort(), ['ocean', 'swamp']);
  assert.deepEqual(named(full()), Object.keys(TERRAINS));
  assert.deepEqual(named(moveKey(full(), 'none')), []);
  const top = (state) => Number(keyOf(state).match(/translate\([\d.]+ (-?[\d.]+)\)/)[1]);
  const [apart, together] = ['top right', 'top left'].map((corner) => changeScale(moveKey(full(), 'top left'), { corner }));
  assert.ok(top(together) - top(apart) >= 22);
  for (const [width, height] of [[40, 40], [240, 40], [40, 240]]) {
    const all = Object.keys(TERRAINS).reduce((state, terrain, x) => paint(state, [[x, 0]], terrain), blank(width, height));
    assert.equal(terrainsOn(all).length, 6);
    assert.ok(top(changeScale(moveKey(all, 'bottom left'), { corner: 'bottom left' })) > 0, `${width} by ${height}`);
  }
  assert.equal(moveKey(some, some.key), some);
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

test('the strokes of each terrain line up with the squares', () => {
  for (const [kind, { tile }] of Object.entries(FILLS)) assert.ok(tile.every((size) => size % 5 === 0), kind);
  const [, d] = /-sea\)"><path [^>]*? d="([^"]+)"/.exec(toSvg(blank(120, 80), INK));
  const waves = d.split('M').slice(1).map((wave) => wave.split('L').map((point) => Number(point.split(' ')[1])));
  assert.equal(waves.length, 40);
  waves.forEach((wave, i) => assert.ok(wave.every((y) => y > i * 10 && y < i * 10 + 5), `wave ${i}`));
});

test('the grid is lines round so many squares, with a gap wherever two cross until it is at full strength', () => {
  const drawn = (state) => /stroke-opacity="([^"]+)" stroke-width="[^"]+"(?: stroke-dasharray="(\S+) (\S+)" stroke-dashoffset="(\S+)")? d="([^"]+)"/.exec(toSvg(state, INK));
  for (const [width, height] of [[120, 80], [41, 43], [240, 40]]) {
    const state = blank(width, height);
    assert.equal(drawn(state), null);
    for (let size = GRID.size.least; size <= GRID.size.most; size++) for (const opacity of [GRID.opacity.least, 35, 95, GRID.opacity.most]) {
      const [, strength, dash, gap, offset, d] = drawn(changeGrid(state, { isShown: true, size, opacity }));
      assert.equal(Number(strength), opacity / 100);
      assert.equal(gap === undefined, opacity === 100, `${size} ${opacity}`);
      if (gap) {
        assert.ok(Number(dash) > 0 && Number(gap) > 0 && Math.abs(Number(dash) + Number(gap) - size * 5) < 0.001);
        assert.equal(Number(offset), -gap / 2);
      }
      const [down, along] = [[...d.matchAll(/M0 (\d+)H(\d+)/g)], [...d.matchAll(/M(\d+) 0V(\d+)/g)]];
      for (const [lines, side, length] of [[down, height, width], [along, width, height]]) {
        assert.deepEqual(lines.map(([, at]) => Number(at)), Array.from({ length: Math.ceil(side / size) - 1 }, (_, n) => (n + 1) * size * 5));
        assert.ok(lines.every(([, at, end]) => Number(at) < side * 5 && Number(end) === length * 5));
      }
    }
  }
  const state = blank();
  assert.equal(changeGrid(state, { size: 1 }), state);
  assert.deepEqual(changeGrid(state, { size: 99, opacity: -4 }).grid, { isShown: false, size: GRID.size.most, opacity: GRID.opacity.least });
});

test('a map can be made another size, and what is in the middle stays there', () => {
  const state = full();
  assert.equal(resize(state, 120, 80), state);
  const bigger = resize(state, 141, 100);
  sound(bigger);
  assert.deepEqual([bigger.width, bigger.height, bigger.terrain.length], [141, 100, 100]);
  assert.ok(bigger.terrain.every((row) => row.length === 141));
  assert.equal(terrainAt(bigger, [2, 2]), 'ocean');
  for (let x = 0; x < 120; x += 7) for (let y = 0; y < 80; y += 7) assert.equal(terrainAt(bigger, [x + 10, y + 10]), terrainAt(state, [x, y]));
  assert.deepEqual(readWorld(writeWorld(bigger)).state, bigger);
  // Nothing is lost by growing, so it can go back.
  assert.deepEqual(resize(bigger, 120, 80), state);
  // One at a time comes to the same as all at once.
  let slowly = state;
  for (let side = 121; side <= 141; side++) slowly = resize(slowly, side, 80);
  assert.deepEqual(slowly, resize(state, 141, 80));
  // Every size of map can still be opened, whatever was cut off.
  for (const [width, height] of [[40, 40], [61, 80], [119, 79], [200, 41], [240, 240]]) {
    const next = resize(state, width, height);
    sound(next);
    assert.deepEqual(readWorld(writeWorld(next)).state, next, `${width} by ${height}`);
    for (const { points } of next.paths) for (const [x, y] of points) assert.ok(x >= 0 && y >= 0 && x <= width && y <= height);
  }
  assert.deepEqual([resize(state, 1, 9999).width, resize(state, 1, 9999).height], [SIZE.least, SIZE.most]);
});

test('a path is cut off exactly where the map now ends', () => {
  const across = lay(blank(), 'road', [[5, 40], [115, 40]]);
  const [road, ...rest] = resize(across, 60, 80).paths;
  assert.deepEqual([rest.length, road.points[0], road.points.at(-1)], [0, [0, 40], [60, 40]]);
  assert.deepEqual(resize(lay(blank(), 'road', [[5, 5], [115, 5]]), 120, 40).paths, []);
  // One that leaves and comes back is two.
  const bent = lay(blank(), 'river', [[20, 40], [20, 5], [100, 5], [100, 40]]);
  const cut = resize(bent, 120, 60).paths;
  assert.equal(cut.length, 2);
  assert.ok(cut.every(({ kind }) => kind === 'river'));
  assert.deepEqual([cut[0].points.at(-1), cut[1].points[0]].map(([, y]) => y), [0, 0]);
});

test('each terrain on a map is filled in its own way, and tundra is bare', () => {
  assert.equal(new Set(Object.values(FILLS).map(({ d }) => d)).size, Object.keys(TERRAINS).length - 2);
  const waves = /<g clip-path="url\(#one-sea\)">/;
  for (const terrain of Object.keys(TERRAINS)) {
    const around = blank(120, 80, terrain === 'grass' ? 'plains' : 'grass');
    const state = paint(around, [[33, 21]], terrain);
    assert.equal(terrainAt(state, [33.5, 21.5]), terrain);
    const svg = toSvg(state, { ...INK, name: 'one' });
    for (const kind of Object.keys(FILLS)) {
      const isThere = kind === terrain || terrainAt(around, [0, 0]) === kind;
      assert.equal(svg.split(`<pattern id="one-${kind}"`).length - 1, isThere ? 1 : 0, kind);
      assert.equal(svg.includes(`fill="url(#one-${kind})"`), isThere, kind);
    }
    assert.equal(waves.test(svg), terrain === 'ocean', terrain);
    sound(state);
  }
});

test('hills and mountains stand on any land, apart from each other, and clear the trees behind them', () => {
  for (const kind of Object.keys(PEAKS)) for (const terrain of Object.keys(TERRAINS)) {
    const state = blank(120, 80, terrain);
    const isLand = terrain !== 'ocean';
    const one = raise(state, kind, [50, 40]);
    assert.deepEqual(one.peaks, isLand ? [{ kind, x: 50, y: 40.9 }] : [], terrain);
    const range = scatterPeaks(state, spot(state, [50, 40]), kind);
    assert.equal(range.peaks.length > 4, isLand, terrain);
    assert.equal(scatterPeaks(range, spot(state, [50, 40]), kind), range);
    const { across, down } = PEAKS[kind];
    range.peaks.forEach((a, i) => range.peaks.slice(i + 1).forEach((b) => assert.ok(((a.x - b.x) / across) ** 2 + ((a.y - b.y) / down) ** 2 >= 1)));
    sound(range);
  }
  const wood = scatterTrees(blank(120, 80, 'grass'), spot(blank(), [50, 40]));
  const range = scatterPeaks(wood, spot(wood, [50, 40]), 'mountain');
  assert.ok(range.trees.length < wood.trees.length);
  assert.equal(scatterTrees(range, spot(range, [50, 40])).trees.every(([x, y]) => range.peaks.every((peak) => Math.abs(x - peak.x) >= 1.9 || y <= peak.y - 2.8 || y >= peak.y + 0.8)), true);
  assert.equal(raise(paint(blank(), [[50, 40]], 'grass'), 'hill', [50.5, 40.5]).peaks.length, 1);
});

test('peaks can be changed and taken away, and make way for the sea, rivers, roads and markers', () => {
  const state = raise(blank(120, 80, 'grass'), 'hill', [50, 40]);
  const [hill] = state.peaks;
  assert.equal(peakNear(state, [50.3, 39.5]), hill);
  assert.equal(peakNear(state, [54, 40]), null);
  assert.equal(changePeak(state, hill, 'mountain').peaks[0].kind, 'mountain');
  assert.deepEqual(changePeak(state, hill, 'hill').peaks, []);
  assert.deepEqual(erase(state, [50, 40], [50, 40], 1).peaks, []);
  assert.deepEqual(paint(state, spot(state, [50, 40]), 'ocean').peaks, []);
  assert.equal(paint(state, spot(state, [50, 40]), 'desert').peaks, state.peaks);
  assert.deepEqual(addMarker(state, 'castle', [50, 40]).peaks, []);
  for (const [kind, left] of [['river', 0], ['road', 0], ['dotted', 1]]) {
    assert.equal(lay(state, kind, [[30, 40], [70, 40]]).peaks.length, left, kind);
  }
  const road = lay(blank(120, 80, 'grass'), 'road', [[30, 40], [70, 40]]);
  assert.ok(scatterPeaks(road, spot(road, [50, 40]), 'mountain').peaks.every(({ y }) => Math.abs(y - 0.9 - 40) >= 1.7));
});

test('hills and mountains that were painted on an older map are scattered on the land round them', () => {
  const { peaks: _peaks, ...old } = JSON.parse(writeWorld(blank()));
  const row = `${'o'.repeat(20)}${'p'.repeat(10)}${'m'.repeat(20)}${'h'.repeat(20)}${'d'.repeat(10)}${'o'.repeat(40)}`;
  old.terrain = old.terrain.map((sea, y) => (y >= 20 && y < 60 ? row : sea));
  const { state } = readWorld(JSON.stringify(old));
  assert.ok(state.terrain.every((letters) => /^[opd]+$/.test(letters)));
  assert.deepEqual([terrainAt(state, [31, 40]), terrainAt(state, [68, 40]), terrainAt(state, [19, 40])], ['plains', 'desert', 'ocean']);
  for (const [kind, from] of [['mountain', 30], ['hill', 50]]) {
    const some = state.peaks.filter((peak) => peak.kind === kind);
    assert.ok(some.length > 20 && some.every(({ x, y }) => x >= from && x <= from + 20 && y >= 20 && y <= 60), kind);
  }
  assert.deepEqual(readWorld(writeWorld(state)).state, state);
  // With no other land, it is grass.
  assert.equal(terrainAt(readWorld(JSON.stringify({ ...old, terrain: old.terrain.map((letters) => letters.replace(/[pd]/g, 'o')) })).state, [40, 40]), 'grass');
});

test('a map comes back from its file and its link just as it was', async () => {
  const state = full();
  sound(state);
  const text = writeWorld(state, { title: 'The Reach' });
  assert.deepEqual(readWorld(text), { state, title: 'The Reach' });
  const lined = changeGrid(state, { isShown: true, size: 4, opacity: 80 });
  assert.deepEqual(readWorld(writeWorld(lined)).state, lined);
  // Older maps only had whether it is shown.
  for (const grid of [true, false]) assert.deepEqual(readWorld(JSON.stringify({ ...JSON.parse(text), grid })).state.grid, { ...state.grid, isShown: grid });
  assert.equal(await readLink(await writeLink(text)), text);
});

test('damaged files are refused', () => {
  const good = JSON.parse(writeWorld(full()));
  const damage = [
    { version: 2 }, { version: 0 }, { width: 10 }, { width: 121 }, { height: 1e9 }, { grid: 1 }, { grid: null }, { grid: {} }, ...[{ isShown: 1 }, { size: 0 }, { size: 1.5 }, { size: '1' }, { opacity: 101 }, { opacity: '"><script>' }].map((change) => ({ grid: { ...good.grid, ...change } })), { title: 5 }, { terrain: good.terrain.slice(1) }, { terrain: good.terrain.map((row) => row.replace('g', 'x')) },
    { peaks: null }, { peaks: [null] }, { peaks: [{ kind: 'volcano', x: 26, y: 40 }] }, { peaks: [{ kind: 'constructor', x: 26, y: 40 }] }, { peaks: [{ kind: 'hill', x: 0, y: 0 }] }, { peaks: [{ kind: 'hill', x: '26', y: 40 }] },
    { terrain: null }, { trees: [[1]] }, { trees: [[1, '2']] }, { trees: [[500, 2]] }, { trees: [[0.5, 0.5]] }, { trees: 'no' }, { paths: [null] }, { paths: [{ kind: 'canal', points: [[1, 1], [2, 2]] }] },
    { paths: [{ kind: 'river', points: [[1, 1]] }] }, { markers: [{ kind: '"><script>', x: 1, y: 1 }] }, { markers: [{ kind: 'farm', x: -1, y: 1 }] },
    { markers: [{ kind: 'arrow', x: 1, y: 1 }] }, { markers: [{ kind: 'arrow', x: 1, y: 1, turn: '0)"><script>' }] }, { markers: [{ kind: 'number', x: 1, y: 1 }] }, { markers: [{ kind: 'number', x: 1, y: 1, number: '<script>' }] }, { markers: [{ kind: 'number', x: 1, y: 1, number: 1.5 }] },
    ...[{ kind: 'constructor' }, { text: '' }, { text: 5 }, { text: 'a'.repeat(41) }, { text: 'a\u0000b' }, { x: 999 }].map((change) => ({ labels: [{ kind: 'sea', text: 'Sea', x: 1, y: 1, ...change }] })), { labels: [null] },
    { key: null }, { key: 'middle' }, { scale: null }, { scale: { miles: 0, corner: 'none' } }, { scale: { miles: '6', corner: 'none' } }, { scale: { miles: 6, corner: 'middle' } },
  ];
  for (const change of damage) assert.throws(() => readWorld(JSON.stringify({ ...good, ...change })), MapFileError, JSON.stringify(change).slice(0, 80));
  for (const text of ['', 'null', '[]', '{}', '{"format":"rapid-map"}']) assert.throws(() => readWorld(text), MapFileError);
});
