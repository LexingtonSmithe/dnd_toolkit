import test, { after, before } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import { ancestries, generateNpc, people, REROLLABLE, rollNpc, TEXTS, trades } from '../public/npcs/npc.js';
import drives from '../public/npcs/library/drives.js';
import details from '../public/npcs/library/details.js';
import looks from '../public/npcs/library/looks.js';
import gear from '../public/npcs/library/gear.js';
import { CHOICES } from '../public/npcs/params.js';
import { armourClass, attack, cast, equip } from '../public/equip.js';
import { SPELLS } from '../public/spells.js';
import { ATTRIBUTION, statblock } from '../public/statblocks.js';
import { toMarkdown } from '../public/markdown.js';

const server = createServer();
let base;
before(() => new Promise((done) => server.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; done(); })));
after(() => server.close());
const get = async (path) => { const r = await fetch(base + path); return { status: r.status, body: await r.json() }; };
const post = async (body, type = 'application/json') => {
  const r = await fetch(`${base}/api/v1/npcs`, { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const many = (count, params = {}) => Array.from({ length: count }, (_, i) => generateNpc({ seed: `n${i}`, ...params }));
const textOf = (entry) => entry.text ?? entry.name ?? entry;

test('the library is consistent', () => {
  for (const { options } of Object.values(CHOICES)) assert.equal(new Set(options.map((o) => o.id)).size, options.length);
  const jobs = trades.flatMap((trade) => trade.occupations.map(textOf));
  assert.equal(new Set(jobs).size, jobs.length);
  for (const list of [drives.map((e) => e.want), ...Object.values(details),
    ...[looks, looks.hairless, looks.workClothes, looks.workSmells].flatMap((part) => Object.values(part)).filter(Array.isArray)]) {
    assert.equal(new Set(list.map(textOf)).size, list.length);
  }
  for (const { id } of ancestries) assert.ok(looks.bodies[id], id);
  for (const { id } of trades) assert.ok(looks.workClothes[id] && looks.workSmells[id], id);
  for (const { doing } of trades) assert.equal(new Set([...doing, ...details.doing]).size, doing.length + details.doing.length);
  for (const { want } of drives) assert.match(want, /^to /);
  const names = ancestries.flatMap((a) => [a.she, a.he, a.any].flatMap((list) => list ?? []));
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) < i), []);
});

