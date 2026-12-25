import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions } from '../../public/character/generator/builder.js';
import { toMarkdown } from '../../public/character/markdown.js';
import { classResources } from '../../public/character/resources.js';

const make = (name, level, charisma) => {
  const c = createCharacter({ class: name, seed: 'resources', level });
  return { ...c, 'Ability Scores': { ...c['Ability Scores'], Charisma: charisma } };
};
const totals = (character) => classResources(character).map(({ name, total }) => [name, total]);

test('a paladin has a pool to heal with and uses of Divine Sense', () => {
  assert.deepEqual(totals(make('Paladin', 1, 16)), [['Lay on hands', 5], ['Divine sense', 4]]);
  assert.deepEqual(totals(make('Paladin', 20, 20)), [['Lay on hands', 100], ['Divine sense', 6]]);
  assert.deepEqual(totals(make('Paladin', 1, 4)), [['Lay on hands', 5], ['Divine sense', 0]]);
});

test('a bard has at least one use of an inspiration die that grows', () => {
  for (const [level, die] of [[1, 6], [4, 6], [5, 8], [9, 8], [10, 10], [14, 10], [15, 12], [20, 12]]) {
    assert.deepEqual(totals(make('Bard', level, 16)), [[`Inspiration d${die}`, 3]]);
  }
  assert.deepEqual(totals(make('Bard', 1, 8)), [['Inspiration d6', 1]]);
});

test('totals and dice agree with the class features', () => {
  for (let level = 1; level <= 20; level += 1) {
    const text = (c, name) => c['Class Abilities'].find((trait) => trait.name === name).description;
    assert.ok(text(make('Paladin', level, 16), 'Lay On Hands').includes(`a total of ${level * 5} hit points`));
    const bard = make('Bard', level, 16);
    assert.ok(text(bard, 'Bardic Inspiration').includes(`a ${classResources(bard)[0].name.split(' ')[1]}`));
  }
});

test('other classes have none, and the Markdown sheet lists what there is', () => {
  for (const { name } of listOptions().classes.filter((entry) => !['Bard', 'Paladin'].includes(entry.name))) {
    assert.deepEqual(classResources(make(name, 20, 16)), [], name);
  }
  assert.match(toMarkdown(make('Paladin', 3, 16)), /- \*\*Lay on hands:\*\* 15\n- \*\*Divine sense:\*\* 4\n/);
});
