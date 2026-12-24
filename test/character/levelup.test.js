import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions, CHOICE_NAMES } from '../../public/character/generator/builder.js';
import { ABILITIES, modifier } from '../../public/character/generator/character.js';
import { suggestPoints } from '../../public/character/generator/improvements.js';
import { fillSpells, describeLevel } from '../../public/character/generator/levelup.js';
import { summariseSpells } from '../../public/character/generator/spellsummary.js';
import { classFeatures, subclassFeatures, improvementsFor, grown } from '../../public/character/generator/library/advancement.js';
import { pools } from '../../public/character/generator/library/options.js';
import subclassLibrary from '../../public/character/generator/library/subclasses.js';
import feats from '../../public/character/generator/library/feats.js';

const { classes } = listOptions();
const seeds = Array.from({ length: 25 }, (_, i) => `up-${i}`);
const levels = Array.from({ length: 20 }, (_, i) => i + 1);
const names = (spells, test = () => true) => spells.filter(test).map((spell) => spell.name);
const choicesOf = (c) => [...c['Racial Abilities'], ...c['Class Abilities']].flatMap((trait) => trait.choices ?? []);

// Every level of every class for a few seeds each, then of every subclass.
const climbs = classes.flatMap(({ name, subclasses, subclass_level: from }) => [
  ...seeds.map((seed) => ({
    label: `${name} ${seed}`, climb: levels.map((level) => createCharacter({ seed, class: name, level })),
  })),
  ...subclasses.flatMap((subclass) => seeds.slice(0, 4).map((seed) => ({
    label: `${subclass} ${seed}`,
    climb: levels.map((level) => createCharacter({ seed, class: name, level, ...(level >= from && { subclass }) })),
  }))),
]);

test('points go on the main ability, but only one if that raises its modifier', () => {
  const priority = ['Charisma', 'Constitution', 'Wisdom', 'Intelligence', 'Dexterity', 'Strength'];
  const suggest = (Charisma, Constitution, Wisdom) => (
    suggestPoints({ Charisma, Constitution, Wisdom, Intelligence: 12, Dexterity: 10, Strength: 8 }, priority));
  assert.deepEqual(suggest(16, 13, 13), ['Charisma', 'Charisma']);
  assert.deepEqual(suggest(17, 13, 13), ['Charisma', 'Constitution']);
  assert.deepEqual(suggest(17, 14, 13), ['Charisma', 'Wisdom']); // the odd score, not the next in line
  assert.deepEqual(suggest(17, 14, 12), ['Charisma', 'Constitution']); // nothing else is odd
  assert.deepEqual(suggest(19, 13, 13), ['Charisma', 'Constitution']);
  assert.deepEqual(suggest(20, 14, 13), ['Constitution', 'Constitution']);
  assert.deepEqual(suggest(20, 15, 13), ['Constitution', 'Wisdom']);
});

test('improvements follow that rule on real characters', () => {
  let feat = 0;
  let scores = 0;
  for (const { label, climb } of climbs) {
    const { ability_priority: priority, name } = classes.find((entry) => entry.name === climb[0].Class.Class);
    for (const level of improvementsFor(name)) {
      const [before, after] = [climb[level - 2], climb[level - 1]];
      const picked = choicesOf(after).find((choice) => choice.name === `improvement_${level}`);
      const gained = ABILITIES.flatMap((ability) => (
        Array(after['Ability Scores'][ability] - before['Ability Scores'][ability]).fill(ability)));
      if (picked.value === 'Ability scores') {
        scores += 1;
        assert.deepEqual(gained.sort(), suggestPoints(before['Ability Scores'], priority).sort(), `${label} ${level}`);
        assert.ok(before['Ability Scores'][priority[0]] < 20, `${label} ${level}`);
      } else {
        feat += 1;
        const { abilities } = feats.find((entry) => entry.name === picked.value);
        assert.equal(gained.length, abilities ? 1 : 0, `${label} ${level}`);
      }
      assert.ok(level === 20 || Object.values(after['Ability Scores']).every((score) => score <= 20), label);
    }
  }
  assert.ok(feat > 100 && scores > 100);
});

test('levelling up keeps everything the character already had', () => {
  for (const { label, climb } of climbs) {
    climb.slice(1).forEach((after, i) => {
      const before = climb[i];
      const at = `${label} to ${after.Level}`;
      const now = new Map(choicesOf(after).map((choice) => [choice.name, choice.value]));
      for (const { name, value } of choicesOf(before)) assert.equal(now.get(name), value, `${at}: ${name}`);
      for (const key of ['Name', 'Race', 'Background', 'Personality', 'Starting Equipment']) assert.deepEqual(after[key], before[key], at);
      for (const key of ['Proficient Skills', 'Expert Skills', 'Languages', 'Proficient Saves']) {
        assert.ok(before[key].every((entry) => after[key].includes(entry)), `${at}: ${key}`);
      }
      const known = names(after['Spell List']);
      // Clerics, druids and others are only guaranteed to keep what they had ready.
      assert.ok(names(before['Spell List'], (spell) => spell.known).every((name) => known.includes(name)), `${at}: spells`);
      // A wizard may stop preparing a ritual, which can be cast from the book instead.
      const ready = names(after['Spell List'], (spell) => spell.prepared || spell.ritual_casting);
      assert.ok(names(before['Spell List'], (spell) => spell.prepared).every((name) => ready.includes(name)), `${at}: prepared`);
      assert.ok(after.Stats['Max Health'] > before.Stats['Max Health'], at);
      assert.ok(after.Stats['Proficiency Bonus'] >= before.Stats['Proficiency Bonus'], at);
      assert.match(describeLevel(before, after), /reaches level \d+: \d+ more hit points/);
    });
  }
});

