import test from 'node:test';
import assert from 'node:assert/strict';
import { challenges, entrances, factions, settings } from '../../public/one-shot/generator/tables.js';
import { ParamError, parse } from '../../public/one-shot/generator/params.js';
import { generateOneShot } from '../../public/one-shot/generator/oneshot.js';
import { generateNpc } from '../../public/npc/npcs/npc.js';
import { creatures, generateEncounter, membersOf, themes } from '../../public/encounter/encounters/encounter.js';
import { parseEncounter } from '../../public/encounter/encounters/params.js';
import { toMarkdown } from '../../public/one-shot/markdown.js';

const make = (query) => generateOneShot(parse('oneshots', { seed: 's', ...query }));
const link = (query) => `${new URLSearchParams(query)}`;
const counts = (enemies) => Object.fromEntries(enemies.map(({ name, count }) => [name, count]));
const enemiesFrom = (faction) => membersOf(factions.find(({ id }) => id === faction)).slice(0, 2).map(({ id, unique }) => `${id}:${unique ? 1 : 2}`).join(',');
const refused = (query, field) => assert.throws(() => parse('oneshots', query), (error) => error instanceof ParamError && field in error.fields);

test('somebody saved can be the quest giver, the villain or who they meet', () => {
  const npc = generateNpc({ seed: 'saved', pronouns: 'she' });
  const own = { seed: 'saved', pronouns: 'she' };
  for (let i = 0; i < 60; i++) {
    const shot = make({ seed: `p${i}`, patronNpc: link(own) });
    assert.equal(shot.setup.patron.name, npc.name);
    assert.deepEqual(shot.setup.patron.own, { want: npc.want, secret: npc.secret });
    assert.ok(shot.scripts.intro.includes(npc.name) || shot.scripts.intro.includes(npc.occupation));
    const led = make({ seed: `p${i}`, villainNpc: link(own) });
    assert.equal(led.setup.villain.name, npc.name);
    assert.ok(led.setup.premise.plot.startsWith(npc.name) && led.rooms[3].villainRole.startsWith(npc.name));
    const met = make({ seed: `p${i}`, personNpc: link(own) }).rooms[1];
    assert.equal(met.challenge.npc.name, npc.name);
    assert.ok(met.readAloud.includes(npc.look));
    assert.ok(met.choice.options.every(({ id }) => challenges.find((entry) => entry.id === id).person));
  }
});

test('bringing somebody in changes nobody else, and nothing about the fights', () => {
  for (let i = 0; i < 40; i++) {
    const [before, after] = [make({ seed: `q${i}` }), make({ seed: `q${i}`, patronNpc: link({ seed: 'x' }) })];
    assert.equal(after.setup.villain.name, before.setup.villain.name);
    assert.deepEqual(after.rooms.map(({ choice, encounter }) => [choice.value, encounter?.group]), before.rooms.map(({ choice, encounter }) => [choice.value, encounter?.group]));
  }
});

test('typed lines do not end up with two full stops', () => {
  const { voice, own } = make({ patronNpc: link({ seed: 'x', voice: 'Very slow.', want: 'to go home. ' }) }).setup.patron;
  assert.deepEqual([voice, own.want], ['Very slow', 'to go home']);
});

