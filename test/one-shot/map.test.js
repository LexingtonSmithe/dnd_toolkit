import test from 'node:test';
import assert from 'node:assert/strict';
import { settings } from '../../public/one-shot/generator/tables.js';
import { ParamError } from '../../public/map/maps/params.js';
import { generateMap } from '../../public/map/maps/map.js';
import { READY_MADE } from '../../public/one-shot/ready-made-maps.js';
import { generatedMap, readText, readyMap } from '../../public/one-shot/shot-map.js';
import { toSvg } from '../../public/map/toolbox/draw.js';
import { layout } from '../../public/map/toolbox/floor.js';
import { readLink, writeLink } from '../../public/map/toolbox/map-file.js';

const draw = ({ state, look }) => toSvg(state, { fore: '#000', back: '#fff', ...look });

test('every setting has a map with rooms 1 to 5 and a way in, and there are none for anywhere else', () => {
  assert.deepEqual(Object.keys(READY_MADE).sort(), settings.map(({ id }) => id).sort());
  for (const [id, maps] of Object.entries(READY_MADE)) {
    assert.ok(maps.length, id);
    for (const map of maps) {
      const read = readText(JSON.stringify(map));
      assert.ok(read.title && read.state.entrance, id);
      assert.deepEqual(layout(read.state).rooms.map(({ number }) => number), [1, 2, 3, 4, 5], id);
      assert.doesNotMatch(draw(read), /NaN|undefined/, id);
    }
  }
});

test('the map is one for the setting, and the same every time', () => {
  for (const { id } of settings) for (const seed of ['a', 'b', 'c']) {
    const { text } = readyMap(id, seed);
    assert.ok(READY_MADE[id].some((map) => JSON.stringify(map) === text), id);
    assert.equal(readyMap(id, seed).text, text);
  }
});

test('asking for another map goes through all of them before starting again', () => {
  for (const [id, maps] of Object.entries(READY_MADE)) {
    const seen = maps.map((_, turn) => readyMap(id, 's', turn).text);
    assert.equal(new Set(seen).size, maps.length, id);
    assert.equal(readyMap(id, 's', maps.length).text, seen[0]);
  }
});

test('the link to the map maker holds the whole map', async () => {
  const { text } = readyMap('swamp', 's');
  assert.equal(await readLink(await writeLink(text)), text);
});

test('older links with choices for the map generator still show that map', () => {
  for (const environment of ['indoors', 'outdoors']) for (const origin of ['natural', 'construct']) {
    const map = generatedMap({ width: '40', rooms: '6', environment, origin }, 'shot');
    const made = generateMap({ width: 40, height: 20, rooms: 6, environment, origin, seed: 'shot' });
    assert.equal(map.title, made.name);
    assert.equal(map.state.width, 40);
    // Clearings are numbered with labels, as they aren't rooms.
    const labels = map.state.things.filter(({ kind }) => kind === 'label');
    assert.equal(layout(map.state).rooms.length + labels.length, made.rooms.length);
    assert.doesNotMatch(draw(map), /NaN|undefined/);
  }
  assert.throws(() => generatedMap({ width: '4' }, 'shot'), (error) => error instanceof ParamError && 'width' in error.fields);
});