test('the sheet adds up at every level', () => {
  for (const { label, climb } of climbs) {
    for (const c of climb) {
      const at = `${label} ${c.Level}`;
      const casting = c['Spell Casting'];
      const list = c['Spell List'];
      const bonus = Math.ceil(c.Level / 4) + 1;
      assert.equal(c.Stats['Proficiency Bonus'], bonus, at);
      for (const key of ['Proficient Skills', 'Expert Skills', 'Languages', 'Proficient Saves']) {
        assert.equal(new Set(c[key]).size, c[key].length, `${at}: repeat in ${key}`);
      }
      assert.equal(new Set(names(list)).size, list.length, at);
      const traits = c['Class Abilities'].map((trait) => trait.name);
      assert.equal(new Set(traits).size, traits.length, `${at}: ${traits}`);
      if (casting.Modifier) {
        const chosen = list.filter((spell) => !spell.granted_by && !spell.once_a_day);
        assert.equal(names(chosen, (spell) => spell.level === 0).length, casting.Cantrips, at);
        assert.equal(names(chosen, (spell) => spell.level > 0 && spell.prepared).length, casting.Known ?? Math.min(casting.Prepared, casting.Spellbook ?? 99), at);
        assert.equal(casting['Spell save DC'], 8 + bonus + modifier(c['Ability Scores'][casting.Modifier]), at);
      }
      for (const { name, value, options } of choicesOf(c)) {
        assert.ok(CHOICE_NAMES.includes(name), name);
        assert.ok(options.includes(value) && new Set(options).size === options.length, `${at}: ${name}`);
      }
      assert.ok(!JSON.stringify({ ...c, 'Spell List': [] }).match(/null|undefined|NaN/), at);
      for (const row of summariseSpells(list.filter((spell) => spell.prepared), 3, c.Level)) {
        assert.ok(row.effect && row.targets && row.range, `${at}: ${row.name}`);
      }
    }
  }
});

test('features that grow are worded for the level', () => {
  const describe = (options, name) => {
    const c = createCharacter({ seed: 'g', ...options });
    return [...c['Racial Abilities'], ...c['Class Abilities']].find((trait) => trait.name.startsWith(name)).description;
  };
  const sources = {
    'Recipes': { class: 'Chef' }, 'Tools Required': { class: 'Artificer' }, 'Rage': { class: 'Barbarian' }, 'Bardic Inspiration': { class: 'Bard' },
    'Second Wind': { class: 'Fighter' }, 'Martial Arts': { class: 'Monk' }, 'Lay On Hands': { class: 'Paladin' },
    'Favoured Enemy': { class: 'Ranger' }, 'Natural Explorer': { class: 'Ranger' }, 'Expertise': { class: 'Rogue' },
    'Sneak Attack': { class: 'Rogue' }, 'Spellbook': { class: 'Wizard' }, 'Arcane Recovery': { class: 'Wizard' },
    'Draconic Resilience': { class: 'Sorcerer', subclass: 'Draconic Bloodline' }, 'Disciple Of Life': { class: 'Cleric', subclass: 'Life' },
    'Dark One\'s Blessing': { class: 'Warlock', subclass: 'The Fiend' }, 'Dwarven Toughness': { race: 'Dwarf', subrace: 'Hill Dwarf' },
    'Infernal Legacy': { race: 'Tiefling' }, 'Drow Magic': { race: 'Elf', subrace: 'Dark Elf (Drow)' }, 'Breath Weapon': { race: 'Dragonborn' },
  };
  assert.deepEqual(Object.keys(sources).sort(), Object.keys(grown).sort());
  for (const [name, options] of Object.entries(sources)) {
    assert.notEqual(describe({ ...options, level: 20 }, name), describe(options, name), name);
  }
  assert.match(describe({ class: 'Rogue', level: 5 }, 'Sneak Attack'), /extra 3d6/);
  assert.match(describe({ class: 'Barbarian', level: 9 }, 'Rage'), /\+3 bonus.*rage four times/s);
});

