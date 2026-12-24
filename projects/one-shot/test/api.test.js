import test, { after, before } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import { CR_XP, dangers, factions, goals, hazards, levels, npcs, settings, threats } from '../public/generator/tables.js';
import { generateEncounter, partyBudget } from '../public/generator/encounter.js';
import { generateOneShot } from '../public/generator/oneshot.js';
import { generateMap } from '../public/generator/map.js';
import { toMarkdown } from '../public/markdown.js';
import { REROLLABLE } from '../public/generator/params.js';

const server = createServer();
let base;
before(() => new Promise((done) => server.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; done(); })));
after(() => server.close());

const get = async (path) => { const r = await fetch(base + path); return { status: r.status, body: await r.json() }; };
const post = async (path, body, type = 'application/json') => {
  const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const oneShot = (extra = {}) => generateOneShot({ seed: 's', level: '3', partySize: 4, danger: 'moderate', threat: 'balanced', rerolls: {}, ...extra });

const spentOn = (e) => e.enemies.reduce((n, g) => n + g.count * CR_XP[g.cr], 0);

test('data tables are consistent', () => {
  const variants = new Set(hazards.flatMap((h) => h.variants.map((v) => v.id)));
  for (const s of settings) for (const h of s.hazards) assert.ok(variants.has(h), `${s.id}: ${h}`);
  for (const f of factions) {
    assert.deepEqual(f.members.map((m) => String(m.tier)), Object.keys(levels), f.id);
    for (const m of f.members) assert.ok(CR_XP[m.cr], `${m.name} CR ${m.cr}`);
  }
});

test('every encounter stays in budget, or says why not', () => {
  let over = 0, total = 0;
  for (const level of Object.keys(levels)) for (const { id: danger } of dangers) for (const { id: threat, enemyShare } of threats)
    for (const { id: faction } of factions) for (const partySize of [1, 4, 8]) for (const role of ['guardian', 'climax']) {
      const e = generateEncounter({ seed: 'x', level, danger, threat, faction, partySize, role });
      const count = e.enemies.reduce((n, g) => n + g.count, 0);
      assert.ok(count >= 1 && count <= partySize * 2);
      assert.equal(e.enemies.filter((g) => g.leader).length, 1);
      total++;
      if (spentOn(e) > Math.floor(partyBudget(level, partySize, e.danger) * enemyShare)) { over++; assert.ok(e.notes[0].startsWith('Tough fight')); assert.equal(count, 1); }
    }
  assert.ok(over / total < 0.05, `${over} of ${total} over budget`);
});

test('no placeholder is ever left unfilled', () => {
  for (let i = 0; i < 400; i++) {
    const text = JSON.stringify(oneShot({ seed: `s${i}`, goal: goals[i % goals.length].id, threat: threats[i % threats.length].id }));
    assert.doesNotMatch(text, /\{\{|undefined|NaN|\[[a-z]\w+\]/);
  }
});

test('same link, same one-shot', async () => {
  const path = '/api/v1/oneshots?seed=abc&level=5&rerolls=reward:2';
  assert.deepEqual((await get(path)).body, (await get(path)).body);
});

test('blank and random both mean the generator chooses', async () => {
  const a = await get('/api/v1/oneshots?seed=abc&setting=&faction=random');
  assert.deepEqual(a.body, (await get('/api/v1/oneshots?seed=abc')).body);
});

test('choices are honoured', async () => {
  const { body } = await post('/api/v1/oneshots', { level: 10, partySize: 6, setting: 'lava-caves', faction: 'drow', goal: 'revenge', time: 'dusk', hazard: 'traps', challenge: 'roleplay', reward: 'twist' });
  assert.equal(body.settings.level, 10);
  assert.equal(body.setup.setting.id, 'lava-caves');
  assert.equal(body.setup.faction.id, 'drow');
  assert.equal(body.setup.goal.id, 'revenge');
  assert.equal(body.rooms[2].hazard.id, 'traps');
  assert.equal(body.rooms[1].challenge.type, 'roleplay');
  assert.equal(body.rooms[4].reward.type, 'twist');
  assert.equal(body.rooms.length, 5);
});

test('rerolling a room changes that room and no other', () => {
  let original = oneShot();
  for (const key of ['guardian', 'challenge', 'setback', 'climax', 'reward']) {
    const changed = oneShot({ rerolls: { [key]: 1 } });
    for (const [i, room] of original.rooms.entries()) {
      if (room.key === key) assert.notDeepEqual(changed.rooms[i], room, key);
      else assert.deepEqual(changed.rooms[i], room, `${key} changed ${room.key}`);
    }
  }
  const talk = { challenge: 'roleplay' }; // so that there is somebody in room 2 to change
  original = oneShot(talk);
  for (const key of REROLLABLE) assert.notDeepEqual({ ...oneShot({ ...talk, rerolls: { [key]: 1 } }), settings: 0 }, { ...original, settings: 0 }, key);
});

test('locking what was rolled changes nothing', () => {
  const same = ({ rooms, settings: _settings, ...rest }) => ({ ...rest, rooms: rooms.map(({ choice: _choice, ...room }) => room) });
  for (let i = 0; i < 300; i++) {
    const extra = { seed: `lock${i}`, rerolls: { hazard: i % 7, challenge: i % 13, reward: i % 11 } };
    const rolled = oneShot(extra);
    const pins = {
      ...Object.fromEntries(['setting', 'faction', 'goal'].map((k) => [k, rolled.setup[k].id])),
      time: rolled.rooms[0].time.id, hazard: rolled.rooms[2].hazard.id,
      challenge: rolled.rooms[1].type, reward: rolled.rooms[4].type,
    };
    assert.deepEqual(same(oneShot({ ...extra, ...pins })), same(rolled));
    for (const room of rolled.rooms) assert.deepEqual(same(oneShot({ ...extra, [room.choice.name]: room.choice.value })), same(rolled));
  }
});

test('rerolls work through every ending and challenge', () => {
  const seen = (key, n) => new Set(Array.from({ length: n }, (_, i) => oneShot({ rerolls: { [key]: i } }).rooms.find((r) => r.key === key).choice.value)).size;
  assert.equal(seen('reward', 9), 9);
  assert.equal(seen('challenge', 12), 12);
});

test('rooms can be swapped and the title typed', async () => {
  const { body } = await get('/api/v1/oneshots?seed=a&setbackPick=the-hostage&challengePick=the-trial&title=My+Game');
  assert.equal(body.title, 'My Game');
  assert.match(body.scripts.intro, /My Game/);
  assert.equal(body.rooms[2].setback.name, 'The hostage');
  assert.equal(body.rooms[1].type, 'roleplay');
  assert.equal((await get('/api/v1/oneshots?challenge=puzzle&challengePick=the-trial')).status, 400);
});

test('time only affects room 1, and the hazard only room 3', () => {
  for (const { id: threat } of threats) {
    const original = oneShot({ threat });
    for (const [part, number] of [['time', 1], ['hazard', 3]]) {
      const changed = oneShot({ threat, rerolls: { [part]: 1 } });
      const others = ({ rooms }) => rooms.filter((room) => room.number !== number);
      assert.notDeepEqual(changed.rooms[number - 1], original.rooms[number - 1]);
      assert.deepEqual(others(changed), others(original));
      assert.equal(changed.title, original.title);
      assert.deepEqual(changed.scripts.outro, original.scripts.outro);
    }
  }
});

test('XP is never shown', () => {
  for (const level of Object.keys(levels)) for (const { id: danger } of dangers) for (const { id: threat } of threats) {
    const shot = oneShot({ level, danger, threat });
    assert.doesNotMatch(JSON.stringify(shot) + toMarkdown(shot), /xp\b|"xp|budget/i);
  }
});

test('threat scales with level and danger', () => {
  const spent = (level, danger) => spentOn(generateEncounter({ seed: 'x', level, danger, threat: 'enemies', faction: 'goblins', partySize: 4 }));
  const byLevel = Object.keys(levels).map((l) => spent(l, 'moderate'));
  assert.deepEqual(byLevel, [...byLevel].sort((a, b) => a - b));
  assert.ok(spent('5', 'low') < spent('5', 'deadly'));
});

test('custom scripts are filled in and unknown placeholders stay visible', async () => {
  const { body } = await post('/api/v1/oneshots', { seed: 'a', introTemplate: 'Beware {{villain}} {{nope}}', outroTemplate: '{{outcomeText}}' });
  assert.equal(body.scripts.intro, `Beware ${body.setup.villain.name} [nope]`);
  assert.notEqual(body.scripts.outro.success, body.scripts.outro.failure);
});

test('standalone encounter and NPC endpoints', async () => {
  const e = await get('/api/v1/encounters?level=5&partySize=5&danger=high&setting=catacombs');
  assert.equal(e.status, 200);
  assert.equal(e.body.setting.id, 'catacombs');
  const n = await get('/api/v1/npcs?role=villain&ancestry=elf');
  assert.equal(n.body.role.id, 'villain');
  assert.equal(n.body.ancestry, 'Elf');
});

test('NPC setting and mood shape the character', async () => {
  const at = (extra) => get(`/api/v1/npcs?seed=a&role=ally&${extra}`);
  for (const s of settings) {
    const { body } = await at(`setting=${s.id}&mood=hostile`);
    assert.equal(body.setting.id, s.id);
    assert.equal(body.mood.id, 'hostile');
    assert.ok(s.people.occupations.includes(body.occupation));
    assert.ok(s.people.reasons.includes(body.connection));
  }
  for (const role of npcs.roles) {
    const { body } = await get(`/api/v1/npcs?seed=a&role=${role.id}`);
    assert.ok(role.moods.includes(body.mood.id));
    assert.ok(body.connection);
  }
  assert.deepEqual(Object.keys((await at('mood=purple&setting=moon')).body.error.fields).sort(), ['mood', 'setting']);
  const shot = oneShot({ challenge: 'roleplay' });
  for (const n of [shot.setup.patron, shot.setup.villain, shot.rooms[1].challenge.npc]) assert.equal(n.setting.id, shot.setup.setting.id);
});

test('there is something to read out in every room before the last', () => {
  for (const challenge of ['puzzle', 'roleplay']) {
    for (const room of oneShot({ challenge }).rooms.slice(0, 4)) assert.ok(room.readAloud.length > 40, room.key);
  }
});

test('no two people in a one-shot are alike', () => {
  for (let i = 0; i < 200; i++) {
    const { setup, rooms } = oneShot({ seed: `cast${i}`, challenge: 'roleplay' });
    const cast = [setup.patron, setup.villain, rooms[1].challenge.npc];
    for (const key of ['name', 'look', 'mannerism', 'fear', 'secret']) assert.equal(new Set(cast.map((n) => n[key])).size, 3, key);
  }
});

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
  const bad = await get('/api/v1/oneshots?level=4&partySize=99&nope=1&rerolls=x&seed=%3Cb%3E');
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields).sort(), ['level', 'nope', 'partySize', 'rerolls', 'seed']);
  assert.equal((await post('/api/v1/npcs', '{oops')).status, 400);
  assert.equal((await post('/api/v1/npcs', '[]')).status, 400);
  assert.equal((await post('/api/v1/npcs', { role: { a: 1 } })).status, 400);
  assert.equal((await post('/api/v1/npcs', '{}', 'text/plain')).status, 415);
  assert.equal((await post('/api/v1/npcs', { seed: 'a'.repeat(40000) })).status, 413);
  assert.equal((await post('/api/v1/options', {})).status, 405);
  assert.equal((await get('/api/v1/__proto__')).status, 404);
  assert.equal((await get('/..%2fpackage.json')).status, 404);
});

