import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions, readOptions } from '../../public/character/generator/builder.js';
import { outstanding } from '../../public/character/outstanding.js';

const make = (query) => createCharacter(readOptions({ seed: 'print', ...query }));
const texts = (character, options) => outstanding(character, options).map((entry) => entry.text);

test('a character with everything picked has nothing outstanding', () => {
  for (const { name } of listOptions().classes) {
    for (let level = 1; level <= 20; level += 1) {
      for (const seed of ['a', 'b', 'c']) {
        assert.deepEqual(outstanding(make({ seed, class: name, level: String(level) })), [], `${name} ${level} ${seed}`);
      }
    }
  }
});

test('spells left to choose are counted', () => {
  assert.deepEqual(texts(make({ class: 'Wizard', spells: 'none' })).slice(0, 2), [
    '3 more cantrips to choose (0 of 3 chosen).',
    '6 more spells to learn (0 of 6 chosen).',
  ]);
  assert.match(texts(make({ class: 'Cleric', prepared: 'none' }))[0], /^\d more spells to prepare \(0 of \d chosen\)\.$/);
});

test('one spell unmarked is noticed', () => {
  const full = make({ class: 'Sorcerer' });
  const known = full['Spell List'].filter((spell) => !spell.granted_by && spell.known).map((spell) => spell.name);
  const cantrip = full['Spell List'].find((spell) => spell.level === 0 && !spell.granted_by).name;
  const query = { class: 'Sorcerer', known: known.filter((name) => name !== cantrip).join(',') };
  assert.deepEqual(texts(make(query)), ['1 more cantrip to choose (3 of 4 chosen).']);
});

test('unrolled scores are noticed, without guessing how many spells can be prepared', () => {
  const cleric = make({ class: 'Cleric', prepared: 'none' });
  assert.deepEqual(outstanding(cleric, { unrolled: true }), [{ tab: 'Core', text: 'The ability scores haven’t been rolled.' }]);
});
