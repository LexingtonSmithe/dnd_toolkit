// Subclasses from Xanathar's Guide, Tasha's Cauldron and the Sword Coast guide.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions } from '../../public/character/generator/builder.js';
import { modifier } from '../../public/character/generator/character.js';
import { fillSpells } from '../../public/character/generator/levelup.js';
import { createSeed, isOldSeed } from '../../public/character/generator/utils.js';
import { all, addedNames } from '../../public/character/generator/library/expansions/index.js';
import classes from '../../public/character/generator/library/classes.js';

const base = { race: 'Dwarf', subrace: 'Hill Dwarf', stat_generation: 'roll_in_order', scores: [15, 14, 14, 14, 16, 16], seed: 'books' };
const make = (className, subclass, level, extra) => createCharacter({ ...base, class: className, level, ...(subclass && { subclass }), ...extra });
const find = (list, name) => list.find((entry) => (entry.name ?? entry.Name) === name);
const plain = { improvement_4: 'Ability scores', ability_4_1: 'Strength', ability_4_2: 'Strength' };

test('every official class has some, and no two subclasses share a name', () => {
  assert.equal(all.length, 66);
  for (const { name } of classes) assert.equal(addedNames(name).length > 0, name !== 'Chef', name);
  const names = classes.flatMap((entry) => entry.subclasses);
  assert.equal(new Set(names).size, names.length);
  for (const { className, name } of all) {
    assert.ok(listOptions().classes.find((entry) => entry.name === className).subclasses.includes(name), name);
  }
});

test('seeds from before they were added keep the subclass they had', () => {
  assert.ok(!isOldSeed(createSeed()));
  let added = 0;
  for (const { name, subclasses, added_subclasses: extra, subclass_level: level } of classes) {
    const first = subclasses.filter((subclass) => !extra.includes(subclass));
    for (let i = 0; i < 40; i++) {
      const old = (0xabc0000000 + i).toString(16);
      assert.ok(isOldSeed(old));
      assert.ok(first.includes(createCharacter({ seed: old, class: name, level }).Class['Sub-Class']), `${name} ${old}`);
      if (extra.includes(createCharacter({ seed: `${old}ff`, class: name, level }).Class['Sub-Class'])) added += 1;
    }
    // They can still be asked for.
    if (extra.length) assert.equal(createCharacter({ seed: 'abc0000000', class: name, level, subclass: extra[0] }).Class['Sub-Class'], extra[0]);
  }
  assert.ok(added > 200);
});

test('proficiencies they give are on the sheet', () => {
  const smith = make('Artificer', 'Battle Smith', 3);
  assert.ok(smith.Proficiencies.includes('Martial Weapons') && smith['Tool Proficiencies'].includes('Smiths tools'));
  assert.ok(!make('Artificer', null, 2).Proficiencies.includes('Martial Weapons'));
  assert.ok(make('Cleric', 'Forge', 1)['Tool Proficiencies'].includes('Smiths tools'));
  assert.ok(make('Cleric', 'Arcana', 1)['Proficient Skills'].includes('Arcana'));
  assert.ok(make('Cleric', 'Order', 1, { subclass_skill: 'Intimidation' })['Proficient Skills'].includes('Intimidation'));
  assert.ok(make('Fighter', 'Samurai', 7)['Proficient Saves'].includes('Wisdom'));
  assert.ok(make('Ranger', 'Gloom Stalker', 7)['Proficient Saves'].includes('Wisdom'));
  const scout = make('Rogue', 'Scout', 3);
  for (const skill of ['Nature', 'Survival']) assert.ok(scout['Expert Skills'].includes(skill) && scout['Proficient Skills'].includes(skill), skill);
});