test('read endpoints work', async () => {
  for (const p of ['', '/options', '/scripts', '/openapi.json']) assert.equal((await get(`/api/v1${p}`)).status, 200, p);
});

test('nothing the site loads needs Node', () => {
  const folder = new URL('../public/', import.meta.url);
  for (const file of readdirSync(folder, { recursive: true }).filter((name) => name.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(new URL(file.replaceAll('\\', '/'), folder), 'utf8'), /node:|\bprocess\.|fetch\(/, file);
  }
});

test('the page and its files are served, and nothing else', async () => {
  for (const [path, type] of [['/', 'text/html'], ['/app.js', 'text/javascript'], ['/kit/kit.css', 'text/css'], ['/kit/fonts/handjet.woff2', 'font/woff2']]) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    assert.ok(r.headers.get('content-type').startsWith(type), path);
  }
  for (const path of ['/kit/', '/kit/..%2f..%2fpackage.json', '/src/server.js']) assert.equal((await fetch(base + path)).status, 404, path);
});

test('the Markdown download has every room and no gaps', () => {
  for (const challenge of ['puzzle', 'roleplay']) {
    const text = toMarkdown(oneShot({ challenge }));
    for (const n of [1, 2, 3, 4, 5]) assert.match(text, new RegExp(`^## ${n}\\. `, 'm'));
    assert.doesNotMatch(text, /undefined|\[object/);
  }
});
