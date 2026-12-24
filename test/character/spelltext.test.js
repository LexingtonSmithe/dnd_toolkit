import assert from 'node:assert/strict';
import { test } from 'node:test';
import spells from '../../public/character/generator/library/spells.js';
import { createSpellList } from '../../public/character/generator/spelllist.js';
import { createCharacter } from '../../public/character/generator/builder.js';
import { spellText } from '../../public/character/generator/spelltext.js';

const text = (name, level, slot = 1) => spellText(spells.find((spell) => spell.name === name), level, slot);
const GROWTH = /levels? \d+, |at level 5|higher slot|-level slot|slots? of \d/i;

test('nothing on a level 1 list talks about levelling up', () => {
  for (const spell of spells.filter(({ level }) => level < 2)) {
    const now = spellText(spell, 1, 1);
    assert.doesNotMatch(now, GROWTH, spell.name);
    assert.match(now, /\.$/, spell.name);
    // Only whole sentences go. What is left is word for word.
    assert.ok(spell.description.startsWith(now), spell.name);
  }
});

test('cantrips have the right number of dice at each level', () => {
  const at = (name, find) => [1, 4, 5, 10, 11, 16, 17, 20].map((level) => text(name, level).match(find)[0]);
  assert.deepEqual(at('Fire Bolt', /\dd10/), ['1d10', '1d10', '2d10', '2d10', '3d10', '3d10', '4d10', '4d10']);
  assert.match(text('Toll the Dead', 5), /2d8 necrotic damage, or 2d12/);
  assert.match(text('Mind Sliver', 5), /2d6 psychic damage and subtracts 1d4/);
  assert.match(text('Magic Stone', 20), /1d6 bludgeoning/);
  assert.match(text('Booming Blade', 5), /takes 2d8 thunder.*The hit itself also deals 1d8 thunder damage\.$/);
  assert.match(text('Green-Flame Blade', 11), /a further 2d8 fire damage\.$/);
  assert.match(text('Eldritch Blast', 17), /1d10 force damage\. You fire four beams/);
  for (const spell of spells.filter(({ level }) => level === 0)) {
    for (const level of [1, 5, 11, 17]) assert.doesNotMatch(spellText(spell, level, 9), GROWTH, spell.name);
  }
});

test('higher slots are only mentioned to characters who have them', () => {
  assert.doesNotMatch(text('Cure Wounds', 2, 1), /slot/);
  assert.match(text('Cure Wounds', 3, 2), /Each higher slot level/);
  for (const spell of spells.filter(({ level }) => level > 0)) {
    const now = spellText(spell, 20, spell.level);
    assert.ok(now.length > 0 && !/higher slot|-level slot/i.test(now), spell.name);
  }
});

test('spell lists and characters use the text for their level', () => {
  const list = (level) => createSpellList({ class: 'Warlock', level, modifier: 3, seed: 'a' }).spells;
  assert.ok(list(1).every((spell) => !GROWTH.test(spell.description)));
  for (let i = 0; i < 60; i++) {
    for (const spell of createCharacter({ seed: `t${i}` })['Spell List']) assert.doesNotMatch(spell.description, GROWTH, spell.name);
  }
});
