import test from 'node:test';
import assert from 'node:assert/strict';
import { dangers, factions, levels, threats } from '../../public/one-shot/generator/tables.js';
import { generateEncounter } from '../../public/one-shot/generator/encounter.js';
import { generateOneShot } from '../../public/one-shot/generator/oneshot.js';
import { isTooStrong, rangeFor, totalXp } from '../../public/encounter/encounters/balance.js';

const oneShot = (extra = {}) => generateOneShot({ seed: 's', level: '3', partySize: 4, danger: 'moderate', threat: 'balanced', rerolls: {}, ...extra });

test('every fight is as hard as its room should be, or says why not', () => {
  let over = 0, under = 0, total = 0;
  for (const level of Object.keys(levels)) for (const { id: danger } of dangers) for (const { id: threat, enemyShare } of threats)
    for (const { id: faction } of factions) for (const partySize of [1, 4, 8]) for (const role of ['guardian', 'setback', 'climax']) {
      const e = generateEncounter({ seed: 'x', level, danger, threat, faction, partySize, role });
      const count = e.enemies.reduce((n, g) => n + g.count, 0);
      assert.ok(count >= 1 && count <= Math.max(3, partySize * 2));
      assert.deepEqual(e.enemies.map((g) => g.leader), e.enemies.map((_, i) => i === 0));
      const range = rangeFor(level, partySize, e.danger);
      total++;
      if (totalXp(e.enemies) > range.upTo * enemyShare) { over++; assert.ok(e.notes[0].startsWith('Tough fight')); assert.equal(count, 1); }
      else {
        assert.deepEqual(e.notes, []);
        assert.ok(!e.enemies.some(({ cr }) => isTooStrong(cr, Number(level))), e.group);
        if (totalXp(e.enemies) <= range.over * enemyShare) under++;
      }
    }
  assert.ok(over / total < 0.05, `${over} of ${total} over budget`);
  assert.ok(under / total < 0.05, `${under} of ${total} too easy`);
});

test('the villain has somebody to lead, wherever the numbers allow it', () => {
  let alone = 0;
  for (let i = 0; i < 300; i++) if (oneShot({ seed: `lead${i}`, level: Object.keys(levels)[i % 5] }).rooms[3].encounter.enemies.reduce((n, e) => n + e.count, 0) === 1) alone++;
  assert.ok(alone < 15, `${alone} alone`);
});

test('threat scales with level and danger', () => {
  const spent = (level, danger) => totalXp(generateEncounter({ seed: 'x', level, danger, threat: 'enemies', faction: 'goblins', partySize: 4 }).enemies);
  const byLevel = Object.keys(levels).map((l) => spent(l, 'moderate'));
  assert.deepEqual(byLevel, [...byLevel].sort((a, b) => a - b));
  assert.ok(spent('5', 'low') < spent('5', 'deadly'));
});
