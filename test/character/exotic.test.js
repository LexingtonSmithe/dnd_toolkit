import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions, readOptions, OptionError } from '../../public/character/generator/builder.js';
import { describeLevel } from '../../public/character/generator/levelup.js';
import { exoticSpells } from '../../public/character/generator/library/exotic.js';
import spells from '../../public/character/generator/library/spells.js';

const { races, classes } = listOptions();
const exotic = races.filter((race) => race.type === 'exotic');
const added = races.filter((race) => race.type === 'standard' && race.exotic_subraces.length)
  .map((race) => ({ name: race.name, subraces: race.exotic_subraces }));
const isExotic = (c) => exotic.some((race) => race.name === c.Race.Race) || added.some((race) => race.subraces.includes(c.Race['Sub-Race']));
const seeds = Array.from({ length: 1500 }, (_, i) => `exotic-${i}`);
const fixed = { stat_generation: 'roll_in_order', scores: [10, 14, 12, 10, 10, 10], seed: 'x' };

test('every race is standard or exotic', () => {
  assert.equal(races.filter((race) => race.type === 'standard').length, 9);
  assert.equal(exotic.length, 21);
  assert.equal(races.length, 30);
  assert.deepEqual(added, [
    { name: 'Dwarf', subraces: ['Duergar'] }, { name: 'Elf', subraces: ['Sea Elf', 'Eladrin', 'Shadar-Kai'] }, { name: 'Gnome', subraces: ['Deep Gnome'] },
  ]);
});

test('exotic races only turn up when allowed, and then all of them do', () => {
  const seen = new Set();
  for (const seed of seeds) {
    const usual = createCharacter({ seed });
    assert.ok(!isExotic(usual));
    assert.deepEqual(createCharacter({ seed, exotic: false }), usual);
    const c = createCharacter({ seed, exotic: true });
    seen.add(c.Race.Race).add(c.Race['Sub-Race']);
    if (!isExotic(c)) assert.deepEqual(c, usual);
  }
  for (const { name, subraces } of races) for (const part of [name, ...subraces]) assert.ok(seen.has(part), part);
  for (const { name: race } of added) for (const seed of seeds.slice(0, 100)) assert.ok(!isExotic(createCharacter({ seed, race })));
  assert.equal(createCharacter({ race: 'Tabaxi' }).Race.Race, 'Tabaxi');
  assert.equal(readOptions({ exotic: 'true' }).exotic, true);
  assert.throws(() => readOptions({ exotic: 'maybe' }), OptionError);
});

test('every exotic race works with every class, at any level', () => {
  for (const { name: race, subraces } of [...exotic, ...added]) {
    for (const subrace of subraces.length ? subraces : [undefined]) {
      for (const { name } of classes) {
        for (const level of [1, 3, 5, 20]) {
          const c = createCharacter({ race, subrace, class: name, level, seed: `${race}${level}` });
          const at = `${race} ${subrace} ${name} ${level}`;
          assert.doesNotMatch(JSON.stringify({ ...c, 'Spell List': [] }), /null|undefined|NaN/, at);
          for (const part of [c['Proficient Skills'], c.Languages, c.Proficiencies, c['Tool Proficiencies'], c['Spell List'].map((spell) => spell.name)]) {
            assert.equal(new Set(part).size, part.length, at);
          }
          for (const trait of c['Racial Abilities']) {
            assert.ok(!('level' in trait), at);
            for (const line of trait.description.split('\n')) assert.match(line, /^\* .*[^.]$|^[^*].*[.:]$/, `${at}: ${line}`);
            for (const { spell, from } of exoticSpells[trait.name] ?? []) {
              assert.equal(c['Spell List'].some((entry) => entry.name === spell && entry.granted_by), from <= level, `${at}: ${spell}`);
              assert.equal(trait.description.toLowerCase().includes(spell.toLowerCase()), from <= level, `${at}: ${spell}`);
            }
          }
        }
      }
    }
  }
  for (const { spell } of Object.values(exoticSpells).flat()) assert.ok(spells.some((entry) => entry.name === spell), spell);
});

test('exotic races change the numbers on the sheet', () => {
  const make = (race, more) => createCharacter({ ...fixed, race, class: 'Fighter', ...more });
  for (let i = 0; i < 40; i++) {
    const tortle = make('Tortle', { seed: `t${i}` });
    const shield = tortle.Equipped.some((slot) => slot.Item === 'Shield');
    assert.equal(tortle.Stats['Armour Class'], shield ? 19 : 17);
    assert.equal(tortle.Stats.Armour, shield ? 'Natural armour, Shield' : 'Natural armour');
    assert.equal(tortle.Equipped.find((slot) => slot.Slot === 'Armour').Item, 'None');
  }
  assert.equal(make('Locathah', { class: 'Wizard' }).Stats['Armour Class'], 14); // 15 Dexterity
  assert.equal(make('Harengon').Stats.Initiative, make('Human').Stats.Initiative + 2);
  assert.equal(make('Fairy', { class: 'Wizard' })['Ability Scores'].Intelligence, 12);
  for (const race of ['Goblin', 'Kobold']) assert.equal(make(race).Stats.Size, 'Small');
  assert.match(make('Goblin', { level: 7 })['Racial Abilities'].find((trait) => trait.name === 'Fury Of The Small').description, /7 extra damage/);
  const seaElf = make('Elf', { subrace: 'Sea Elf' });
  assert.deepEqual([seaElf['Ability Scores'].Dexterity, seaElf['Ability Scores'].Constitution], [16, 13]);
  assert.ok(seaElf.Languages.includes('Aquan') && seaElf['Proficient Skills'].includes('Perception'));
  const scores = (race, subrace) => Object.values(make(race, { subrace })['Ability Scores']);
  assert.deepEqual(scores('Elf', 'Eladrin'), [10, 16, 12, 10, 10, 11]);
  assert.deepEqual(scores('Elf', 'Shadar-Kai'), [10, 16, 13, 10, 10, 10]);
  assert.deepEqual(scores('Dwarf', 'Duergar'), [11, 14, 14, 10, 10, 10]);
  assert.deepEqual(scores('Gnome', 'Deep Gnome'), [10, 15, 12, 12, 10, 10]);
  assert.ok(make('Dwarf', { subrace: 'Duergar' })['Tool Proficiencies'].includes('One type of artisans tools'));
  assert.equal(make('Verdan').Stats.Size, 'Small');
  assert.equal(make('Verdan', { level: 5 }).Stats.Size, 'Medium');
  assert.ok(make('Tabaxi').Weapons.some((weapon) => weapon.Name === 'Claws' && weapon.Dice === '1d4'));
  const kenku = make('Kenku')['Proficient Skills'];
  assert.ok(['Acrobatics', 'Deception', 'Stealth', 'Sleight Of Hand'].filter((skill) => kenku.includes(skill)).length >= 2);
});

test('a racial trait gained later is mentioned on levelling up', () => {
  const aasimar = (level) => createCharacter({ ...fixed, race: 'Aasimar', subrace: 'Fallen Aasimar', class: 'Fighter', level });
  assert.ok(!aasimar(2)['Racial Abilities'].some((trait) => trait.name === 'Necrotic Shroud'));
  assert.match(describeLevel(aasimar(2), aasimar(3)), /Necrotic Shroud/);
});
