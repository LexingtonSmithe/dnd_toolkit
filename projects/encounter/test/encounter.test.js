import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { aims, creatures, factions, generateEncounter, hazards, places, plural, spokenGroup, starts, twists } from '../public/encounters/encounter.js';
import { BUDGETS, CR_XP } from '../public/encounters/library/levels.js';
import { isTooStrong, limits, rate, totalXp } from '../public/encounters/balance.js';
import { ParamError, parseEncounter } from '../public/encounters/params.js';
import { toMarkdown } from '../public/markdown.js';
import { createServer } from '../src/server.js';

const server = createServer();
let base;
before(() => new Promise((done) => server.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; done(); })));
after(() => server.close());

const make = (query = {}) => generateEncounter(parseEncounter(query));
const DANGERS = ['low', 'moderate', 'high', 'deadly'];
const LEVELS = Object.keys(BUDGETS);
const many = (count, query = {}) => Array.from({ length: count }, (_, i) => make({ ...query, seed: `s${i}` }));
const size = (e) => e.enemies.reduce((sum, { count }) => sum + count, 0);

test('a fight is as hard as was asked for, for every party', () => {
  for (const level of LEVELS) for (let partySize = 1; partySize <= 8; partySize++) for (const danger of DANGERS) for (const seed of ['a', 'b', 'c', 'd']) {
    const e = make({ level, partySize, danger, seed });
    const at = `${level} ${partySize} ${danger} ${seed}: ${e.group}`;
    assert.equal(e.balance.rating.id, danger, at);
    assert.equal(e.balance.xp, e.enemies.reduce((sum, { cr, count }) => sum + CR_XP[cr] * count, 0), at);
    assert.ok(e.balance.xp <= limits(level, partySize)[danger], at);
    assert.ok(size(e) <= Math.max(3, partySize * 2), at);
    for (const enemy of e.enemies) assert.ok(!isTooStrong(enemy.cr, Number(level)), at);
  }
});

test('a group of enemies that was asked for makes the right fight, or says why not', () => {
  for (const { id } of factions) for (const level of LEVELS) for (const danger of DANGERS) {
    const e = make({ faction: id, level, danger, seed: 'a' });
    assert.equal(e.faction.id, id);
    assert.ok(e.enemies.length, id);
    if (e.balance.rating.id !== danger) assert.ok(e.notes.some((note) => note.includes('nearest')), `${id} ${level} ${danger}`);
  }
});

test('a mix that was asked for is the mix that comes up', () => {
  for (const mix of ['leader', 'few', 'horde', 'solo']) for (const e of many(60, { mix, level: 5 })) assert.equal(e.mix.id, mix, e.group);
  for (const e of many(60, { mix: 'solo', level: 5 })) assert.equal(size(e), 1);
});

test('the rating matches the budgets', () => {
  assert.equal(rate(100, 3, 4).id, 'trivial');
  assert.equal(rate(600, 3, 4).id, 'low');
  assert.equal(rate(601, 3, 4).id, 'moderate');
  assert.equal(rate(1600, 3, 4).id, 'high');
  assert.equal(rate(2080, 3, 4).id, 'deadly');
  assert.equal(rate(2081, 3, 4).id, 'overwhelming');
});

test('enemies chosen by hand are used exactly, and rated', () => {
  const e = make({ enemies: 'goblin:4,ogre:1', faction: 'goblins', seed: 'a', danger: 'low' });
  assert.deepEqual(e.enemies.map(({ id, count }) => [id, count]), [['goblin', 4], ['ogre', 1]]);
  assert.equal(e.balance.xp, 650);
  assert.equal(e.balance.rating.id, 'moderate');
  assert.ok(e.title.startsWith('Goblins '));
  for (const { change, danger } of e.balance.adjustments) {
    assert.equal(rate(650 + change * 50, 3, 4).id, danger.id);
    assert.equal(rate(650 + (change - Math.sign(change)) * 50, 3, 4).id, 'moderate');
  }
  for (const { seed, faction, enemies } of many(60)) {
    assert.equal(make({ seed, enemies: 'goblin:4,ogre:1' }).faction.id, 'goblins');
    // Locking what was rolled doesn't change who they are, unless they are more like another group.
    const same = make({ seed, enemies: enemies.map(({ id, count }) => `${id}:${count}`).join() });
    assert.equal(same.faction.id, faction.id);
  }
  assert.ok(make({ level: 1, enemies: 'troll:1' }).notes.some((note) => note.includes('hits very hard')));
  assert.equal(make({ level: 1, enemies: 'vampire:3' }).balance.rating.id, 'overwhelming');
});

test('the same seed gives the same fight, and locking what came up changes nothing', () => {
  for (const e of many(80)) {
    assert.deepEqual(make({ seed: e.seed }), e);
    const picks = { start: e.start.id, aim: e.aim.id, twist: e.twist.id, hazard: e.hazard.id };
    for (const [key, value] of Object.entries(picks)) assert.deepEqual(make({ seed: e.seed, [key]: value }), e, key);
    const { enemies, group } = make({ seed: e.seed, place: e.place.id, faction: e.faction.id });
    assert.equal(group, e.group);
    assert.deepEqual(enemies, e.enemies);
  }
});

test('rolling one part again leaves the enemies alone', () => {
  for (const part of ['start', 'aim', 'twist', 'hazard']) for (const e of many(30)) {
    const again = make({ seed: e.seed, rerolls: `${part}:1` });
    assert.equal(again.group, e.group);
    assert.equal(again.place.id, e.place.id);
  }
});

