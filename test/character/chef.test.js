import test from 'node:test';
import assert from 'node:assert/strict';
import recipes, { coreRecipes, recipeShorthand } from '../../public/character/generator/library/recipes.js';
import spells from '../../public/character/generator/library/spells.js';
import { createCharacter } from '../../public/character/generator/builder.js';
import { createSpellList } from '../../public/character/generator/spelllist.js';
import { summariseSpells } from '../../public/character/generator/spellsummary.js';

const base = { class: 'Chef', race: 'Tiefling', stat_generation: 'roll_in_order', scores: [10, 14, 12, 10, 16, 10], seed: 'chef' };
const make = (level, extra) => createCharacter({ ...base, level, ...extra });
const recipesOf = (c) => c['Spell List'].filter((spell) => spell.source === 'D&D Wiki');
const find = (list, name) => list.find((entry) => (entry.name ?? entry.Name) === name);

test('every recipe is complete at every level', () => {
  assert.equal(recipes.length, 22);
  const keys = Object.keys(spells[0]).sort();
  for (const recipe of recipes) {
    assert.deepEqual(Object.keys(recipe).sort(), keys, recipe.name);
    assert.ok(!spells.some((spell) => spell.name === recipe.name), recipe.name);
    for (let level = 1; level <= 20; level++) {
      const text = recipe.description(level);
      assert.match(text, /^[A-Z].*\.$/, recipe.name);
      assert.doesNotMatch(text, /undefined|\{|\.\.| {2}/, recipe.name);
      const [effect, targets] = recipeShorthand[recipe.name](level);
      assert.ok(effect && targets && effect.length <= 48 && !effect.includes('undefined'), `${recipe.name}: ${effect}`);
      for (const dice of effect.match(/\d+d\d+/g) ?? []) assert.ok(text.includes(dice), `${recipe.name} ${level}`);
    }
  }
  for (const name of [...coreRecipes.core, ...coreRecipes.good]) assert.ok(find(recipes, name), name);
});

test('recipes known and slots follow the class table', () => {
  for (let level = 1; level <= 20; level++) {
    const c = make(level, { improvement_4: undefined });
    const casting = c['Spell Casting'];
    const wisdom = Math.floor((c['Ability Scores'].Wisdom - 10) / 2);
    assert.equal(casting.Known, level + 2);
    assert.equal(recipesOf(c).length, level + 2);
    assert.deepEqual(casting.Slots, { 1: wisdom + Math.ceil(level / 2) });
    assert.equal(Boolean(find(c['Spell List'], 'Goodberry')?.granted_by), level >= 3);
  }
  assert.deepEqual(createSpellList({ class: 'Chef', level: 1, modifier: -3, seed: 'a' }).slots, { 1: 1 });
});

test('recipes improve at levels 5, 11 and 17', () => {
  const cake = (level) => find(make(level, { known: ['Orange Cake', 'Creamy Milk Risotto'] })['Spell List'], 'Orange Cake').description;
  assert.deepEqual([1, 4, 5, 11, 17].map((level) => cake(level).match(/\dd6/)[0]), ['1d6', '1d6', '2d6', '3d6', '4d6']);
  const risotto = (level) => find(make(level, { known: ['Creamy Milk Risotto'] })['Spell List'], 'Creamy Milk Risotto').duration;
  assert.deepEqual([1, 5, 11, 17].map(risotto), ['1 minute', '10 minutes', '1 hour', '8 hours']);
  const [row] = summariseSpells(recipesOf(make(5, { known: ['Orange Cake'] })).filter((spell) => spell.known), 4, 5);
  assert.deepEqual([row.effect, row.range], ['2d6+4 healing', 'Self or 5ft']);
});

test('only chefs can learn recipes', () => {
  for (let i = 0; i < 40; i++) {
    for (const name of ['Bard', 'Warlock']) {
      const c = createCharacter({ class: name, level: 20, seed: `b${i}` });
      assert.deepEqual(recipesOf(c), [], name);
    }
  }
  assert.deepEqual(recipesOf(createCharacter({ class: 'Bard', level: 20, spells: 'none', seed: 'b' })), []);
  assert.throws(() => createCharacter({ class: 'Bard', level: 20, known: ['Orange Cake'], seed: 'b' }));
});

test('chefs get their weapons, saves, skills and feat', () => {
  const first = make(1);
  assert.deepEqual(first.Weapons.map(({ Name: name, Quantity: count }) => [name, count]).sort(), [['Chef\'s Knife', 10], ['Ladle', 1], ['Pan', 1]]);
  assert.equal(find(first.Weapons, 'Chef\'s Knife').Damage, '1d4+2');
  assert.equal(find(first.Weapons, 'Pan')['To Hit'], 2); // no Strength modifier, but proficient
  assert.deepEqual(first['Proficient Saves'], ['Dexterity', 'Wisdom']);
  const war = make(3, { subclass: 'War Chef' });
  assert.equal(find(war.Weapons, 'Butcher\'s Blade').Dice, '2d6');
  assert.ok(war['Proficient Saves'].includes('Strength'));
  const head = make(14, { subclass: 'Head Chef' });
  assert.ok(head['Proficient Saves'].includes('Charisma') && !find(head.Weapons, 'Butcher\'s Blade'));
  for (const skill of ['Deception', 'Intimidation', 'Persuasion']) assert.ok(head['Proficient Skills'].includes(skill));
  for (const skill of ['Medicine', 'Nature', 'Perception', 'Performance', 'Sleight Of Hand', 'Survival']) {
    assert.ok(make(20)['Proficient Skills'].includes(skill), skill);
  }
  const [four, five] = [4, 5].map((level) => make(level, level > 4 ? { practised_ability: 'Constitution' } : {})['Ability Scores']);
  assert.equal(five.Constitution, four.Constitution + 1);
});
