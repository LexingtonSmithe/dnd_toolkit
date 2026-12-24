import test, { after, before } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import { generateMap } from '../public/maps/map.js';

const server = createServer();
let base;
before(() => new Promise((done) => server.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; done(); })));
after(() => server.close());

const get = async (path) => { const r = await fetch(base + path); return { status: r.status, body: await r.json() }; };
const post = async (path, body, type = 'application/json') => {
  const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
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

test('map endpoints', async () => {
  const path = '/api/v1/maps?seed=abc&width=40&height=25&environment=indoors&origin=construct&rooms=6';
  const { status, body } = await get(path);
  assert.equal(status, 200);
  assert.deepEqual(body.settings, { width: 40, height: 25, environment: 'indoors', origin: 'construct', rooms: 6, hatching: 0.8, shadow: 0.9 });
  assert.deepEqual((await get(path)).body, body);
  assert.deepEqual((await post('/api/v1/maps', { seed: 'abc', ...body.settings })).body, body);
  const picture = await fetch(`${base}${path.replace('maps?', 'maps/svg?')}`);
  assert.equal(picture.headers.get('content-type'), 'image/svg+xml');
  assert.match(await picture.text(), /^<svg [^>]+>.*<\/svg>$/s);
  // How it is drawn changes the picture and nothing else.
  const plain = await get(`${path}&hatching=0&shadow=0`);
  assert.deepEqual({ ...plain.body, settings: body.settings }, body);
  const drawn = async (extra) => (await fetch(`${base}${path.replace('maps?', 'maps/svg?')}${extra}`)).text();
  assert.match(await drawn(''), /<mask/);
  assert.doesNotMatch(await drawn('&hatching=0'), /<mask/);
  assert.doesNotMatch(await drawn('&shadow=0'), /stroke-opacity="0\.\d{3}"/);
  const full = await drawn('&hatching=3&shadow=3');
  assert.match(full, /fill="#666"/);
  assert.doesNotMatch(full, /<mask|stroke-opacity/);
  assert.deepEqual(Object.keys((await get('/api/v1/maps?hatching=4&shadow=x')).body.error.fields), ['hatching', 'shadow']);
  // Changes made by hand
  const edited = await get(`${path}&edits=l0.0.n_s0.0`);
  assert.deepEqual([edited.status, edited.body.rows], [200, body.rows]);
  assert.deepEqual(Object.keys((await get('/api/v1/maps?edits=nonsense')).body.error.fields), ['edits']);
  // Choosing what would have been rolled gives the same map.
  const rolled = (await get('/api/v1/maps?seed=abc')).body;
  const { environment, origin } = rolled.settings;
  assert.deepEqual((await get(`/api/v1/maps?seed=abc&environment=${environment}&origin=${origin}`)).body, rolled);
  assert.equal((await get('/api/v1/maps?width=10&height=10')).body.rooms.length, 1);
  assert.deepEqual(Object.keys((await get('/api/v1/maps?width=10&height=10&rooms=5')).body.error.fields), ['rooms']);
  assert.deepEqual(Object.keys((await get('/api/v1/maps/svg?width=9&origin=x&nope=1')).body.error.fields).sort(), ['nope', 'origin', 'width']);
  assert.equal((await get('/api/v1/options')).body.maps.width.max, 60);
});

test('bad input gives a clear 4xx', async () => {
  const bad = await get('/api/v1/maps?width=4&nope=1&seed=%3Cb%3E');
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields).sort(), ['nope', 'seed', 'width']);
  for (const body of ['{oops', '[]', { seed: { a: 1 } }]) assert.equal((await post('/api/v1/maps', body)).status, 400);
  assert.equal((await post('/api/v1/maps', '{}', 'text/plain')).status, 415);
  assert.equal((await post('/api/v1/maps', { seed: 'a'.repeat(40000) })).status, 413);
  assert.equal((await post('/api/v1/options', {})).status, 405);
  assert.equal((await get('/api/v1/__proto__')).status, 404);
  assert.equal((await get('/..%2fpackage.json')).status, 404);
});

test('read endpoints work', async () => {
  for (const p of ['', '/options', '/openapi.json']) assert.equal((await get(`/api/v1${p}`)).status, 200, p);
});

test('nothing the site loads needs Node', () => {
  const folder = new URL('../public/', import.meta.url);
  for (const file of readdirSync(folder, { recursive: true }).filter((name) => name.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(new URL(file.replaceAll('\\', '/'), folder), 'utf8'), /node:|\bprocess\.|fetch\(/, file);
  }
});

test('the page and its files are served, and nothing else', async () => {
  for (const [path, type] of [['/', 'text/html'], ['/toolbox/toolbox.js', 'text/javascript'], ['/generator/', 'text/html'], ['/generator/app.js', 'text/javascript'], ['/kit/kit.css', 'text/css'], ['/kit/fonts/handjet.woff2', 'font/woff2']]) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    assert.ok(r.headers.get('content-type').startsWith(type), path);
  }
  for (const path of ['/kit/', '/kit/..%2f..%2fpackage.json', '/src/server.js']) assert.equal((await fetch(base + path)).status, 404, path);
});
