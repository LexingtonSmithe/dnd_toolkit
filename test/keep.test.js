// What is saved stays the same when a generator changes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fillResults, findResult, sameChoices } from '../public/kit/keep.js';
import { createCharacter, readOptions } from '../public/character/generator/builder.js';
import { generateEncounter } from '../public/encounter/encounters/encounter.js';
import { parseEncounter } from '../public/encounter/encounters/params.js';
import { rollNpc } from '../public/npc/npcs/npc.js';
import { generateOneShot } from '../public/one-shot/generator/oneshot.js';
import { parse } from '../public/one-shot/generator/params.js';

test('choices are the same in any order, and as text or numbers', () => {
  assert.ok(sameChoices({ seed: 'a', level: 3 }, { level: '3', seed: 'a' }));
  assert.ok(!sameChoices({ seed: 'a' }, { seed: 'a', level: '3' }));
  assert.ok(sameChoices({ seed: 'a', name: 'Bul' }, { seed: 'a' }, ['name']));
});

test('only an entry with a result is found, by its choices as they would be now', () => {
  const saved = [{ query: { seed: 'a' } }, { query: { seed: 'b', faction: 'fey' }, result: 1 }];
  const modern = ({ faction, ...rest }) => (faction ? { ...rest, theme: faction } : rest);
  assert.equal(findResult(saved, { seed: 'a' }), undefined);
  assert.equal(findResult(saved, { theme: 'fey', seed: 'b' }, { modern })?.result, 1);
});

test('older entries are given a result once, and ones that can’t be made are left alone', () => {
  const saved = [{ name: 'Old', query: { seed: 'a', level: 3 } }, { name: 'New', query: { seed: 'b' }, result: 'kept' }, { name: 'Broken', query: {} }];
  const make = ({ seed, level }) => {
    if (!seed) throw new Error('No seed');
    return `made ${seed} ${typeof level}`;
  };
  const filled = fillResults(saved, make);
  assert.deepEqual(filled.map(({ name, result }) => [name, result]), [['Old', 'made a string'], ['New', 'kept'], ['Broken', undefined]]);
  assert.equal(fillResults(filled, make), null);
});

test('everything that is kept survives being stored', () => {
  for (const made of [
    ...['Fighter', 'Wizard', 'Chef'].map((one) => createCharacter(readOptions({ seed: 'k1', class: one, level: '9' }))),
    rollNpc({ seed: 'k1' }), generateEncounter(parseEncounter({ seed: 'k1' })), generateOneShot(parse('oneshots', { seed: 'k1' })),
  ]) assert.deepEqual(JSON.parse(JSON.stringify(made)), made);
});

test('a one-shot uses somebody saved as they were, not as they would be made now', () => {
  const params = parse('oneshots', { seed: 'k1', patronNpc: 'seed=p1' });
  const { npc } = rollNpc({ seed: 'p1' });
  assert.equal(generateOneShot({ ...params, people: { patronNpc: null } }).setup.patron.name, npc.name);
  assert.equal(generateOneShot({ ...params, people: { patronNpc: { ...npc, name: 'Old Bul' } } }).setup.patron.name, 'Old Bul');
});
