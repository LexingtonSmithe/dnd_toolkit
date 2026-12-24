import assert from 'node:assert/strict';
import { test } from 'node:test';
import spells from '../../public/character/generator/library/spells.js';
import shorthand from '../../public/character/generator/library/spellshorthand.js';
import { summariseSpells } from '../../public/character/generator/spellsummary.js';

const named = (...names) => spells.filter((spell) => names.includes(spell.name));

test('every cantrip and 1st-level spell has a short effect and targets', () => {
  assert.deepEqual(Object.keys(shorthand), spells.filter((spell) => spell.level < 2).map((spell) => spell.name));
  for (const [name, entry] of Object.entries(shorthand)) {
    assert.ok(entry.length === 2 || entry.length === 3, name);
    assert.ok(entry.every((text) => text && text.length <= 48), name);
  }
});

test('dice in the shorthand match the full description', () => {
  for (const spell of spells.filter(({ name }) => Object.hasOwn(shorthand, name))) {
    for (const dice of shorthand[spell.name][0].match(/\d+d\d+/g) ?? []) {
      assert.ok(spell.description.includes(dice), `${spell.name} ${dice}`);
    }
  }
});

test('saves in the shorthand match the full description', () => {
  const abilities = { STR: 'Strength', DEX: 'Dexterity', CON: 'Constitution', INT: 'Intelligence', WIS: 'Wisdom', CHA: 'Charisma' };
  for (const { name, description } of spells.filter((spell) => Object.hasOwn(shorthand, spell.name))) {
    const [effect] = shorthand[name];
    const [, code, result] = effect.match(/([A-Z]{3}) save ?(avoids|halves)?/) ?? [];
    if (code) assert.ok(description.includes(`${abilities[code]} save`), `${name}: ${code}`);
    if (result) assert.equal(result === 'halves', /halved|half/.test(description), name);
    if (/on a hit/.test(effect)) assert.match(description, /spell attack/, name);
  }
});

test('the summary shows five at most, damage and healing first', () => {
  const list = named('Guidance', 'Light', 'Sacred Flame', 'Bane', 'Bless', 'Burning Hands', 'Cure Wounds', 'Command');
  assert.deepEqual(summariseSpells(list, 3).map((spell) => spell.name), ['Sacred Flame', 'Bane', 'Bless', 'Burning Hands', 'Cure Wounds']);
  assert.deepEqual(summariseSpells([], 3), []);
});

test('a range of Self only goes with the caster or an area around them', () => {
  for (const spell of spells.filter(({ name }) => Object.hasOwn(shorthand, name))) {
    const [{ range, targets }] = summariseSpells([spell], 0);
    if (range === 'Self') assert.match(targets, /^Self|within|cone|cube|line$/i, spell.name);
  }
  assert.equal(summariseSpells(named('Lightning Lure'), 0)[0].range, '15ft');
});

test('ranges are short and healing includes the modifier', () => {
  const [cure] = summariseSpells(named('Cure Wounds'), 3);
  assert.deepEqual(cure, { level: 1, name: 'Cure Wounds', range: 'Touch', effect: '1d8+3 healing', targets: '1 creature' });
  const effect = (modifier) => summariseSpells(named('Healing Word'), modifier)[0].effect;
  assert.deepEqual([-1, 0, null].map(effect), ['1d4-1 healing', '1d4 healing', '1d4 healing']);
  assert.deepEqual(summariseSpells(named('Burning Hands', 'Fire Bolt'), 0).map((spell) => spell.range), ['120ft', 'Self']);
});
