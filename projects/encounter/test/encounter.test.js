import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { creatures, factions, generateEncounter, membersOf, plural, themes } from '../public/encounters/encounter.js';
import { BUDGETS, CR_XP } from '../public/encounters/library/levels.js';
import { bossExtra, isTooStrong, limits, rate, totalXp } from '../public/encounters/balance.js';
import { ParamError, parseEncounter } from '../public/encounters/params.js';
import { partyText, toMarkdown } from '../public/markdown.js';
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

test('a party can be of mixed levels', () => {
  for (const levels of [[1, 1, 1, 2], [3, 5], [4, 4, 5, 6, 6], [1, 20], [2, 9, 14]]) for (const danger of DANGERS) for (const seed of ['a', 'b', 'c']) {
    const e = make({ levels: levels.join(), danger, seed });
    assert.deepEqual(e.party, { partySize: levels.length, levels });
    assert.equal(e.balance.rating.id, danger, `${levels} ${danger}: ${e.group}`);
    assert.ok(size(e) <= Math.max(3, levels.length * 2));
    const tooStrong = e.enemies.some(({ cr }) => isTooStrong(cr, Math.min(...levels)));
    assert.equal(Boolean(e.risk), tooStrong, e.group);
  }
  // Nothing that is fair to seven level 1s is hard for them and a level 20.
  const far = make({ levels: '20,1,1,1,1,1,1,1', danger: 'high', seed: 'a' });
  assert.ok(far.balance.rating.id !== 'high' && far.notes.some((note) => note.includes('nearest')), far.group);
  // The budget is what each of them brings.
  assert.deepEqual(limits([1, 3], 2), { low: 200, moderate: 300, high: 500, deadly: 650 });
  // All the same level is the same as saying it once, and then the other two don't matter.
  assert.deepEqual(make({ levels: '5,5,5', level: 9, partySize: 8, seed: 'a' }), make({ level: 5, partySize: 3, seed: 'a' }));
  assert.equal(partyText(make({ levels: '2,3,5' })), '3 at levels 2, 3 and 5');
  assert.equal(partyText(make({ levels: '4,4' })), '2 at level 4');
});

test('a mix that was asked for is the mix that comes up', () => {
  for (const mix of ['leader', 'few', 'horde', 'solo']) for (const e of many(60, { mix, level: 5 })) assert.equal(e.mix.id, mix, e.group);
  // Or it says why not: nothing here is worth this much by itself.
  for (const e of many(20, { mix: 'solo', level: 20, danger: 'deadly' })) assert.ok(e.mix.id !== 'solo' && e.balance.rating.id === 'deadly' && e.notes.some((note) => note.includes('One big enemy')), e.group);
});

test('a theme that was asked for is the theme that comes up, at any level', () => {
  let missed = 0, total = 0;
  for (const { id, name } of themes) for (const level of LEVELS) for (const danger of DANGERS) {
    const e = make({ theme: id, level, danger, seed: 'a' });
    const at = `${id} ${level} ${danger}: ${e.group}`;
    const own = membersOf(themes.find((t) => t.id === id));
    assert.equal(e.theme.id, id);
    assert.ok(e.enemies.length && e.enemies.every((enemy) => own.some((c) => c.id === enemy.id)), at);
    if (factions.some((f) => f.id === id)) {
      if (e.balance.rating.id !== danger) assert.ok(e.notes[0].includes(name) && e.notes[0].includes('nearest'), at);
      continue;
    }
    // The broad themes have something for everybody.
    total++;
    if (e.balance.rating.id !== danger) missed++;
  }
  assert.equal(missed, 0, `${missed} of ${total}`);
  // They are about more than one kind of creature.
  for (const theme of themes.filter((t) => !factions.includes(t))) assert.ok(new Set(membersOf(theme).map((c) => c.statblock.type)).size > 1 || theme.id === 'undead', theme.id);
  // It stays when the enemies are changed, and a link from when it was called a faction still works.
  assert.equal(make({ theme: 'winter', enemies: 'goblin:4' }).theme.id, 'winter');
  assert.deepEqual(make({ faction: 'orcs', seed: 'a' }), make({ theme: 'orcs', seed: 'a' }));
});

test('one big enemy can be stronger than usual, but only when it has to be, and it says so', () => {
  let bigger = 0;
  for (const level of LEVELS) for (let partySize = 1; partySize <= 8; partySize++) for (const danger of DANGERS) for (const seed of ['a', 'b']) {
    const e = make({ mix: 'solo', level, partySize, danger, seed });
    const at = `${level} ${partySize} ${danger}: ${e.group}`;
    const [{ cr }] = e.enemies;
    assert.equal(e.balance.rating.id, danger, at);
    assert.ok(!isTooStrong(cr, Number(level), bossExtra(Number(level))), at);
    assert.equal(Boolean(e.risk), isTooStrong(cr, Number(level)), at);
    assert.ok(!toMarkdown(e).includes('**Tactics:**') || size(e) > 1, at);
    if (!e.risk) continue;
    bigger++;
    assert.equal(e.mix.id, 'solo', at);
    assert.ok(toMarkdown(e).includes(`**Risky:** ${e.risk}`), at);
    // Never when any other mix was asked for, or none.
    for (const mix of ['', 'leader', 'few', 'horde']) assert.equal(make({ mix, level, partySize, danger, seed }).risk, null, at);
  }
  assert.ok(bigger > 100, `${bigger}`);
  assert.equal(make({ mix: 'solo', level: 5, danger: 'high', seed: 'a' }).enemies[0].cr, '8');
  // There is something big enough for a usual party at every level but the first, where nothing is worth the right amount.
  for (const level of LEVELS.slice(1)) assert.equal(make({ mix: 'solo', level, danger: 'high', seed: 'a' }).mix.id, 'solo', level);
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
  const e = make({ enemies: 'goblin:4,ogre:1', seed: 'a', danger: 'low' });
  assert.deepEqual(e.enemies.map(({ id, count }) => [id, count]), [['goblin', 4], ['ogre', 1]]);
  assert.equal(e.balance.xp, 650);
  assert.equal(e.balance.rating.id, 'moderate');
  assert.equal(e.group, '4 Goblins and Ogre');
  for (const { change, danger } of e.balance.adjustments) {
    assert.equal(rate(650 + change * 50, 3, 4).id, danger.id);
    assert.equal(rate(650 + (change - Math.sign(change)) * 50, 3, 4).id, 'moderate');
  }
  for (const { seed, theme, enemies } of many(60)) {
    assert.ok(['goblins', 'army'].includes(make({ seed, enemies: 'goblin:4,ogre:1' }).theme.id));
    // Locking what was rolled doesn't change who they are, unless they are more like another group.
    const same = make({ seed, enemies: enemies.map(({ id, count }) => `${id}:${count}`).join() });
    assert.equal(same.theme.id, theme.id);
  }
  assert.ok(make({ level: 1, enemies: 'troll:1' }).risk.startsWith('Troll hits very hard for level 1'));
  assert.equal(make({ level: 1, enemies: 'vampire:3' }).balance.rating.id, 'overwhelming');
});

