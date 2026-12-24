import test, { after, before } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import { ancestries, generateNpc, people, REROLLABLE, ROLE_PARTS, rollNpc, TEXTS, trades, villains } from '../public/npcs/npc.js';
import { villainNames } from '../public/npcs/library/names.js';
import drives from '../public/npcs/library/drives.js';
import details from '../public/npcs/library/details.js';
import looks from '../public/npcs/library/looks.js';
import gear from '../public/npcs/library/gear.js';
import { CHOICES } from '../public/npcs/params.js';
import { armourClass, attack, equip } from '../public/equip.js';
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
  for (const { blocks } of trades) assert.ok(blocks.length === 3 && blocks.every(statblock));
  for (const { trade } of villains.types) assert.ok(trades.some((t) => t.id === trade));
  for (const { moods } of people.roles) for (const mood of moods) assert.ok(people.moods.some((m) => m.id === mood));
  for (const list of [...Object.values(drives).map((d) => d.map((e) => e.want)), ...Object.values(details),
    ...[looks, looks.hairless, looks.workClothes, looks.workSmells].flatMap((part) => Object.values(part)).filter(Array.isArray)]) {
    assert.equal(new Set(list.map(textOf)).size, list.length);
  }
  for (const { id } of ancestries) assert.ok(looks.bodies[id], id);
  for (const { id } of trades) assert.ok(looks.workClothes[id] && looks.workSmells[id], id);
  for (const { doing } of trades) assert.equal(new Set([...doing, ...details.doing]).size, doing.length + details.doing.length);
  for (const { want } of Object.values(drives).flat()) assert.match(want, /^to /);
  const names = [...ancestries, villainNames].flatMap((a) => [a.she, a.he, a.any].flatMap((list) => list ?? []));
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) < i), []);
});