test('features that change numbers do so', () => {
  const plus = (c, ability) => modifier(c['Ability Scores'][ability]);
  const initiative = (c, more) => assert.equal(c.Stats.Initiative, plus(c, 'Dexterity') + more(c), c.Class['Sub-Class']);
  initiative(make('Rogue', 'Swashbuckler', 3), (c) => plus(c, 'Charisma'));
  initiative(make('Rogue', 'Thief', 3), () => 0);
  initiative(make('Ranger', 'Gloom Stalker', 3), (c) => plus(c, 'Wisdom'));
  initiative(make('Wizard', 'War Magic', 2), (c) => plus(c, 'Intelligence'));
  initiative(make('Paladin', 'Watchers', 7, plain), () => 3);
  assert.equal(make('Paladin', 'Glory', 7, plain).Stats.Speed - make('Paladin', 'Glory', 6, plain).Stats.Speed, 10);

  const samurai = [6, 7].map((level) => make('Fighter', 'Samurai', level, { ...plain, improvement_6: 'Tough', subclass_skill: 'History' }));
  assert.equal(samurai[1].Skills.Persuasion - samurai[0].Skills.Persuasion, plus(samurai[1], 'Wisdom'));

  const worn = new Set();
  for (let i = 0; i < 40; i++) {
    const [before, after] = [5, 6].map((level) => make('Cleric', 'Forge', level, { ...plain, seed: `f${i}` }));
    const heavy = before.Stats.Armour.includes('Chain Mail');
    assert.equal(after.Stats['Armour Class'] - before.Stats['Armour Class'], heavy ? 1 : 0);
    worn.add(heavy);
  }
  assert.equal(worn.size, 2);

  const swords = ['Dueling', 'Two-weapon Fighting'].map((style) => make('Bard', 'Swords', 3, { swords_style: style }));
  const oneHanded = swords[0].Weapons.find((weapon) => weapon.Range.startsWith('Melee') && !weapon.Properties.includes('Two-handed'));
  assert.notEqual(oneHanded.Damage, find(swords[1].Weapons, oneHanded.Name).Damage);
});

test('chosen spells follow the choice', () => {
  const arcana = make('Cleric', 'Arcana', 1, { subclass_spell_1: 'Fire Bolt', subclass_spell_2: 'Mage Hand' });
  for (const name of ['Fire Bolt', 'Mage Hand']) assert.equal(find(arcana['Spell List'], name).granted_by, 'Cleric (Arcana)');
  const soul = make('Sorcerer', 'Divine Soul', 1, { subclass_spell_1: 'Law (Bless)' });
  assert.ok(find(soul['Spell List'], 'Bless').granted_by);
  const archer = make('Fighter', 'Arcane Archer', 3, { subclass_spell_1: 'Druidcraft' });
  assert.ok(find(archer['Spell List'], 'Druidcraft').known);
  const offered = make('Warlock', 'The Genie', 5, { genie_kind: 'Efreeti', spells: 'none' })['Spell List'];
  assert.ok(find(offered, 'Fireball') && find(offered, 'Phantasmal Force') && !find(offered, 'Sleet Storm'));
});

test('divine souls learn from the cleric list too', () => {
  const learned = Array.from({ length: 20 }, (_, i) => make('Sorcerer', 'Divine Soul', 9, { seed: `d${i}` })['Spell List'])
    .flat().filter((spell) => !spell.granted_by);
  assert.ok(learned.some((spell) => !spell.classes.includes('Sorcerer') && spell.level === 0));
  assert.ok(learned.some((spell) => !spell.classes.includes('Sorcerer') && spell.level > 0));
  assert.ok(learned.every((spell) => ['Sorcerer', 'Cleric'].some((name) => spell.classes.includes(name))));
  // So the player can mark them.
  assert.ok(find(make('Sorcerer', 'Divine Soul', 5, { known: ['Spirit Guardians'] })['Spell List'], 'Spirit Guardians').known);
});

test('a cantrip the player marked can become free later', () => {
  const options = { ...base, class: 'Druid', level: 1, known: ['Guidance', 'Druidcraft'] };
  assert.ok(createCharacter(options));
  const up = { ...options, level: 2, subclass: 'Stars' };
  const { known } = fillSpells(up);
  assert.ok(known.length === 2 && known.includes('Druidcraft') && !known.includes('Guidance'));
  assert.ok(find(createCharacter({ ...up, known })['Spell List'], 'Guidance').granted_by);
});

test('text that grows gives the right numbers', () => {
  const text = (className, subclass, level, name, extra) => find(make(className, subclass, level, extra)['Class Abilities'], name).description;
  assert.match(text('Warlock', 'The Celestial', 1, 'Healing Light'), /pool of 2 d6s/);
  assert.match(text('Warlock', 'The Celestial', 9, 'Healing Light'), /pool of 10 d6s/);
  assert.match(text('Barbarian', 'Storm Herald', 10, 'Storm Aura', { storm_aura: 'Sea' }), /2d6 lightning/);
  assert.match(text('Fighter', 'Arcane Archer', 18, 'Arcane Shot', { arcane_shot_1: 'Bursting Arrow' }), /take 4d6 force/);
  assert.match(text('Fighter', 'Psi Warrior', 9, 'Psionic Power'), /8 psionic energy dice, which are d8s/);
  assert.match(text('Rogue', 'Phantom', 9, 'Wails From The Grave'), /deal 3d6 necrotic/);
});
