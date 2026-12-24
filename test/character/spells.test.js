import test from 'node:test';
import assert from 'node:assert/strict';
import spells from '../../public/character/generator/library/spells.js';
import recipes from '../../public/character/generator/library/recipes.js';
import classes from '../../public/character/generator/library/classes.js';
import { spellLimits } from '../../public/character/generator/spellcasting.js';
import { createCharacter } from '../../public/character/generator/builder.js';

const SCHOOLS = [
  'Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation',
];
const CASTERS = ['Artificer', 'Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard'];
const find = (name) => spells.find((spell) => spell.name === name);

test('every spell from each book is there once', () => {
  const count = (source) => spells.filter((spell) => spell.source === source).length;
  assert.deepEqual([count('PHB'), count('XGE'), count('TCE')], [361, 95, 21]);
  assert.equal(spells.length, 477);
  assert.equal(new Set(spells.map((spell) => spell.name)).size, spells.length);
});

test('every spell is complete', () => {
  const keys = Object.keys(spells[0]);
  for (const spell of spells) {
    const { name } = spell;
    assert.deepEqual(Object.keys(spell), keys, name);
    assert.ok(Number.isInteger(spell.level) && spell.level >= 0 && spell.level <= 9, name);
    assert.ok(SCHOOLS.includes(spell.school), name);
    assert.match(spell.casting_time, /^\d+ (action|bonus action|reaction|minute|hour)/, name);
    for (const key of ['name', 'range', 'duration', 'description']) assert.ok(spell[key].trim(), `${name}: ${key}`);
    assert.match(spell.description, /\.$/, name);
    assert.doesNotMatch(spell.description, /[{}|]/, name);
    assert.equal(typeof spell.ritual, 'boolean', name);
    assert.equal(typeof spell.concentration, 'boolean', name);
    assert.ok(spell.components.length && spell.components.every((part) => ['V', 'S', 'M'].includes(part)), name);
    assert.equal(spell.components.includes('M'), Boolean(spell.material), name);
    assert.ok(spell.classes.length && spell.classes.every((entry) => CASTERS.includes(entry)), name);
  }
});

test('every spellcasting class has enough cantrips and first level spells to choose from', () => {
  for (const { name, spellcasting } of classes) {
    if (!spellcasting.modifier) continue;
    const known = (level) => [...spells, ...recipes].filter((spell) => spell.level === level && spell.classes.includes(name)).length;
    const limits = spellLimits(name, 1, 5);
    assert.ok(known(0) >= limits.cantrips, name);
    assert.ok(known(1) >= (limits.spellbook ?? limits.known ?? limits.prepared), name);
  }
});

test('known spells read correctly', () => {
  const { description, ...fireball } = find('Fireball');
  assert.match(description, /8d6 fire/);
  assert.deepEqual(fireball, {
    name: 'Fireball',
    source: 'PHB',
    level: 3,
    school: 'Evocation',
    casting_time: '1 action',
    ritual: false,
    range: '150 feet',
    components: ['V', 'S', 'M'],
    material: 'Bat guano and sulphur',
    duration: 'Instantaneous',
    concentration: false,
    classes: ['Sorcerer', 'Wizard'],
  });
  const detectMagic = find('Detect Magic');
  assert.ok(detectMagic.ritual && detectMagic.concentration);
  assert.equal(detectMagic.duration, 'Up to 10 minutes');
  assert.equal(find('Toll the Dead').source, 'XGE');
  assert.equal(find('Mind Sliver').source, 'TCE');
});

test('spell limits grow with level', () => {
  const none = { spellbook: null, once_a_day: [], slots_return_on: 'long rest' };
  assert.deepEqual(spellLimits('Cleric', 1, 3), { ...none, cantrips: 3, slots: { 1: 2 }, known: null, prepared: 4 });
  assert.deepEqual(spellLimits('Wizard', 5, 4), {
    ...none, cantrips: 4, slots: { 1: 4, 2: 3, 3: 2 }, known: null, prepared: 9, spellbook: 14,
  });
  assert.deepEqual(spellLimits('Paladin', 1, 3), { ...none, cantrips: 0, slots: {}, known: null, prepared: 0 });
  assert.deepEqual(spellLimits('Ranger', 5, 2), { ...none, cantrips: 0, slots: { 1: 4, 2: 2 }, known: 4, prepared: null });
  assert.deepEqual(spellLimits('Artificer', 1, 3), { ...none, cantrips: 2, slots: { 1: 2 }, known: null, prepared: 3 });
  assert.deepEqual(spellLimits('Sorcerer', 20, 5).slots, { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3, 6: 2, 7: 2, 8: 1, 9: 1 });
});

test('warlocks have a few slots of one level, and once-a-day spells later', () => {
  assert.deepEqual(spellLimits('Warlock', 1, 3).slots, { 1: 1 });
  assert.deepEqual(spellLimits('Warlock', 4, 3).slots, { 2: 2 });
  const high = spellLimits('Warlock', 17, 5);
  assert.deepEqual([high.slots, high.once_a_day, high.slots_return_on], [{ 5: 4 }, [6, 7, 8, 9], 'short rest']);
});

test('spell limits handle low modifiers, other classes and bad levels', () => {
  assert.equal(spellLimits('Druid', 1, -2).prepared, 1);
  assert.equal(spellLimits('Fighter', 5, 0), null);
  assert.equal(spellLimits('__proto__', 5, 0), null);
  for (const level of [0, 21, 1.5, '3']) assert.throws(() => spellLimits('Bard', level, 0), RangeError);
  assert.throws(() => spellLimits('Bard', 1), TypeError);
});

test('the sheet shows the limits for the class', () => {
  const sheet = (name) => createCharacter({ seed: 'limits', class: name, race: 'Tiefling' })['Spell Casting'];
  assert.equal(sheet('Cleric').Cantrips, 3);
  assert.deepEqual(sheet('Warlock')['Slots'], { 1: 1 });
  assert.equal(sheet('Bard').Known, 4);
  assert.ok(!('Prepared' in sheet('Bard')) && !('Known' in sheet('Cleric')));
  const wizard = sheet('Wizard');
  assert.equal(wizard.Spellbook, 6);
  assert.equal(wizard.Prepared, 1 + wizard['Spell attack modifier'] - 2);
  assert.deepEqual(sheet('Paladin'), {});
});
