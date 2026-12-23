import test from 'node:test';
import assert from 'node:assert/strict';
import spells from '../public/generator/library/spells.js';
import classes from '../public/generator/library/classes.js';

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
    const known = (level) => spells.filter((spell) => spell.level === level && spell.classes.includes(name)).length;
    assert.ok(known(0) >= spellcasting.cantrips, name);
    assert.ok(known(1) >= (Number(spellcasting.first_level_known) || 1), name);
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
