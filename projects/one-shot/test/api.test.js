import test, { after, before } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import { challenges, CR_XP, dangers, describe, entrances, factions, goals, hazards, hooks, levels, rooms, scripts, settings, stakes, statblock, threats, traps, treasure, villains } from '../public/generator/tables.js';
import { generateEncounter, partyBudget, spokenGroup } from '../public/generator/encounter.js';
import { ancestries, people } from '../public/npcs/npc.js';
import { details, vitals } from '../public/stats.js';
import { generateOneShot, spokenItem } from '../public/generator/oneshot.js';
import { toMarkdown } from '../public/markdown.js';
import { REROLLABLE, SCHEMAS } from '../public/generator/params.js';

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
    for (const level of Object.keys(levels)) assert.ok(f.members.some((m) => String(m.tier) === level), `${f.id} ${level}`);
    for (const m of f.members) {
      const block = statblock(m.block ?? m.name);
      assert.ok(block, m.name);
      assert.ok(CR_XP[block.cr], `${m.name} CR ${block.cr}`);
    }
  }
  for (const list of [factions, goals, hooks, settings, challenges, villains.types, ...Object.values(rooms)]) assert.equal(new Set(list.map((e) => e.id)).size, list.length);
  // Villains get their names here, so nobody from the NPC maker can share one.
  for (const mood of villains.moods) assert.ok(people.moods.some(({ id }) => id === mood), mood);
  const names = [...ancestries, villains.names].flatMap(({ she = [], he = [], any = [] }) => [...she, ...he, ...any]);
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) < i), []);
  for (const { items } of Object.values(levels)) {
    for (const [rarity, count] of Object.entries(items)) assert.ok(treasure[rarity].items.length > count);
  }
});

test('every stat block is complete', () => {
  for (const f of factions) for (const m of f.members) {
    const b = statblock(m.block ?? m.name);
    assert.ok(b.ac > 0 && b.hp > 0 && b.actions.length, b.name);
    assert.ok(b.scores.length === 6 && b.scores.every((n) => n > 0), b.name);
    for (const key of ['kind', 'armour', 'dice', 'speed', 'senses', 'languages']) assert.ok(b[key], `${b.name} ${key}`);
    assert.doesNotMatch(JSON.stringify(b), /undefined|NaN|\bXP\b/, b.name);
  }
});