test('a saved fight keeps its enemies in every room, group and place, at any level', () => {
  for (const [i, { id: faction }] of factions.entries()) for (const [j, level] of ['1', '5', '15'].entries()) {
    // As Rapid Encounter Maker saves it, sometimes with a level for each player.
    const query = { seed: `f${i}`, ...(j === 1 ? { levels: '2,3,3,9' } : { level: '4' }), enemies: enemiesFrom(faction) };
    const fight = generateEncounter(parseEncounter(query));
    for (const room of ['guardian', 'setback', 'climax']) {
      const shot = make({ seed: `g${i}${j}`, level, partySize: 1 + ((i + j) % 8), setting: settings[(i + j) % settings.length].id, [`${room}Fight`]: link(query) });
      const { type, encounter } = shot.rooms.find(({ key }) => key === room);
      if (room !== 'climax') assert.equal(type, 'fight');
      assert.deepEqual(counts(encounter.enemies), counts(fight.enemies));
      assert.deepEqual(encounter.enemies.map((e) => e.leader), encounter.enemies.map((_, n) => n === 0));
      assert.ok(encounter.notes.at(-1).includes(fight.group));
      assert.doesNotMatch(JSON.stringify(shot), /\{\{|\[\w+\](?!\()|\[\[|undefined|\bXP\b/);
      assert.doesNotMatch(toMarkdown(shot), /undefined|null/);
    }
  }
});

test('a fight saved with a theme keeps its enemies, even those that are only in themes', () => {
  for (const [i, { id: theme }] of themes.entries()) for (const level of ['1', '5', '15']) {
    const { enemies } = generateEncounter(parseEncounter({ seed: `t${i}`, level, theme }));
    const query = { seed: `t${i}`, level, theme, enemies: enemies.map(({ id, count }) => `${id}:${count}`).join(',') };
    for (const room of ['guardian', 'setback', 'climax']) {
      const shot = make({ seed: `t${i}`, level, [`${room}Fight`]: link(query) });
      assert.deepEqual(counts(shot.rooms.find(({ key }) => key === room).encounter.enemies), counts(enemies));
      assert.doesNotMatch(JSON.stringify(shot) + toMarkdown(shot), /\{\{|undefined/);
    }
  }
  const grouped = new Set(factions.flatMap((faction) => membersOf(faction).map(({ id }) => id)));
  const alone = [...creatures.keys()].filter((id) => !grouped.has(id));
  assert.ok(alone.length);
  for (const id of alone) assert.equal(make({ climaxFight: link({ seed: 'a', enemies: `${id}:2` }) }).rooms[3].encounter.enemies[0].count, 2);
});

test('a one-shot never rolls the enemies that joined its groups later', () => {
  const rolled = Array.from({ length: 80 }, (_, i) => make({ seed: `n${i}`, faction: 'merfolk', level: '15', partySize: 1 + (i % 8), danger: 'high', threat: 'enemies', setback: 'fight' }));
  assert.ok(!JSON.stringify(rolled).includes('Dragon Turtle'));
});

test('enemies of your own that cannot talk are never given anything to say', () => {
  const dumb = link({ seed: 'd', enemies: 'giant-rat:3' });
  const wits = new Set(entrances.filter((entry) => entry.wits).map(({ id }) => id));
  for (let i = 0; i < 60; i++) {
    const shot = make({ seed: `w${i}`, faction: 'bandits', guardianFight: dumb });
    assert.ok(!wits.has(shot.rooms[0].choice.value));
    assert.doesNotMatch(shot.rooms[0].readAloud, /password|"/i);
  }
});

test('a link from before the encounter maker was cut back still works', () => {
  const old = link({ seed: 'o', faction: 'undead', place: 'crypt', aim: 'x', rerolls: 'twist:2', enemies: 'skeleton:3' });
  assert.deepEqual(counts(make({ climaxFight: old }).rooms[3].encounter.enemies), { Skeleton: 3 });
});

test('links that would not work are refused', () => {
  for (const bad of ['nonsense', 'name=Bob', 'seed=a&mood=nope', `seed=a&name=${'x'.repeat(9000)}`]) refused({ patronNpc: bad }, 'patronNpc');
  for (const bad of ['level=3', 'seed=a&enemies=nobody:2']) refused({ climaxFight: bad }, 'climaxFight');
  refused({ guardian: 'puzzle', guardianFight: 'seed=a' }, 'guardianFight');
  refused({ challenge: 'obstacle', personNpc: 'seed=a' }, 'personNpc');
  refused({ personNpc: 'seed=a', challengePick: challenges.find(({ type, person }) => type === 'roleplay' && !person).id }, 'challengePick');
});