test('the same seed gives the same fight, and locking its enemies keeps them', () => {
  for (const e of many(80)) {
    assert.deepEqual(make({ seed: e.seed }), e);
    const locked = make({ seed: e.seed, enemies: e.enemies.map(({ id, count }) => `${id}:${count}`).join() });
    assert.deepEqual({ ...locked, custom: false }, e);
  }
});

test('enemies belong together, and none of them need water', () => {
  const groups = new Set();
  for (const e of many(1500)) {
    const { members } = themes.find((t) => t.id === e.theme.id);
    assert.ok(e.enemies.every(({ name }) => members.some((m) => m.name === name)), e.group);
    assert.ok(e.enemies.every(({ id }) => !creatures.get(id).swims), e.group);
    assert.doesNotMatch(toMarkdown(e), /undefined|\[\w+\]/, e.group);
    groups.add(e.theme.id);
  }
  assert.ok(groups.size > themes.length * 0.8, `only ${groups.size} themes come up`);
});

test('there is nothing about the place or the story, and old links still work', () => {
  const old = make({ seed: 'a', title: 'The Long Night', place: 'rooftops', start: 'ambush', aim: 'x', twist: 'fire', hazard: 'fog', rerolls: 'start:1,enemies:2' });
  assert.deepEqual(old, make({ seed: 'a' }));
  for (const key of ['title', 'place', 'start', 'aim', 'twist', 'hazard', 'readAloud']) assert.ok(!Object.hasOwn(old, key), key);
});

test('the library holds together', () => {
  assert.equal(new Set(themes.map((e) => e.id)).size, themes.length);
  assert.ok(themes.length > factions.length && themes.every(({ name, style }) => name && style));
  for (const { members } of themes) for (const { name } of members) {
    const creature = [...creatures.values()].find((c) => c.name === name);
    assert.ok(creature.description && creature.statblock && CR_XP[creature.cr], name);
  }
  assert.deepEqual(['Wolf', 'Knife in the Dark', 'Swarm of Rats', 'Mummy', 'Lizardfolk', 'Green Hag'].map(plural), ['Wolves', 'Knives in the Dark', 'Swarms of Rats', 'Mummies', 'Lizardfolk', 'Green Hags']);
  assert.equal(totalXp([{ cr: '1/4', count: 4 }]), 200);
});

test('bad options are named', () => {
  for (const [key, value] of [['level', 21], ['level', '3.5'], ['partySize', 0], ['danger', 'silly'], ['enemies', 'goblin'], ['enemies', 'nobody:2'], ['enemies', 'goblin:0'], ['enemies', 'goblin:1,goblin:2'], ['levels', '3,21'], ['levels', '3,,4'], ['levels', '1,1,1,1,1,1,1,1,1'], ['mix', 'silly'], ['theme', 'silly'], ['seed', '<b>'], ['nonsense', 'x'], ['constructor', 'x'], ['mix', { a: 1 }]]) {
    assert.throws(() => parseEncounter({ [key]: value }), (error) => error instanceof ParamError && Object.hasOwn(error.fields, key), `${key}=${value}`);
  }
  assert.equal(parseEncounter({ mix: 'random', level: '' }).level, 3);
});

test('the Markdown has everything', () => {
  const e = make({ seed: 'a' });
  const text = toMarkdown(e);
  for (const part of [partyText(e), e.theme.style, e.group, e.attribution, ...e.enemies.map((m) => m.description)]) assert.ok(text.includes(part), part);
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
  assert.deepEqual([body.party, body.balance.rating.id], [{ partySize: 5, levels: [7, 7, 7, 7, 7] }, 'high']);
  assert.deepEqual((await post({ level: 7, partySize: 5, danger: 'high', seed: 'a' })).body, body);
  assert.deepEqual((await get('/api/v1/encounters?levels=3,3,5')).body.party, { partySize: 3, levels: [3, 3, 5] });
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
    const code = readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8');
    assert.doesNotMatch(code, /from 'node:|process\./, file);
    // A PNG has the site's own styles and font inside it, so that one file loads them.
    if (file.replaceAll('\\', '/') !== 'kit/picture.js') assert.doesNotMatch(code, /\bfetch\(/, file);
  }
});