test('every later feature is laid out tidily', () => {
  const texts = new Set(climbs.flatMap(({ climb }) => climb.flatMap((c) => c['Class Abilities'].map((trait) => trait.description))));
  for (const text of texts) {
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      assert.ok(line && line === line.trim(), text);
      if (line.startsWith('* ')) assert.ok(/^\* /.test(lines[i - 1]) || lines[i - 1].endsWith(':'), text);
      if (line.startsWith('* ')) assert.doesNotMatch(line, /[.;,]$/, text);
      else assert.match(line, /[.:]$/, text);
    });
  }
  for (const { name, subclasses } of classes) {
    assert.ok(classFeatures[name], name);
    for (const subclass of subclasses) assert.ok(subclassFeatures[subclass], subclass);
  }
  const asked = [...Object.values(classFeatures), ...Object.values(subclassFeatures), ...subclassLibrary.map((entry) => entry.traits)].flat().filter((trait) => trait.pool);
  assert.deepEqual(asked.map((trait) => trait.pool).sort(), Object.keys(pools).sort());
});

test('features change the numbers on the sheet', () => {
  const base = { race: 'Tiefling', stat_generation: 'roll_in_order', scores: [14, 14, 14, 10, 14, 10], seed: 'n' };
  const at = (name, level, extra) => createCharacter({ ...base, class: name, level, ...extra });
  assert.equal(at('Barbarian', 5).Stats.Speed, 40);
  assert.equal(at('Monk', 6).Stats.Speed, 45);
  assert.equal(at('Monk', 5).Weapons.find((weapon) => weapon.Name === 'Unarmed Strike').Dice, '1d6');
  assert.equal(at('Monk', 14)['Proficient Saves'].length, 6);
  assert.ok(at('Rogue', 15)['Proficient Saves'].includes('Wisdom'));
  assert.equal(at('Fighter', 3).Stats['Max Health'], 12 + 8 + 8);
  const improve = { improvement_4: 'Tough' };
  assert.equal(at('Fighter', 4, improve).Stats['Max Health'], 14 + 3 * 10);
  assert.equal(at('Fighter', 4, { improvement_4: 'Mobile' }).Stats.Speed - at('Fighter', 3).Stats.Speed, 10);
  assert.equal(at('Fighter', 4, { improvement_4: 'Alert' }).Stats.Initiative, 7);
  assert.ok(at('Fighter', 4, { improvement_4: 'Resilient', ability_4_1: 'Wisdom' })['Proficient Saves'].includes('Wisdom'));
  const split = at('Fighter', 4, { improvement_4: 'Ability scores', ability_4_1: 'Charisma', ability_4_2: 'Charisma' });
  assert.equal(split['Ability Scores'].Charisma, at('Fighter', 3)['Ability Scores'].Charisma + 2);
  const barbarian = [19, 20].map((level) => at('Barbarian', level)['Ability Scores']);
  assert.equal(barbarian[1].Strength, Math.min(24, barbarian[0].Strength + 4));
  const paladin = at('Paladin', 6);
  assert.equal(paladin['Saving Throws'].Strength, modifier(paladin['Ability Scores'].Strength) + Math.max(1, modifier(paladin['Ability Scores'].Charisma)));
  const bard = at('Bard', 2);
  const untrained = Object.keys(bard.Skills).find((skill) => skill === 'Arcana' && !bard['Proficient Skills'].includes(skill));
  if (untrained) assert.equal(bard.Skills.Arcana, modifier(bard['Ability Scores'].Intelligence) + 1);
  // Tieflings gain spells of their own.
  assert.ok(names(at('Fighter', 5)['Spell List']).includes('Darkness'));
  assert.ok(!names(at('Fighter', 4)['Spell List']).includes('Darkness'));
});

test('spells the player marked are kept, and the new places filled', () => {
  for (const { name } of classes) {
    for (const seed of seeds.slice(0, 5)) {
      let options = { seed, class: name, race: 'Tiefling', level: 2 };
      const start = createCharacter(options);
      if (!start['Spell Casting'].Modifier) continue;
      const list = start['Spell List'].filter((spell) => !spell.granted_by);
      const learns = 'Known' in start['Spell Casting'] || 'Spellbook' in start['Spell Casting'];
      options.known = names(list, (spell) => spell.known && (learns || spell.level === 0));
      if ('Prepared' in start['Spell Casting']) options.prepared = names(list, (spell) => spell.level > 0 && spell.prepared);
      for (let level = 3; level <= 20; level++) {
        options = { ...options, level };
        const filled = fillSpells(options);
        const c = createCharacter({ ...options, ...filled });
        const casting = c['Spell Casting'];
        const mine = c['Spell List'].filter((spell) => !spell.granted_by && !spell.once_a_day);
        const at = `${name} ${seed} ${level}`;
        assert.equal(names(mine, (spell) => spell.level === 0 && spell.known).length, casting.Cantrips, at);
        const most = casting.Known ?? casting.Prepared;
        assert.equal(names(mine, (spell) => spell.level > 0 && spell.prepared).length, most, at);
        const free = names(c['Spell List'], (spell) => spell.granted_by);
        assert.ok(options.known.every((spell) => free.includes(spell) || filled.known.includes(spell)), at);
        // Everything has to fit in a link.
        for (const picks of Object.values(filled)) assert.ok(picks.join(',').length <= 1500, at);
        options = { ...options, ...filled };
      }
    }
  }
  assert.deepEqual(fillSpells({ class: 'Wizard', level: 2, spells: 'none', known: ['Light'] }), {});
});