test('every placeholder in the library is filled in', () => {
  const shots = [];
  const each = (key, list, extra) => { for (const { id } of list) shots.push(oneShot({ [key]: id, ...extra })); };
  each('setting', settings); each('goal', goals); each('hook', hooks); each('faction', factions);
  each('guardianPick', rooms.guardianTactics); each('challengePick', challenges); each('setbackPick', rooms.setbacks);
  each('climaxPick', rooms.climaxTactics); each('rewardPick', rooms.rewards); each('villain', villains.types);
  for (let i = 0; i < 40; i++) shots.push(oneShot({ seed: `fill${i}`, rerolls: { villain: i, title: i } }));
  for (const shot of shots) assert.doesNotMatch(JSON.stringify(shot), /\{\{|\[\w+\](?!\()|undefined/);
});

test('enemies that cannot talk are never given anything to say', () => {
  const wits = new Set([...entrances, ...rooms.climaxTactics, ...rooms.setbacks, ...challenges].filter((e) => e.wits).map((e) => e.id));
  for (const { id: faction } of factions.filter((f) => f.mindless)) for (let i = 0; i < 40; i++) {
    for (const room of oneShot({ faction, seed: `dull${i}` }).rooms) {
      assert.ok(!wits.has(room.choice.value), `${faction} ${room.choice.value}`);
      assert.ok(!room.choice.options.some((o) => wits.has(o.id)));
    }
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
  assert.equal(body.setup.hazard.id, 'traps');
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
  const talk = { challengePick: 'the-trial' }; // so that there is somebody in room 2 to change
  original = oneShot(talk);
  for (const key of REROLLABLE.filter((k) => k !== 'challenge')) assert.notDeepEqual({ ...oneShot({ ...talk, rerolls: { [key]: 1 } }), settings: 0 }, { ...original, settings: 0 }, key);
});

test('locking what was rolled changes nothing', () => {
  const same = ({ rooms, settings: _settings, ...rest }) => ({ ...rest, rooms: rooms.map(({ choice: _choice, ...room }) => room) });
  for (let i = 0; i < 300; i++) {
    const extra = { seed: `lock${i}`, rerolls: { hazard: i % 7, challenge: i % 13, reward: i % 11 } };
    const rolled = oneShot(extra);
    const pins = {
      ...Object.fromEntries(['setting', 'faction', 'goal'].map((k) => [k, rolled.setup[k].id])),
      villain: rolled.setup.villain.type.id, hook: rolled.rooms[0].hook.id,
      time: rolled.rooms[0].time.id, hazard: rolled.setup.hazard.id,
      challenge: rolled.rooms[1].type, reward: rolled.rooms[4].type,
    };
    assert.deepEqual(same(oneShot({ ...extra, ...pins })), same(rolled));
    for (const room of rolled.rooms) assert.deepEqual(same(oneShot({ ...extra, [room.choice.name]: room.choice.value })), same(rolled));
  }
});

test('rerolls work through every ending and challenge', () => {
  const seen = (key, n, extra) => new Set(Array.from({ length: n }, (_, i) => oneShot({ ...extra, rerolls: { [key]: i } }).rooms.find((r) => r.key === key).choice.value)).size;
  const [faction, setting] = ['goblins', 'mansion-castle'];
  const fitting = (list) => list.filter((entry) => !entry.not?.includes(setting) && !entry.notFor?.includes(faction)).length;
  assert.equal(fitting(rooms.rewards), rooms.rewards.length); // every ending can happen here
  assert.equal(seen('reward', rooms.rewards.length, { faction, setting }), rooms.rewards.length);
  // The four kinds take turns, so a full round is four times the longest list.
  assert.equal(seen('challenge', 4 * rooms.roleplay.length, { faction, setting }), fitting(challenges));
});

test('rooms can be swapped and the title typed', async () => {
  const { body } = await get('/api/v1/oneshots?seed=a&setbackPick=the-hostage&challengePick=the-trial&title=My+Game');
  assert.equal(body.title, 'My Game');
  assert.match(body.scripts.intro, /My Game/);
  assert.equal(body.rooms[2].setback.name, 'The hostage');
  assert.equal(body.rooms[1].type, 'roleplay');
  assert.equal((await get('/api/v1/oneshots?challenge=puzzle&challengePick=the-trial')).status, 400);
});

test('time only affects room 1, and the hazard never the ending', () => {
  for (const { id: threat } of threats) {
    const original = oneShot({ threat, hazard: 'difficult', setting: 'swamp' });
    for (const [part, numbers] of [['time', [1]], ['hazard', [1, 2, 3, 4]]]) {
      const changed = oneShot({ threat, hazard: 'difficult', setting: 'swamp', rerolls: { [part]: 1 } });
      for (const [i, room] of original.rooms.entries()) {
        if (numbers.includes(room.number)) assert.notDeepEqual(changed.rooms[i], room);
        else assert.deepEqual(changed.rooms[i], room);
      }
      assert.equal(changed.title, original.title);
      assert.deepEqual(changed.scripts.outro, original.scripts.outro);
    }
  }
});

test('there can be no hazard at all, but only when it is asked for', async () => {
  for (const { id: setting } of settings) for (const { id, trap } of rooms.setbacks) {
    const shot = oneShot({ setting, setbackPick: id, hazard: 'none' });
    assert.deepEqual(shot.setup.hazard, { id: 'none', name: 'None' });
    assert.deepEqual(shot.rooms.slice(0, 4).map((room) => room.hazards.length), [0, 0, trap ? 1 : 0, 0], id);
    assert.doesNotMatch(JSON.stringify(shot) + toMarkdown(shot), /undefined|\{\{|"calm"/, id);
  }
  for (let i = 0; i < 200; i++) assert.notEqual(oneShot({ seed: `some${i}` }).setup.hazard.id, 'none');
  assert.equal((await get('/api/v1/encounters?hazard=none')).body.hazard, null);
});

test('the hazard runs through every room it fits', () => {
  for (const setting of settings) for (const { id: hazard } of hazards.filter((h) => h.id !== 'none')) for (let i = 0; i < 10; i++) {
    const { rooms: list, setup, scripts: { outro } } = oneShot({ seed: `theme${i}`, setting: setting.id, hazard });
    const where = `${hazard} in ${setting.id}, ${i}`;
    const four = list.slice(0, 4);
    const all = hazards.find((h) => h.id === hazard).variants;
    const themed = (room) => room.hazards.find((h) => all.some((v) => v.id === h.id));
    const plain = (text) => text.replaceAll('[[', '').replaceAll(']]', '');
    assert.equal(setup.hazard.id, hazard);
    assert.equal(list[4].hazards, undefined);
    // A setback that is about the hazard always has one, even indoors.
    if (JSON.stringify(rooms.setbacks.find((entry) => entry.id === list[2].setback.id)).includes('{{hazard}}')) assert.ok(list[2].hazards.length, where);
    if (hazard === 'traps') {
      const found = four.flatMap((room) => room.hazards);
      assert.ok(found.length >= 2 && found.length <= 3, where);
      assert.equal(new Set(found.map((h) => h.id)).size, found.length, where);
      for (const room of four) for (const trap of room.hazards) {
        if (!list[2].setback.trap || room.number !== 3) assert.ok(room.readAloud.includes(plain(traps.find((t) => t.id === trap.id).sign)), where);
      }
      continue;
    }
    for (const room of four) {
      const h = themed(room);
      if (h) assert.ok(room.readAloud.includes(plain(all.find((v) => v.id === h.id).seen[room.number - 1])), where);
      const outside = all.every((v) => v.indoors);
      if (outside) assert.equal(Boolean(h), setting.outdoors.includes(room.number), `${where}, room ${room.number}`);
      else if (!all.some((v) => v.indoors)) assert.ok(h, `${where}, room ${room.number}`);
    }
    if (hazard === 'weather') {
      assert.ok(all.some((v) => outro.success.includes(v.after)), where);
      if (setting.outdoors.length < 4) assert.ok(four.some((room) => all.some((v) => room.readAloud.includes(plain(v.indoors)))), where);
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

test('standalone encounter endpoint', async () => {
  const e = await get('/api/v1/encounters?level=5&partySize=5&danger=high&setting=catacombs');
  assert.equal(e.status, 200);
  assert.equal(e.body.setting.id, 'catacombs');
});

test('what people want and hide comes from the story', () => {
  for (let i = 0; i < 100; i++) {
    const { setup, rooms } = oneShot({ seed: `own${i}`, challenge: 'roleplay' });
    const { patron, villain } = setup;
    assert.ok(stakes.some((stake) => stake.name === patron.scene.name));
    assert.ok(villain.want.endsWith(villains.types.find((plan) => plan.id === villain.type.id).why));
    const cast = [patron, villain, rooms[1].challenge.npc].filter(Boolean);
    // The NPC maker has its own ideas about these, which would clash with the plot.
    for (const person of cast) for (const key of ['fear', 'reason', 'past', 'knows', 'statblock']) assert.ok(!Object.hasOwn(person, key), key);
  }
});

test('there is something to read out in every room', () => {
  for (const challenge of ['obstacle', 'roleplay', 'puzzle']) {
    for (const room of oneShot({ challenge }).rooms) assert.ok(room.readAloud.length > 40, room.key);
  }
});

test('every room 2 challenge has ways through and a cost', () => {
  for (const { id, crowd, type } of challenges) {
    const { challenge, readAloud } = oneShot({ challengePick: id }).rooms[1];
    assert.ok(challenge.text && challenge.cost && challenge.ways.length >= 3, id);
    assert.ok(challenge.ways.every((way) => way.name && way.text), id);
    assert.equal(Boolean(challenge.npc), type === 'roleplay' && !crowd, id);
    if (challenge.npc) assert.ok(challenge.npc.want && challenge.npc.secret, id);
    assert.ok(readAloud.length > 40, id);
  }
  assert.match(oneShot({ challenge: 'obstacle', partySize: 6 }).rooms[1].challenge.text, /6 successes/);
});

test('what the quest giver wants is in the intro and in one of the rooms', () => {
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    const { setup: { patron, villain, goal }, rooms: list, scripts: { intro } } = oneShot({ seed: `stake${i}`, faction: factions[i % factions.length].id });
    const scenes = list.filter((room) => room.scene);
    assert.equal(scenes.length, 1);
    assert.equal(scenes[0].number, patron.scene.room);
    assert.equal(scenes[0].scene.name, patron.scene.name);
    assert.match(intro, /(As you turn to go, .+ stops you|There is one more line on the back)\. "[^"{]+"/);
    assert.ok(patron.want && patron.secret && villain.secret);
    assert.ok(villain.want.startsWith('to ') && goal.id);
    seen.add(patron.scene.name);
  }
  assert.equal(seen.size, stakes.length);
});

test('the premise says who, what, where and what for', () => {
  for (const { id, route } of settings) {
    const { setup: { premise, villain, patron } } = oneShot({ setting: id });
    assert.equal(route.length, 3, id);
    assert.ok(premise.plot.startsWith(villain.name) && premise.reward.startsWith(patron.name));
    for (const place of route) assert.ok(premise.route.includes(place), id);
    assert.match(premise.reward, /[\d,]+ gold pieces/);
  }
});

test('every hook explains itself, and jail is never the way into a prison', () => {
  for (const { id } of hooks) {
    const { setup, scripts: { outro } } = oneShot({ hook: id });
    assert.ok(setup.premise.start.includes(setup.patron.name), id);
    assert.equal(outro.success.includes('your papers'), id === 'pardon');
  }
  for (let i = 0; i < 100; i++) assert.notEqual(oneShot({ seed: `jail${i}`, setting: 'prison' }).rooms[0].hook.id, 'pardon');
  assert.equal(oneShot({ setting: 'prison', hook: 'pardon' }).rooms[0].hook.id, 'pardon');
});

test('no two people in a one-shot are alike', () => {
  for (let i = 0; i < 200; i++) {
    const { setup, rooms } = oneShot({ seed: `cast${i}`, challengePick: 'the-trial' });
    const cast = [setup.patron, setup.villain, rooms[1].challenge.npc];
    for (const key of ['name', 'look', 'voice', 'habit', 'want', 'secret']) assert.equal(new Set(cast.map((n) => n[key])).size, 3, key);
  }
});

test('villains have plenty of different names, and a new one each time', () => {
  const count = {};
  for (let i = 0; i < 1000; i++) { const { name } = oneShot({ seed: `name${i}` }).setup.villain; count[name] = (count[name] ?? 0) + 1; }
  assert.ok(Object.keys(count).length > 500 && Math.max(...Object.values(count)) < 20);
  const rerolled = Array.from({ length: 30 }, (_, i) => oneShot({ rerolls: { villain: i } }).setup.villain.name);
  assert.equal(new Set(rerolled).size, 30);
});

// The maps themselves are tested in Rapid Map Maker, where public/maps/ comes from.
test('map endpoints', async () => {
  const path = '/api/v1/maps?seed=abc&width=40&height=25&environment=indoors&origin=construct&rooms=6';
  const { status, body } = await get(path);
  assert.deepEqual([status, body.rooms.length, body.rows.length], [200, 6, 25]);
  assert.deepEqual((await post('/api/v1/maps', { seed: 'abc', ...body.settings })).body, body);
  const picture = await fetch(`${base}${path.replace('maps?', 'maps/svg?')}`);
  assert.equal(picture.headers.get('content-type'), 'image/svg+xml');
  assert.match(await picture.text(), /^<svg [^>]+>.*<\/svg>$/s);
  assert.deepEqual(Object.keys((await get('/api/v1/maps?edits=nonsense&hatching=4')).body.error.fields).sort(), ['edits', 'hatching']);
  assert.equal((await get('/api/v1/options')).body.maps.width.max, 60);
});

test('bad input gives a clear 4xx', async () => {
  const bad = await get('/api/v1/oneshots?level=4&partySize=99&nope=1&rerolls=x&seed=%3Cb%3E');
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields).sort(), ['level', 'nope', 'partySize', 'rerolls', 'seed']);
  assert.equal((await post('/api/v1/encounters', '{oops')).status, 400);
  assert.equal((await post('/api/v1/encounters', '[]')).status, 400);
  assert.equal((await post('/api/v1/encounters', { role: { a: 1 } })).status, 400);
  assert.equal((await post('/api/v1/encounters', '{}', 'text/plain')).status, 415);
  assert.equal((await post('/api/v1/encounters', { seed: 'a'.repeat(40000) })).status, 413);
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
  for (const [path, type] of [['/', 'text/html'], ['/app.js', 'text/javascript'], ['/maps/panel.js', 'text/javascript'], ['/kit/kit.css', 'text/css'], ['/kit/fonts/handjet.woff2', 'font/woff2']]) {
    const r = await fetch(base + path);
    assert.equal(r.status, 200, path);
    assert.ok(r.headers.get('content-type').startsWith(type), path);
  }
  for (const path of ['/kit/', '/kit/..%2f..%2fpackage.json', '/src/server.js']) assert.equal((await fetch(base + path)).status, 404, path);
});

test('the Markdown download has every room and no gaps', () => {
  for (const challenge of ['obstacle', 'roleplay', 'puzzle']) {
    const text = toMarkdown(oneShot({ challenge }));
    assert.deepEqual(text.match(/^## (\w+)/gm), ['## Setup', '## 1', '## 2', '## 3', '## 4', '## 5']);
    assert.doesNotMatch(text, /undefined|\[object/);
  }
});

test('the intro marks what was filled in', () => {
  for (const { id } of hooks) for (const goal of ['revenge', 'dark-ritual']) {
    const { title, setup: { patron, villain }, scripts: { intro, introParts } } = oneShot({ hook: id, goal });
    assert.equal(introParts.map((p) => p.text).join(''), intro);
    const facts = introParts.filter((p) => p.fact).map((p) => p.text);
    for (const fact of [title, patron.name, villain.name]) assert.ok(facts.some((f) => f.includes(fact)), `${id}: ${fact}`);
    assert.ok(facts.every((f) => !/[\uE000\uE001\n]/.test(f)));
  }
});

test('what is read out at the entrance names the enemies and the twist', () => {
  for (const { id, hidden, sign } of rooms.guardianTactics) for (const { id: faction } of factions) for (const partySize of [1, 5]) {
    const [entrance] = oneShot({ guardianPick: id, faction, partySize, level: 5, setting: 'catacombs' }).rooms;
    const facts = entrance.readAloudParts.filter((p) => p.fact).map((p) => p.text);
    assert.equal(entrance.readAloudParts.map((p) => p.text).join(''), entrance.readAloud);
    assert.deepEqual(facts.toSorted(), (hidden ? [sign] : [sign, spokenGroup(entrance.encounter.enemies)]).toSorted());
    assert.doesNotMatch(entrance.readAloud, /[[{]|undefined/);
  }
});

test('what is read out at the climax names the villain, the others and the twist', () => {
  for (const { id, sign } of rooms.climaxTactics) for (const { id: faction } of factions) for (const partySize of [1, 5]) {
    const { rooms: list, setup: { villain } } = oneShot({ climaxPick: id, faction, partySize, goal: 'dark-ritual', hazard: 'weather', setting: 'catacombs' });
    const { readAloud, readAloudParts, encounter: { enemies } } = list[3];
    const facts = readAloudParts.filter((p) => p.fact).map((p) => p.text);
    const total = enemies.reduce((n, e) => n + e.count, 0) - (enemies.find((e) => e.leader).beast ? 0 : 1);
    assert.equal(readAloudParts.map((p) => p.text).join(''), readAloud);
    assert.ok(facts.includes(villain.name) && facts.includes(sign.replace('{{goal}}', 'complete a dark ritual')), readAloud);
    assert.equal(facts.length >= 3, total > 0);
    assert.doesNotMatch(readAloud, /[[{]|undefined/);
  }
});

test('challenges, setbacks and endings are worked into what is read out', () => {
  const check = (room, id) => {
    assert.equal(room.readAloudParts.map((p) => p.text).join(''), room.readAloud);
    assert.ok(room.readAloudParts.some((p) => p.fact), id);
    assert.doesNotMatch(room.readAloud, /[[{\]}\uE000\uE001]|undefined|null/, id);
  };
  for (const { id, person } of challenges) {
    const room = oneShot({ challengePick: id }).rooms[1];
    check(room, id);
    if (person) assert.ok(room.readAloud.includes(room.challenge.npc.look) && room.readAloud.includes(room.challenge.npc.occupation), id);
    assert.doesNotMatch(JSON.stringify(room.challenge), /\[\[|"read"/);
  }
  for (const { id } of rooms.setbacks) for (const { id: setting } of settings) check(oneShot({ setbackPick: id, setting }).rooms[2], id);
  for (const { id } of rooms.rewards) for (const level of [1, 15]) {
    const room = oneShot({ rewardPick: id, level }).rooms[4];
    check(room, id);
    for (const { name } of room.treasure.items) assert.ok(room.readAloud.includes(spokenItem(name)), id);
    assert.doesNotMatch(JSON.stringify(room.reward), /\[\[|"read"/);
  }
  for (const { variants } of hazards) for (const { id, seen, sign } of variants) {
    const lines = sign ? [sign, seen] : seen;
    assert.equal(lines.length, sign ? 2 : 4, id);
    for (const line of lines) assert.match(line, /\[\[.+\]\]/, id);
  }
});

test('challenges and setbacks only turn up where they could happen', () => {
  const ids = settings.map((s) => s.id);
  const never = (list) => Object.fromEntries(list.map(({ id, not = [] }) => [id, not]));
  const [noChallenge, noSetback] = [never(challenges), never(rooms.setbacks)];
  for (const list of [...Object.values(noChallenge), ...Object.values(noSetback)]) assert.ok(list.every((id) => ids.includes(id)), list.join());
  for (const setting of ids) for (let i = 0; i < 40; i++) {
    const [, challenge, setback] = oneShot({ seed: `fit${i}`, setting }).rooms;
    for (const [room, bad] of [[challenge, noChallenge], [setback, noSetback]]) {
      for (const { id } of room.choice.options) assert.ok(!bad[id].includes(setting), `${id} in ${setting}`);
    }
  }
  assert.equal(oneShot({ setting: 'harbour-ship', challengePick: 'the-sheer-drop' }).rooms[1].challenge.id, 'the-sheer-drop');
});

test('no scene turns up where it makes no sense, or with enemies it makes no sense for', () => {
  const lists = { guardian: entrances, challenge: challenges, setback: rooms.setbacks, climax: rooms.climaxTactics, reward: rooms.rewards };
  const [places, groups] = [settings.map((s) => s.id), factions.map((f) => f.id)];
  for (const list of Object.values(lists)) for (const { id, not = [], notFor = [], places: wording = [] } of list) {
    assert.ok([...not, ...wording.flatMap((w) => w.in)].every((p) => places.includes(p)) && notFor.every((f) => groups.includes(f)), id);
    assert.ok(!wording.some((w) => w.in.some((p) => not.includes(p))), id);
  }
  for (const setting of places) for (const faction of groups) {
    const { rooms: list } = oneShot({ seed: `${setting} ${faction}`, setting, faction });
    for (const { key, choice } of list) for (const { id } of [{ id: choice.value }, ...choice.options]) {
      const { not = [], notFor = [] } = lists[key].find((entry) => entry.id === id);
      assert.ok(!not.includes(setting) && !notFor.includes(faction), `${id} in ${setting} with ${faction}`);
    }
  }
});

test('scenes are worded for the place they happen in', () => {
  const read = (room, params) => oneShot({ hazard: 'none', ...params }).rooms[room - 1].readAloud;
  assert.match(read(1, { guardianPick: 'ambush', setting: 'swamp' }), /reeds/);
  assert.match(read(1, { guardianPick: 'ambush', setting: 'catacombs' }), /dust falls/);
  for (const { id: setting, outdoors } of settings) {
    assert.equal(/the sky goes out/.test(read(3, { setbackPick: 'lights-out', setting })), outdoors.includes(3), setting);
    assert.equal(/There is no wall here/.test(read(2, { challengePick: 'the-three-keys', setting })), outdoors.includes(2), setting);
  }
  // Rooms in the open air have no ceiling, walls or corners.
  for (const { id: setting, outdoors } of settings) for (const [n, pick, list] of [[1, 'guardianPick', entrances], [2, 'challengePick', challenges], [3, 'setbackPick', rooms.setbacks], [4, 'climaxPick', rooms.climaxTactics]]) {
    if (!outdoors.includes(n)) continue;
    for (const entry of list.filter((e) => !e.not?.includes(setting))) {
      const scene = read(n, { setting, [pick]: entry.id }).split('\n\n').slice(n === 1 ? 2 : 1).join(' ').replace(/There is no wall here|A wall of black thorns/, '');
      assert.doesNotMatch(scene, n === 1 ? /ceiling|every light goes out/ : /ceiling|\bwalls?\b|\bcorner\b|every light goes out|indoors/, `${entry.id} in ${setting}`);
    }
  }
});

test('enemies only turn up where and when they could', () => {
  for (let i = 0; i < 400; i++) {
    const { setup, rooms: [first, , third, fourth] } = oneShot({ seed: `lives${i}`, level: [1, 3, 5, 10, 15][i % 5] });
    const { only } = factions.find((f) => f.id === setup.faction.id);
    assert.ok(!only || only.includes(setup.setting.id), `${setup.faction.id} in ${setup.setting.id}`);
    if (setup.faction.id === 'vampires') assert.ok(['dusk', 'midnight'].includes(first.time.id));
    if (!['swamp', 'sewers'].includes(setup.setting.id)) for (const { encounter } of [first, third, fourth]) assert.ok(!encounter?.enemies.some((e) => /Shark|Octopus/.test(e.name)));
  }
  for (const { id, only } of factions) if (only) for (let i = 0; i < 20; i++) assert.ok(only.includes(oneShot({ seed: `home${i}`, faction: id }).setup.setting.id));
  assert.equal(oneShot({ faction: 'merfolk', setting: 'desert-tomb' }).setup.faction.id, 'merfolk');
});

test('setbacks that are traps come with a trap, whatever the hazard is', () => {
  for (const { id: setting } of settings) for (const { id, trap } of rooms.setbacks) for (const hazard of ['weather', 'difficult', 'traps']) {
    const { hazards: list, setback } = oneShot({ setting, setbackPick: id, hazard }).rooms[2];
    if (trap) assert.equal(list[0].trap, true, `${id} in ${setting}`);
    else if (list.length) assert.equal(list[0].trap, hazard === 'traps', `${id} in ${setting}`);
    assert.doesNotMatch(JSON.stringify(setback), /\{\{|undefined/);
  }
});

test('every setting describes the entrance', () => {
  for (const { id, area } of settings) assert.ok(area.length > 200 && area.length < 400, `${id} ${area.length}`);
});

test('every enemy has a one-line description', () => {
  for (const { members } of factions) for (const { name } of members) {
    assert.ok(describe(name)?.length <= 100, name);
    assert.match(describe(name), /^[A-Z].*\.$/);
  }
});

test('stat blocks say everything once', () => {
  const said = (name) => Object.fromEntries([...vitals(statblock(name)), ...details(statblock(name))]);
  assert.deepEqual([said('Imp')['Immune to'], said('Imp').AC, said('Imp').HP], ['fire, poison', '13', '10 (3d4 + 3)']);
  assert.equal(said('Lemure')['Immune to'], 'fire, poison, charmed, frightened');
  assert.equal(said('Mage').AC, '12, 15 (with mage armour)');
  for (const { members } of factions) for (const m of members) {
    const block = statblock(m.block ?? m.name);
    const facts = Object.fromEntries(details(block));
    assert.ok(!('Skills' in facts) && !/poisoned/.test(facts['Immune to']), m.name);
    const list = block.unaffected?.split(', ') ?? [];
    assert.equal(new Set(list).size, list.length, m.name);
  }
});

test('the room says how many enemies there are', () => {
  for (const { id } of factions) for (const role of ['guardian', 'climax']) {
    const { group, enemies } = generateEncounter({ seed: 'n', level: 5, partySize: 4, danger: 'moderate', threat: 'balanced', faction: id, role });
    for (const { name, count } of enemies) assert.ok(group.includes(count > 1 ? `${count} ` : name), group);
  }
});

test('every goal has its own outros', () => {
  for (const { id, win, lose, fate } of goals) for (const setting of ['harbour-ship', 'prison']) {
    const { scripts: { outro }, setup } = oneShot({ goal: id, setting });
    const filled = (text) => text.replaceAll('{{villain}}', setup.villain.name).replaceAll('{{patron}}', setup.patron.name);
    assert.ok(Object.keys(scripts.outro.failure).includes(fate), id);
    assert.ok(outro.success.includes(filled(win)) && outro.failure.includes(filled(lose)), id);
    assert.doesNotMatch(outro.success + outro.failure, /\{\{|undefined/, id);
  }
  for (const fate of Object.keys(scripts.outro.failure)) assert.ok(goals.some((g) => g.fate === fate), fate);
});

test('every room can be more than one kind of thing, and the rooms do not repeat each other', () => {
  const seen = [new Set(), new Set(), new Set(), new Set(), new Set()];
  let fights = 0;
  for (let i = 0; i < 400; i++) {
    const list = oneShot({ seed: `kinds${i}` }).rooms;
    list.forEach((room, n) => seen[n].add(room.type));
    const inRooms = list.filter((room) => room.type === 'fight').length;
    assert.ok(inRooms >= 1 && inRooms <= 2, `kinds${i} has ${inRooms} fights`);
    assert.notEqual(list[0].type, list[1].type);
    assert.notEqual(list[1].type, list[2].type);
    if (list[0].type === 'fight') fights++;
  }
  assert.deepEqual(seen.map((kinds) => [...kinds].sort()), [
    ['fight', 'obstacle', 'puzzle', 'roleplay'], ['choice', 'obstacle', 'puzzle', 'roleplay'], ['choice', 'fight', 'setback', 'trap', 'trick'],
    ['disaster', 'fight', 'race', 'talk'], ['revelation', 'treasure', 'twist'],
  ]);
  assert.ok(fights > 150 && fights < 250, `${fights} of 400 entrances are fights`);
});

test('the kind of each room can be chosen, everywhere and for everyone', () => {
  for (const key of ['guardian', 'challenge', 'setback', 'climax', 'reward']) for (const { id: type } of SCHEMAS.oneshots[key].options) {
    for (const { id: setting } of settings) for (const { id: faction } of factions) {
      const room = oneShot({ seed: 'kind', setting, faction, [key]: type }).rooms.find((r) => r.key === key);
      assert.equal(room.type, type, `${key} ${type} in ${setting} with ${faction}`);
      assert.ok(room.choice.options.length && room.choice.options.every((o) => o.type === type));
    }
  }
});

test('every entrance, setback and climax is complete, wherever it can happen', () => {
  const lists = { guardianPick: entrances, challengePick: challenges, setbackPick: rooms.setbacks, climaxPick: rooms.climaxTactics };
  for (const [pick, list] of Object.entries(lists)) for (const { id } of list) for (const hazard of ['none', 'weather', 'traps']) {
    const shot = oneShot({ seed: `all ${hazard}`, [pick]: id, hazard });
    assert.doesNotMatch(JSON.stringify(shot) + toMarkdown(shot), /\{\{|undefined|\[object/, `${id} with ${hazard}`);
    assert.equal(shot.rooms.find((r) => r.choice.name === pick).choice.value, id);
  }
});

test('a room has enemies only when somebody is there to fight', () => {
  for (const { id, type } of entrances) assert.equal(Boolean(oneShot({ seed: 'a', guardianPick: id }).rooms[0].encounter), type === 'fight', id);
  for (const { id, type } of rooms.setbacks) {
    const room = oneShot({ seed: 'a', setbackPick: id }).rooms[2];
    assert.equal(Boolean(room.encounter), type === 'fight', id);
    if (type === 'fight') assert.ok(room.readAloud.includes(spokenGroup(room.encounter.enemies)), id);
  }
  // The climax always has them, in case it comes to that.
  for (const { id, type } of rooms.climaxTactics) {
    const room = oneShot({ seed: 'a', climaxPick: id }).rooms[3];
    assert.ok(room.encounter.enemies.length, id);
    assert.equal(Boolean(room.contest), type !== 'fight', id);
    assert.equal(Boolean(oneShot({ seed: 'a', climaxPick: id, threat: 'risk' }).rooms[3].contest?.ifFight), false);
    if (room.contest) assert.ok(room.contest.ifFight, id);
  }
});
