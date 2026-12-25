import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions } from '../../public/character/generator/builder.js';
import { ABILITIES } from '../../public/character/generator/character.js';
import { toMarkdown } from '../../public/character/markdown.js';
import { classResources } from '../../public/character/resources.js';

// Every ability has the same score, so that a total only depends on that and the level.
const make = (name, level, score = 16) => ({
  ...createCharacter({ class: name, seed: 'resources', level }),
  'Ability Scores': Object.fromEntries(ABILITIES.map((ability) => [ability, score])),
});
const totals = (...options) => Object.fromEntries(classResources(make(...options)).map(({ name, total }) => [name, total]));

test('each class has what it can use at levels 1 and 20', () => {
  const expected = {
    Artificer: [{}, { 'Infused items': 6, 'Flash of genius': 3, 'Stored spell': 6 }],
    Barbarian: [{ Rage: 2 }, { Rage: '∞' }],
    Bard: [{ 'Inspiration d6': 3 }, { 'Inspiration d12': 3 }],
    Chef: [{}, { 'Healing dish': 10, 'Fast food': 1, Entrées: 3, 'Master chef': 1 }],
    Cleric: [{}, { 'Channel divinity': 3, Intervention: 1 }],
    Druid: [{}, { 'Wild shape': '∞' }],
    Fighter: [{ 'Second wind': 1 }, { 'Second wind': 1, 'Action surge': 2, Indomitable: 3 }],
    Monk: [{}, { 'Ki points': 20 }],
    Paladin: [{ 'Lay on hands': 5, 'Divine sense': 4 }, { 'Lay on hands': 100, 'Divine sense': 4, 'Channel divinity': 1, 'Cleansing touch': 3 }],
    Ranger: [{}, {}],
    Rogue: [{ 'Sneak attack': '1d6' }, { 'Sneak attack': '10d6', 'Stroke of luck': 1 }],
    Sorcerer: [{}, { 'Sorcery points': 20 }],
    Warlock: [{}, { 'Mystic arcanum': 4, 'Eldritch master': 1 }],
    Wizard: [{ 'Arcane recovery': 1 }, { 'Arcane recovery': 1, 'Signature spells': 2 }],
  };
  assert.deepEqual(Object.keys(expected).sort(), listOptions().classes.map(({ name }) => name).sort());
  for (const [name, [first, last]] of Object.entries(expected)) {
    assert.deepEqual(totals(name, 1), first, `${name} 1`);
    assert.deepEqual(totals(name, 20), last, `${name} 20`);
  }
});

test('a low score still gives one use, except of Divine Sense', () => {
  assert.deepEqual(totals('Bard', 1, 8), { 'Inspiration d6': 1 });
  assert.deepEqual(totals('Artificer', 11, 8), { 'Infused items': 4, 'Flash of genius': 1, 'Stored spell': 2 });
  assert.deepEqual(totals('Paladin', 14, 4), { 'Lay on hands': 70, 'Divine sense': 0, 'Channel divinity': 1, 'Cleansing touch': 1 });
});

test('totals agree with the class features at every level', () => {
  const TIMES = [, 'once', 'twice', 'three times', 'four times', 'five times', 'six times'];
  const COUNTS = [, 'one', 'two', 'three', 'four', 'five', 'six'];
  // The feature each comes from, and what its description says.
  const FEATURES = {
    'Infused items': ['Infuse Item', (total) => `Up to ${COUNTS[total]} can`],
    'Flash of genius': ['Flash Of Genius'],
    'Stored spell': ['Spell-Storing Item'],
    Rage: ['Rage', (total) => `You can rage ${total === '∞' ? 'as often as you like' : TIMES[total]}`],
    Inspiration: ['Bardic Inspiration', (total, name) => `a ${name.split(' ')[1]}`],
    'Healing dish': ['Healing Dish', (total) => (total === 1 ? 'once' : `${total} times`)],
    'Fast food': ['Fast Food'],
    Entrées: ['Enchanted Entrée', (total) => `up to ${COUNTS[total]} entrées`],
    'Master chef': ['Master Chef'],
    'Channel divinity': ['Channel Divinity', (total, name, className) => (className === 'Cleric' ? `You can do this ${TIMES[total]}` : 'Once you do')],
    Intervention: ['Divine Intervention'],
    'Wild shape': ['Wild Shape', (total) => (total === '∞' ? 'As an action, you' : TIMES[total])],
    'Second wind': ['Second Wind'],
    'Action surge': ['Action Surge', (total) => (total === 2 ? 'twice' : 'Once you do this')],
    Indomitable: ['Indomitable', (total) => TIMES[total]],
    'Ki points': ['Ki', (total) => `${total} ki points`],
    'Lay on hands': ['Lay On Hands', (total) => `a total of ${total} hit points`],
    'Divine sense': ['Divine Sense'],
    'Cleansing touch': ['Cleansing Touch'],
    'Sneak attack': ['Sneak Attack', (total) => `extra ${total} damage`],
    'Stroke of luck': ['Stroke Of Luck'],
    'Sorcery points': ['Font Of Magic', (total) => `${total} sorcery points`],
    'Mystic arcanum': ['Mystic Arcanum'],
    'Eldritch master': ['Eldritch Master'],
    'Arcane recovery': ['Arcane Recovery'],
    'Signature spells': ['Signature Spells'],
  };
  for (const { name: className } of listOptions().classes) {
    for (let level = 1; level <= 20; level += 1) {
      const character = make(className, level);
      const has = (feature) => character['Class Abilities'].find((trait) => trait.name.split(':')[0] === feature);
      const found = classResources(character).map(({ name, total }) => {
        const [feature, says = () => ''] = FEATURES[name.replace(/ d\d+$/, '')];
        assert.ok(has(feature)?.description.includes(says(total, name, className)), `${className} ${level}: ${name} ${total}`);
        return feature;
      });
      // None should start later than its feature does.
      for (const [feature] of Object.values(FEATURES)) if (has(feature)) assert.ok(found.includes(feature), `${className} ${level}: no ${feature}`);
      if (className === 'Warlock') {
        const arcana = character['Spell List'].filter((spell) => spell.once_a_day).length;
        assert.equal(totals(className, level)['Mystic arcanum'] ?? 0, arcana, `Warlock ${level}`);
      }
    }
  }
});

test('the Markdown sheet lists them', () => {
  assert.match(toMarkdown(make('Paladin', 2)), /- \*\*Lay on hands:\*\* 10\n- \*\*Divine sense:\*\* 4\n/);
  assert.match(toMarkdown(make('Rogue', 3)), /- \*\*Sneak attack:\*\* 2d6 \(once a turn\)\n/);
});