test('every text is filled in, whoever it is about', () => {
  // Checked at the source, so that nothing depends on it having been rolled.
  const words = new Set(Object.keys(people.pronouns[0].words));
  for (const file of readdirSync(new URL('../public/npcs/library/', import.meta.url))) {
    if (file === 'names.js') continue;
    const source = readFileSync(new URL(`../public/npcs/library/${file}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    for (const [, key] of source.matchAll(/\{\{(\w+)\}\}/g)) assert.ok(words.has(key), `${file}: ${key}`);
  }
  for (const { id, text } of [...people.moods, ...people.dispositions]) assert.doesNotMatch(text, /[^{]\b(they|their|them)\b[^}]/, id);
  for (const { id: pronouns } of people.pronouns) for (const npc of many(480, { pronouns })) {
    assert.doesNotMatch(JSON.stringify(npc), /\{\{|undefined/);
    for (const key of Object.keys(TEXTS)) assert.ok(npc[key], key);
    assert.doesNotMatch(npc.secret, /[.?!] [a-z]/);
    assert.ok(statblock(npc.statblock));
  }
});

test('every choice is kept, and the rest is rolled fairly', () => {
  for (const [key, { options }] of Object.entries(CHOICES)) {
    for (const { id } of options) {
      const npc = generateNpc({ seed: 'a', [key]: id });
      assert.equal(npc[key].id, id);
      assert.ok(npc.name && npc.look && npc.occupation, `${key} ${id}`);
    }
  }
  const count = {};
  for (const npc of many(2400)) (count[npc.ancestry.id] ??= []).push(npc);
  for (const { id } of ancestries) assert.ok(count[id].length > 120 && count[id].length < 280, `${id} ${count[id].length}`);
});

test('locking what was rolled changes nothing else', () => {
  const keys = Object.keys(CHOICES);
  for (let i = 0; i < 300; i++) {
    const rerolls = { name: i % 4, occupation: i % 7, look: i % 5, mood: i % 3, power: i % 3 };
    const { npc, raw } = rollNpc({ seed: `l${i}`, rerolls });
    const pinned = Object.fromEntries(keys.filter((key) => npc[key]).map((key) => [key, npc[key].id]));
    assert.deepEqual(generateNpc({ seed: `l${i}`, rerolls, ...pinned }), npc);
    for (const key of Object.keys(pinned)) assert.deepEqual(generateNpc({ seed: `l${i}`, rerolls, [key]: pinned[key] }), npc, key);
    assert.deepEqual(generateNpc({ seed: `l${i}`, rerolls, ...raw }), npc);
  }
});

test('anything can be given instead of rolled', () => {
  for (const key of Object.keys(TEXTS)) {
    const plain = generateNpc({ seed: 'g' });
    const given = generateNpc({ seed: 'g', [key]: 'Something of my own' });
    assert.equal(given[key], 'Something of my own');
    for (const other of Object.keys(TEXTS)) if (other !== key) assert.equal(given[other], plain[other], other);
  }
  // A profession brings its own clothes and stat block, whoever has it.
  for (const origin of ['farm', 'lava-caves']) {
    for (const [occupation, trade] of [['enforcer', 'crime'], ['tailor', 'craft'], ['cattle farmer', 'land']]) assert.equal(generateNpc({ origin, occupation }).trade.id, trade);
  }
  const npc = generateNpc({ seed: 'g', pronouns: 'she', want: 'to find {{their}} hat', secret: '{{nope}} {{they}} {{are}} here. {{they}} know{{s}}' });
  assert.equal(npc.want, 'to find her hat');
  assert.equal(npc.secret, '{{nope}} she is here. She knows');
  assert.match(generateNpc({ seed: 'g', look: 'a kettle' }).impression, /with a kettle\./);
});

test('people make sense', () => {
  for (const npc of many(1500)) {
    if (['dragonborn', 'goblin'].includes(npc.ancestry.id)) assert.match(npc.hair, /^none/);
    if (npc.ancestry.id === 'dragonborn') assert.doesNotMatch(npc.face, /freckle|sunburnt|dimples/);
    if (npc.age.id === 'young') assert.doesNotMatch(`${npc.occupation} ${npc.hair}`, /retired|grey|white, /);
    if (npc.age.id === 'elderly') assert.doesNotMatch(npc.occupation, /apprentice wizard/);
    // The motive is one story.
    const { raw } = rollNpc({ seed: npc.seed });
    assert.ok(drives.some((d) => d.fear === raw.fear && d.want === raw.want));
  }
  // Heights and ages suit the ancestry.
  for (const npc of many(200, { ancestry: 'halfling' })) assert.match(npc.height, /^[23] ft \d+ in, .* for a halfling$/);
  for (const npc of many(200, { ancestry: 'elf', age: 'young' })) assert.ok(parseInt(npc.years, 10) > 150, npc.years);
  for (const npc of many(200, { age: 'young' })) assert.ok(parseInt(npc.years, 10) >= 18, npc.years);
  assert.equal(generateNpc({ name: 'Old Moth' }).short, 'Old Moth');
  assert.equal(generateNpc({ name: 'Wren Ashdown' }).short, 'Wren');
});

test('nobody in a cast is like anybody else, however often they are rolled again', () => {
  for (let i = 0; i < 300; i++) {
    const cast = [0, 1, 2].map((index) => generateNpc({ seed: `c${i}`, slot: `p${index}`, cast: { index, size: 3 }, turn: (i * index) % 5 }));
    assert.equal(new Set(cast.map((n) => n.name.split(' ')[0])).size, 3);
    for (const key of ['look', 'voice', 'habit']) assert.equal(new Set(cast.map((n) => n[key])).size, 3, key);
  }
  const alone = generateNpc({ seed: 'z', slot: 'p1', cast: { index: 1, size: 3 }, moods: ['smug'] });
  assert.equal(alone.mood.id, 'smug');
});

test('rolling a part again leaves the rest alone', () => {
  const plain = generateNpc({ seed: 'r' });
  for (const key of ['name', 'height', 'build', 'years', 'face', 'eyes', 'hair', 'clothes', 'grooming', 'smell', 'look', 'weapons', 'armour', 'magic', 'languages', 'voice', 'habit', 'trait', 'flaw', 'bond', 'reason', 'carries', 'drive']) {
    // Something plain can be in a list twice, so it may take another go to change.
    const changed = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => generateNpc({ seed: 'r', rerolls: { [key]: count } }))
      .map((next) => Object.keys(TEXTS).filter((text) => next[text] !== plain[text])).find((parts) => parts.length);
    assert.deepEqual(changed, key === 'drive' ? ['want', 'secret', 'fear'] : [key]);
  }
  const powers = (occupation) => [0, 1, 2, 3].map((power) => generateNpc({ occupation, rerolls: { power } }).power.id);
  assert.deepEqual(powers('baker'), ['harmless', 'capable', 'dangerous', 'harmless']);
  assert.deepEqual(powers('city guard'), ['capable', 'dangerous', 'harmless', 'capable']);
  // Everything that can be chosen can be rolled again. What they work in goes with their occupation.
  assert.deepEqual(Object.keys(CHOICES).filter((key) => !REROLLABLE.includes(key)), ['trade']);
  assert.ok(REROLLABLE.every((key) => /^[a-z]+$/.test(key)));
});

test('what somebody is to the party is left to whoever asked for them', () => {
  const everybody = many(500);
  for (const npc of everybody) assert.ok(!Object.hasOwn(npc, 'role') && !Object.hasOwn(npc, 'type'));
  // Nor is any mood kept for a certain kind of person.
  assert.equal(new Set(everybody.map((npc) => npc.mood.id)).size, people.moods.length);
  for (const npc of many(50, { moods: ['calm'] })) assert.equal(npc.mood.id, 'calm');
});

test('magic comes with the numbers to use it', () => {
  const commoner = statblock('Commoner');
  const known = (magic, block = commoner) => equip(block, { weapons: 'a club', armour: 'none', magic });
  const listed = (block) => [...block.actions, ...(block.reactions ?? [])].map(({ name }) => name).filter((name) => /at will|1\/Day/.test(name));
  const used = new Set();
  for (const text of [...gear.magic, ...Object.values(gear.workMagic).flat()]) {
    const spells = listed(known(text));
    assert.ok(spells.length >= 1 && spells.length <= 2, text); // "a spell or two"
    spells.forEach((name) => used.add(name.replace(/ \(.*/, '').toLowerCase()));
  }
  assert.deepEqual([...used].sort(), Object.keys(SPELLS).sort());
  for (const name of Object.keys(SPELLS)) assert.doesNotMatch(cast(name, commoner).text, /undefined|NaN/, name);
  assert.deepEqual(listed(known('dancing lights')), ['Dancing Lights (at will)']);
  assert.match(cast('fire bolt', commoner).text, /\+2 to hit, range 120 ft\., one target\. Hit: 5 \(1d10\) fire/);
  assert.match(cast('charm person', commoner).text, /DC 10 Wisdom/);
  assert.equal(known('shield').reactions[0].name, 'Shield (1/Day)');
  assert.equal(known('shield').ac, 10); // the spell isn't one they carry
  assert.deepEqual(listed(known('none')), []);
  // Whoever has a list of spells doesn't get another.
  assert.deepEqual(listed(known('fire bolt', statblock('Mage'))), []);
});

test('how helpful they are has nothing to do with their mood', () => {
  const pairs = new Set(many(3000).map((npc) => `${npc.mood.id} ${npc.disposition.id}`));
  assert.equal(pairs.size, people.moods.length * people.dispositions.length);
  const plain = generateNpc({ seed: 'd' });
  const other = generateNpc({ seed: 'd', rerolls: { disposition: 1 } });
  assert.notEqual(other.disposition.id, plain.disposition.id);
  assert.deepEqual({ ...other, disposition: plain.disposition }, plain);
});

test('anybody can have any profession', () => {
  // Where they grew up changes nothing else.
  for (let i = 0; i < 50; i++) for (const { id } of people.origins) {
    const [here, there] = ['village', id].map((origin) => ({ ...generateNpc({ seed: `j${i}`, origin }), origin: null }));
    assert.deepEqual(there, here);
  }
});

test('gear comes from the profession', () => {
  const blocks = new Set([gear.civilian, ...gear.fighters.map((fighter) => fighter.blocks)].flat());
  for (const name of blocks) assert.ok(statblock(name), name);
  assert.deepEqual(Object.keys(gear.blocks).sort(), [...blocks].sort());
  assert.deepEqual(Object.keys(gear.work).sort(), trades.map(({ id }) => id).sort());
  const jobs = trades.flatMap((trade) => trade.occupations.map(textOf));
  const fighting = gear.fighters.flatMap((fighter) => fighter.jobs);
  assert.equal(new Set(fighting).size, fighting.length);
  for (const job of fighting) assert.ok(jobs.includes(job), job);
  for (const { blocks: ladder } of [...gear.fighters, { blocks: gear.civilian }]) assert.ok(ladder.length === 3);

  // However well they fight, a cheese maker has no spear.
  for (const { id: power } of people.powers) for (const npc of many(100, { occupation: 'cheese maker', power })) {
    assert.doesNotMatch(npc.weapons, /spear|shield|great|heavy/);
    assert.match(npc.armour, /^none|leather/);
  }
  const everybody = many(2000);
  const share = (test) => everybody.filter(test).length / everybody.length;
  assert.ok(share((npc) => npc.statblock === 'Commoner') > 0.7);
  assert.ok(share((npc) => /^none|leather/.test(npc.armour)) > 0.9);
  assert.ok(share((npc) => /fists|dagger|club|quarterstaff/.test(npc.weapons)) > 0.65);
  // Not everybody is a peasant.
  const commoners = everybody.filter((npc) => npc.statblock === 'Commoner');
  const special = (npc) => [/fists|dagger|club|quarterstaff|crook/.test(npc.weapons) ? 0 : 1, npc.magic.startsWith('none') ? 0 : 1];
  for (const part of [0, 1]) {
    const some = commoners.filter((npc) => special(npc)[part]).length / commoners.length;
    assert.ok(some > 0.14 && some < 0.26, `${part}: ${some}`);
  }
  // Spells are for the DM to know.
  for (const npc of everybody.slice(0, 200)) assert.equal(generateNpc({ seed: npc.seed, magic: 'a very obvious spell' }).impression, npc.impression);
  // Whatever simple thing they have, it is somewhere on them.
  const places = Object.values(gear.places).flat().map((place) => place.replace('{{their}}', '\\w+'));
  for (const npc of everybody.filter(({ statblock: name, weapons }) => name === 'Commoner' && !weapons.startsWith('none'))) assert.match(npc.weapons, new RegExp(`(${places.join('|')})$`));
  // Most lines are plain.
  assert.ok(share((npc) => !npc.languages.includes(', and ') && !npc.languages.includes(', with ')) > 0.7);
  for (const npc of everybody) {
    const { hidden, languages } = gear.blocks[npc.statblock];
    assert.equal(npc.impression.includes(npc.weapons), !hidden && !npc.weapons.startsWith('none'));
    assert.ok(npc.languages.startsWith('Common') && npc.languages.match(/[A-Z]\w+/g).length >= Math.max(2, languages), npc.languages);
  }
});

test('attacks and AC come from the gear', () => {
  const isAttack = ({ name, text }) => /Weapon Attack/.test(text) && name !== 'Shield Bash';
  const names = (block) => block.actions.filter(isAttack).map(({ name }) => name);
  // The sums give what the rules do for every weapon and armour in the stat blocks.
  const sums = (text) => text.match(/[+−]\d+ to hit|\d+ \(\d+d\d+[^)]*\)/g);
  for (const name of Object.keys(gear.blocks)) {
    const block = statblock(name);
    for (const action of block.actions.filter(isAttack)) {
      const made = sums(attack(action.name.toLowerCase(), block).text);
      assert.deepEqual(made.slice(0, 2), sums(action.text.replace(' (+4 to hit with shillelagh)', '')).slice(0, 2), `${name} ${action.name}`);
    }
    const [worn = ''] = /(?<=\().*(?=\))/.exec(block.armour) ?? [];
    const parts = worn.split(', ').filter((part) => part && !/^with|shield/.test(part));
    assert.equal(armourClass(parts, worn.includes('shield'), block).ac, block.ac, name);
  }
  // Nothing is left unread: every line names a weapon, and armour changes the AC.
  for (const text of [...gear.simple, ...gear.good, ...Object.values(gear.work).flat(), ...Object.values(gear.blocks).flatMap((kit) => kit.weapons ?? [])]) {
    assert.ok(!names(equip(statblock('Commoner'), { weapons: text, armour: 'none' })).includes('Improvised Weapon'), text);
  }
  for (const text of [...gear.simpleArmour, ...Object.values(gear.blocks).flatMap((kit) => kit.armour ?? [])]) {
    assert.equal(equip(statblock('Commoner'), { weapons: 'a club', armour: text }).ac === 10, text.startsWith('none'), text);
  }
  const commoner = (weapons, armour = 'none') => equip(statblock('Commoner'), { weapons, armour });
  assert.match(commoner('none, just fists').actions[0].text, /\+2 to hit.* 2 \(1d4\) bludgeoning/);
  assert.deepEqual(names(commoner('none, just fists')), ['Punch']);
  assert.deepEqual(names(commoner('two daggers and a heavy crossbow')), ['Dagger', 'Heavy Crossbow']);
  assert.deepEqual(names(commoner('an angry goose')), ['Improvised Weapon']);
  assert.equal(commoner('a spear and a shield', 'a chain shirt').armour, '15 (chain shirt, shield)');
  // A stat block's own gear leaves it as it is.
  const guard = statblock('Guard');
  assert.deepEqual(equip(guard, { weapons: 'a spear and a shield', armour: 'a chain shirt' }), guard);
  const assassin = equip(statblock('Assassin'), { weapons: 'a shortsword', armour: 'studded leather armour' });
  assert.match(assassin.actions[0].text, /makes two attacks/);
  assert.match(assassin.actions[1].text, /poison/);
});

test('the API', async () => {
  const { status, body } = await get('/api/v1/npcs?mood=smug&ancestry=elf&seed=a&want=a%20quiet%20life');
  assert.equal(status, 200);
  assert.equal(body.ancestry.name, 'Elf');
  assert.equal(body.want, 'a quiet life');
  assert.ok(body.statblock.actions.length && body.attribution);
  assert.deepEqual((await post({ mood: 'smug', ancestry: 'elf', seed: 'a', want: 'a quiet life' })).body, body);
  assert.equal(Object.keys((await get('/api/v1/options')).body.npcs).length, Object.keys(CHOICES).length + Object.keys(TEXTS).length + 2);
  assert.ok((await get('/api/v1/openapi.json')).body.paths['/api/v1/npcs']);
  const bad = await get('/api/v1/npcs?mood=purple&origin=moon&nope=1&seed=%3Cb%3E&rerolls=x&role=ally&villain=true');
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields).sort(), ['mood', 'nope', 'origin', 'rerolls', 'role', 'seed', 'villain']);
  assert.equal((await post('{oops')).status, 400);
  assert.equal((await post('[]')).status, 400);
  assert.equal((await post({ mood: { a: 1 } })).status, 400);
  assert.equal((await post({ want: 'a'.repeat(201) })).status, 400);
  assert.equal((await post('{}', 'text/plain')).status, 415);
  assert.equal((await post({ seed: 'a'.repeat(40000) })).status, 413);
  assert.equal((await get('/api/v1/__proto__')).status, 404);
});

test('the site and its security headers', async () => {
  for (const [path, type] of [['/', 'text/html'], ['/app.js', 'text/javascript'], ['/npcs/npc.js', 'text/javascript'], ['/kit/kit.css', 'text/css']]) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    assert.ok(r.headers.get('content-type').startsWith(type));
    assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
  }
  assert.equal((await fetch(`${base}/..%2fpackage.json`)).status, 404);
});

test('the npcs folder needs nothing outside it', () => {
  for (const file of readdirSync(new URL('../public/npcs/', import.meta.url), { recursive: true }).filter((name) => name.endsWith('.js'))) {
    const source = readFileSync(new URL(`../public/npcs/${file.replaceAll('\\', '/')}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /from '\.\.\/|document\.|window\./, file);
  }
});

test('the Markdown download has everything', () => {
  const npc = generateNpc({ seed: 'm', pronouns: 'she' });
  const text = toMarkdown(npc, statblock(npc.statblock), ATTRIBUTION, 'Owes us money');
  for (const key of ['name', 'voice', 'habit', 'impression']) assert.ok(text.replaceAll('> ', '').replaceAll('>', '').includes(npc[key]), key);
  assert.match(text, /Owes us money/);
  assert.doesNotMatch(text, /undefined|\[object/);
});