test('everything suits who is there and where it is', () => {
  for (const e of many(1500)) {
    const place = places.find((p) => p.id === e.place.id);
    const faction = factions.find((f) => f.id === e.faction.id);
    const hazard = hazards.find((h) => h.id === e.hazard.id);
    assert.ok(!faction.only || faction.only.includes(place.id));
    if (!place.deep) assert.ok(e.enemies.every(({ id }) => !creatures.get(id).swims), e.title);
    if (hazard.id !== 'none') assert.ok(place.hazards.includes(hazard.id) && (!hazard.outdoors || place.outdoors), e.title);
    const talks = !faction.mindless && e.enemies.some(({ id }) => creatures.get(id).talks);
    for (const [list, { id }] of [[starts, e.start], [aims, e.aim], [twists, e.twist]]) {
      const entry = list.find((x) => x.id === id);
      if (entry.wits) assert.ok(talks, `${id}: ${e.group}`);
      if (entry.group) assert.ok(size(e) > 2, `${id}: ${e.group}`);
      if (entry.indoors) assert.ok(!place.outdoors, id);
      if (entry.drop) assert.ok(place.drop, id);
      assert.ok(!entry.notFor?.includes(faction.id), id);
    }
    // Nobody sees an ambush, and everybody else is read out and underlined.
    const facts = e.readAloudParts.flat().filter((part) => part.fact).map((part) => part.text);
    assert.equal(facts.includes(spokenGroup(e.enemies)), e.start.id !== 'ambush');
    assert.doesNotMatch(toMarkdown(e), /\{\{|\[\[|\]\]|undefined|\[\w+\]/, e.title);
  }
});

test('the library holds together', () => {
  for (const list of [starts, aims, twists, hazards, places, factions]) assert.equal(new Set(list.map((e) => e.id)).size, list.length);
  for (const { members } of factions) for (const { name } of members) {
    const creature = [...creatures.values()].find((c) => c.name === name);
    assert.ok(creature.description && creature.statblock && CR_XP[creature.cr], name);
  }
  for (const place of places) {
    for (const id of place.hazards) assert.ok(hazards.some((h) => h.id === id), `${place.id}: ${id}`);
    for (const { name } of place.features) {
      // In the same words, or near enough: "a stone gallery" is the raised gallery.
      const words = name.toLowerCase().replace(/^the /, '').split(' ');
      assert.ok(words.some((word) => place.scene.toLowerCase().includes(word)), `${place.id}: ${name}`);
    }
  }
  assert.deepEqual(['Wolf', 'Knife in the Dark', 'Swarm of Rats', 'Mummy', 'Lizardfolk', 'Green Hag'].map(plural), ['Wolves', 'Knives in the Dark', 'Swarms of Rats', 'Mummies', 'Lizardfolk', 'Green Hags']);
  assert.equal(totalXp([{ cr: '1/4', count: 4 }]), 200);
});

test('bad options are named', () => {
  for (const [key, value] of [['level', 21], ['level', '3.5'], ['partySize', 0], ['danger', 'silly'], ['enemies', 'goblin'], ['enemies', 'nobody:2'], ['enemies', 'goblin:0'], ['enemies', 'goblin:1,goblin:2'], ['rerolls', 'nothing:1'], ['seed', '<b>'], ['nonsense', 'x'], ['constructor', 'x'], ['title', { a: 1 }]]) {
    assert.throws(() => parseEncounter({ [key]: value }), (error) => error instanceof ParamError && Object.hasOwn(error.fields, key), `${key}=${value}`);
  }
  assert.equal(parseEncounter({ faction: 'random', level: '' }).level, 3);
});

test('the Markdown has everything', () => {
  const e = make({ seed: 'a', twist: 'fire', hazard: 'fog' });
  const text = toMarkdown(e);
  for (const part of [e.title, e.start.text, e.aim.text, e.twist.text, e.hazard.text, e.group, e.attribution, ...e.enemies.map((m) => m.description)]) assert.ok(text.includes(part), part);
  assert.doesNotMatch(text, /undefined|null|\[object/);
});

test('the API', async () => {
  const get = async (path, options) => {
    const response = await fetch(base + path, options);
    return { status: response.status, body: await response.json() };
  };
  const post = (body, type = 'application/json') => get('/api/v1/encounters', { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const { status, body } = await get('/api/v1/encounters?level=7&partySize=5&danger=high&seed=a');
  assert.equal(status, 200);
  assert.deepEqual([body.party, body.balance.rating.id], [{ level: 7, partySize: 5 }, 'high']);
  assert.deepEqual((await post({ level: 7, partySize: 5, danger: 'high', seed: 'a' })).body, body);
  assert.ok((await get('/api/v1/encounters?level=99')).body.error.fields.level);
  assert.equal((await get('/api/v1/encounters?level=99')).status, 400);
  assert.equal((await post('{oops')).status, 400);
  assert.equal((await post('{}', 'text/plain')).status, 415);
  assert.equal((await post({ seed: 'a'.repeat(40000) })).status, 413);
  assert.equal((await get('/api/v1/nothing')).status, 404);
  assert.ok((await get('/api/v1/options')).body.encounters.enemies.options.length > 150);
  assert.ok((await get('/api/v1/openapi.json')).body.paths['/api/v1/encounters']);
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await fetch(`${base}/../package.json`)).status, 404);
});

test('the site needs nothing from Node or anywhere else', () => {
  const root = new URL('../public/', import.meta.url);
  for (const file of readdirSync(root, { recursive: true }).filter((name) => name.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8'), /from 'node:|process\.|\bfetch\(/, file);
  }
});
