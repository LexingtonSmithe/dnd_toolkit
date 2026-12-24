import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap } from '../../public/map/maps/map.js';
import { toSvg } from '../../public/map/maps/map-svg.js';
import { describeMap, ParamError, parseMap } from '../../public/map/maps/params.js';

const fromLink = (query) => generateMap(parseMap(query));
/** The options that are refused, by name. */
const refused = (query) => {
  try {
    parseMap(query);
  } catch (error) {
    assert.ok(error instanceof ParamError, error);
    return Object.keys(error.fields).sort();
  }
  return [];
};

test('each kind of map has what it should', () => {
  const maps = (environment, origin) => Array.from({ length: 60 }, (_, i) => generateMap({ seed: `k${i}`, width: 36, height: 26, rooms: 5, environment, origin }));
  const share = (list, has) => list.filter(has).length / list.length;
  const tile = (wanted) => (map) => map.rows.join('').includes(wanted);
  const dungeons = maps('indoors', 'construct');
  assert.ok(dungeons.every((map) => map.doors.length));
  for (const count of [0, 1, 2]) assert.ok(share(dungeons, (map) => map.stairs.length === count) > 0.1);
  for (const leads of ['up', 'down']) assert.ok(share(dungeons, (map) => map.stairs.some((flight) => flight.leads === leads)) > 0.2);
  assert.ok(share(dungeons, tile('o')) > 0.7);
  assert.ok(share(dungeons, (map) => map.rooms.some((room) => room.shape === 'round')) > 0.5);
  const caves = maps('indoors', 'natural');
  for (const has of [(map) => map.slopes.length, (map) => !map.slopes.length]) assert.ok(share(caves, has) > 0.15);
  const towns = maps('outdoors', 'construct');
  assert.ok(towns.every((map) => map.doors.length === 5 && tile(':')(map) && tile('T')(map)));
  assert.ok(share(towns, (map) => map.houses.length >= 5) > 0.9);
  const forests = maps('outdoors', 'natural');
  assert.ok(forests.every((map) => tile('T')(map) && (map.bridges.length || map.walls.length || tile('~')(map) || tile(':')(map))));
  for (const has of [(map) => map.bridges.length, (map) => map.walls.length, tile(':')]) assert.ok(share(forests, has) > 0.2);
});

test('a link gives the map it asks for', () => {
  const query = { seed: 'abc', width: '40', height: '25', environment: 'indoors', origin: 'construct', rooms: '6' };
  const map = fromLink(query);
  assert.deepEqual(map.settings, { width: 40, height: 25, environment: 'indoors', origin: 'construct', rooms: 6, hatching: 0.8, shadow: 0.9 });
  assert.deepEqual(fromLink(query), map);
  assert.deepEqual(fromLink({ seed: 'abc', ...map.settings }), map);
  const drawn = (extra) => toSvg(fromLink({ ...query, ...extra }));
  assert.match(drawn(), /^<svg [^>]+>.*<\/svg>$/s);
  // How it is drawn changes the picture and nothing else.
  assert.deepEqual({ ...JSON.parse(JSON.stringify(fromLink({ ...query, hatching: '0', shadow: '0' }))), settings: map.settings }, JSON.parse(JSON.stringify(map)));
  assert.match(drawn(), /<mask/);
  assert.doesNotMatch(drawn({ hatching: '0' }), /<mask/);
  assert.doesNotMatch(drawn({ shadow: '0' }), /stroke-opacity="0\.\d{3}"/);
  const full = drawn({ hatching: '3', shadow: '3' });
  assert.match(full, /fill="#666"/);
  assert.doesNotMatch(full, /<mask|stroke-opacity/);
  // Changes made by hand
  assert.deepEqual(fromLink({ ...query, edits: 'l0.0.n_s0.0' }).rows, map.rows);
  // Choosing what would have been rolled gives the same map.
  const rolled = fromLink({ seed: 'abc' });
  const { environment, origin } = rolled.settings;
  assert.deepEqual(fromLink({ seed: 'abc', environment, origin }), rolled);
  assert.equal(fromLink({ width: '10', height: '10' }).rooms.length, 1);
  assert.equal(describeMap().width.max, 60);
});

test('bad options are named', () => {
  assert.deepEqual(refused({ hatching: '4', shadow: 'x' }), ['hatching', 'shadow']);
  assert.deepEqual(refused({ edits: 'nonsense' }), ['edits']);
  assert.deepEqual(refused({ width: '10', height: '10', rooms: '5' }), ['rooms']);
  assert.deepEqual(refused({ width: '9', origin: 'x', nope: '1' }), ['nope', 'origin', 'width']);
  assert.deepEqual(refused({ width: '4', nope: '1', seed: '<b>' }), ['nope', 'seed', 'width']);
  assert.deepEqual(refused({ seed: { a: 1 } }), ['seed']);
});