test('every text is filled in, whoever it is about', () => {
  // Checked at the source, so that nothing depends on it having been rolled.
  const words = new Set(Object.keys(people.pronouns[0].words));
  for (const file of readdirSync(new URL('../public/npcs/library/', import.meta.url))) {
    if (file === 'names.js') continue;
    const source = readFileSync(new URL(`../public/npcs/library/${file}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    for (const [, key] of source.matchAll(/\{\{(\w+)\}\}/g)) assert.ok(words.has(key), `${file}: ${key}`);
    // A bare "they" would be wrong for anybody else.
    if (file === 'villains.js') assert.doesNotMatch(source, /[^{]\bthey\b[^}]/);
  }
  for (const { id, text } of people.moods) assert.doesNotMatch(text, /[^{]\b(they|their|them)\b[^}]/, id);
  for (const { id: role } of people.roles) for (const { id: pronouns } of people.pronouns) for (const npc of many(80, { role, pronouns })) {
    assert.doesNotMatch(JSON.stringify(npc), /\{\{|undefined/);
    for (const key of Object.keys(TEXTS)) assert.ok(npc[key], key);
    assert.doesNotMatch(npc.secret, /[.?!] [a-z]/);
    assert.ok(statblock(npc.statblock));
  }
});

test('every choice is kept, and the rest is rolled fairly', () => {
  for (const [key, { options }] of Object.entries(CHOICES)) {
    for (const { id } of options) {
      const npc = generateNpc({ seed: 'a', ...(key === 'type' && { role: 'villain' }), [key]: id });
      assert.equal(npc[key].id, id);
      assert.ok(npc.name && npc.look && npc.occupation, `${key} ${id}`);
    }
  }
  const count = Object.groupBy(many(2400), (npc) => npc.ancestry.id);
  for (const { id } of ancestries) assert.ok(count[id].length > 120 && count[id].length < 280, `${id} ${count[id].length}`);
});

test('locking what was rolled changes nothing else', () => {
  const keys = Object.keys(CHOICES);
  for (let i = 0; i < 300; i++) {
    const rerolls = { name: i % 4, occupation: i % 7, look: i % 5, mood: i % 3, power: i % 3 };
    const { npc, raw } = rollNpc({ seed: `l${i}`, rerolls });
    const pinned = Object.fromEntries(keys.filter((key) => npc[key]).map((key) => [key, npc[key].id]));
    assert.deepEqual(generateNpc({ seed: `l${i}`, rerolls, ...pinned }), npc);
    for (const key of Object.keys(pinned)) assert.deepEqual(generateNpc({ seed: `l${i}`, rerolls, role: pinned.role, [key]: pinned[key] }), npc, key);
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
  for (const role of ['ally', 'patron', 'goon']) for (const origin of ['farm', 'lava-caves']) {
    for (const [occupation, trade] of [['enforcer', 'crime'], ['tailor', 'craft'], ['cattle farmer', 'land']]) assert.equal(generateNpc({ role, origin, occupation }).trade.id, trade);
  }
  const npc = generateNpc({ seed: 'g', pronouns: 'she', want: 'to find {{their}} hat', secret: '{{nope}} {{they}} {{are}} here. {{they}} know{{s}}' });
  assert.equal(npc.want, 'to find her hat');
  assert.equal(npc.secret, '{{nope}} she is here. She knows');
  assert.match(generateNpc({ seed: 'g', look: 'a kettle' }).impression, /with a kettle\./);
});

test('people make sense', () => {
  for (const npc of many(1500)) {
    if (['dragonborn', 'goblin'].includes(npc.ancestry.id)) assert.match(npc.hair, /^none, but /);
    if (npc.ancestry.id === 'dragonborn') assert.doesNotMatch(npc.face, /freckle|sunburnt|dimples/);
    if (npc.age.id === 'young') assert.doesNotMatch(`${npc.occupation} ${npc.hair}`, /retired|grey|white, /);
    if (npc.age.id === 'elderly') assert.doesNotMatch(npc.occupation, /apprentice wizard/);
    // The motive is one story.
    const { raw } = rollNpc({ seed: npc.seed });
    assert.ok(Object.values(drives).flat().some((d) => d.fear === raw.fear && d.want === raw.want));
  }
  // Heights and ages suit the ancestry.
  for (const npc of many(200, { ancestry: 'halfling' })) assert.match(npc.height, /^[23] ft \d+ in, .* for a halfling$/);
  for (const npc of many(200, { ancestry: 'elf', age: 'young' })) assert.ok(parseInt(npc.years, 10) > 150, npc.years);
  for (const npc of many(200, { age: 'young' })) assert.ok(parseInt(npc.years, 10) >= 18 || npc.type?.id === 'cursed', npc.years);
  assert.match(generateNpc({ role: 'villain', type: 'cursed' }).years, /centuries/);
  for (const npc of many(300, { role: 'villain', pronouns: 'she' })) assert.doesNotMatch(npc.name, /^(Lord|Brother|Father|Mister) /);
  assert.equal(generateNpc({ role: 'villain', name: 'Old Moth' }).short, 'Old Moth');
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
  for (const key of ['name', 'height', 'build', 'years', 'face', 'eyes', 'hair', 'clothes', 'grooming', 'smell', 'look', 'weapons', 'armour', 'languages', 'voice', 'habit', 'trait', 'flaw', 'bond', 'reason', 'carries', 'drive']) {
    const next = generateNpc({ seed: 'r', rerolls: { [key]: 1 } });
    const changed = Object.keys(TEXTS).filter((text) => next[text] !== plain[text]);
    assert.deepEqual(changed, key === 'drive' ? ['want', 'secret', 'fear'] : [key]);
  }
  const powers = (occupation) => [0, 1, 2, 3].map((power) => generateNpc({ occupation, rerolls: { power } }).power.id);
  assert.deepEqual(powers('baker'), ['harmless', 'capable', 'dangerous', 'harmless']);
  assert.deepEqual(powers('city guard'), ['capable', 'dangerous', 'harmless', 'capable']);
  // Everything that can be chosen can be rolled again. What they work in goes with their occupation.
  assert.deepEqual(Object.keys(CHOICES).filter((key) => !REROLLABLE.includes(key)), ['trade']);
  assert.ok(REROLLABLE.every((key) => /^[a-z]+$/.test(key)));
});

test('villains only come up when asked for, and goons do at random', () => {
  const roles = new Set(many(500).map((npc) => npc.role.id));
  assert.deepEqual([...roles].sort(), ['ally', 'goon', 'neutral', 'patron', 'rival']);
  assert.equal(generateNpc({ role: 'villain' }).role.id, 'villain');
});

test('anybody can have any profession', () => {
  const roles = people.roles.filter((role) => !role.asked);
  for (let i = 0; i < 200; i++) assert.equal(new Set(roles.map(({ id }) => generateNpc({ seed: `j${i}`, role: id }).occupation)).size, 1);
  // Nor does where they grew up change anything else.
  for (let i = 0; i < 50; i++) for (const { id } of people.origins) {
    const [here, there] = ['village', id].map((origin) => ({ ...generateNpc({ seed: `j${i}`, origin }), origin: null }));
    assert.deepEqual(there, here);
  }
});

test('gear comes from the profession', () => {
  const blocks = new Set(trades.flatMap((trade) => trade.blocks));
  assert.deepEqual(Object.keys(gear.blocks).sort(), [...blocks].sort());
  assert.deepEqual(Object.keys(gear.work).sort(), trades.map(({ id }) => id).sort());
  const jobs = trades.flatMap((trade) => trade.occupations.map(textOf));
  const fighting = gear.fighters.flatMap((fighter) => fighter.jobs);
  assert.equal(new Set(fighting).size, fighting.length);
  for (const job of fighting) assert.ok(jobs.includes(job), job);
  for (const { blocks: ladder } of [...gear.fighters, { blocks: gear.civilian }]) assert.ok(ladder.length === 3 && ladder.every((name) => blocks.has(name)));

  // Whatever their role, and however well they fight, a cheese maker has no spear.
  for (const { id: role } of people.roles.filter((one) => !one.asked)) for (const { id: power } of people.powers) for (const npc of many(20, { occupation: 'cheese maker', role, power })) {
    assert.match(npc.weapons, /fists|dagger|club|quarterstaff/);
    assert.match(npc.armour, /^none|leather/);
  }
  const everybody = many(2000);
  const share = (test) => everybody.filter(test).length / everybody.length;
  assert.ok(share((npc) => npc.statblock === 'Commoner') > 0.7);
  assert.ok(share((npc) => /^none|leather/.test(npc.armour)) > 0.9);
  assert.ok(share((npc) => /fists|dagger|club|quarterstaff/.test(npc.weapons)) > 0.75);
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
  for (const text of [...gear.simple, ...Object.values(gear.work).flat(), ...Object.values(gear.blocks).flatMap((kit) => kit.weapons ?? [])]) {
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

test('a new role can leave everything else alone', () => {
  const others = people.roles.filter((role) => !role.asked);
  for (const was of others) for (const now of others) for (const npc of many(20, { role: was.id })) {
    const rolledFor = Object.fromEntries(ROLE_PARTS.map((part) => [part, was.id]));
    assert.deepEqual(generateNpc({ seed: npc.seed, role: now.id, rolledFor }), { ...npc, role: { id: now.id, name: now.name } });
  }
});

test('the API', async () => {
  const { status, body } = await get('/api/v1/npcs?role=villain&ancestry=elf&seed=a&want=a%20quiet%20life');
  assert.equal(status, 200);
  assert.equal(body.ancestry.name, 'Elf');
  assert.equal(body.want, 'a quiet life');
  assert.ok(body.statblock.actions.length && body.attribution);
  assert.deepEqual((await post({ role: 'villain', ancestry: 'elf', seed: 'a', want: 'a quiet life' })).body, body);
  assert.equal(Object.keys((await get('/api/v1/options')).body.npcs).length, Object.keys(CHOICES).length + Object.keys(TEXTS).length + 3);
  assert.ok((await get('/api/v1/openapi.json')).body.paths['/api/v1/npcs']);
  const bad = await get('/api/v1/npcs?mood=purple&origin=moon&nope=1&seed=%3Cb%3E&rerolls=x&type=noble&rolledFor=mood:king');
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields).sort(), ['mood', 'nope', 'origin', 'rerolls', 'rolledFor', 'seed', 'type']);
  assert.equal((await post('{oops')).status, 400);
  assert.equal((await post('[]')).status, 400);
  assert.equal((await post({ role: { a: 1 } })).status, 400);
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
