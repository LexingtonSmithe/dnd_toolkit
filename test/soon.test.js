// The scene on the page for tools that aren't made yet
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLOCKS, blockAt, LOOP, RESTING } from '../public/soon/scene.js';

const round = ({ x, y }) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100];

test('every block has a place in the heap and in the castle, and no two share one', () => {
  for (const place of ['from', 'to']) assert.equal(new Set(BLOCKS.map((block) => String(round(block[place])))).size, BLOCKS.length);
});

test('the castle is finished before it falls, and the loop ends where it begins', () => {
  for (const [i, block] of BLOCKS.entries()) {
    assert.deepEqual(round(blockAt(block, RESTING, i)), round(block.to));
    const [start, end] = [blockAt(block, 0, i), blockAt(block, LOOP, i)];
    assert.deepEqual(round(end), round(start));
    // Turned halfway or all the way round, a block looks the same but for its chip.
    assert.ok(Math.abs(Math.sin(end.turn - start.turn)) < 1e-9, String(i));
  }
});

test('nothing is lifted from under another block', () => {
  for (const block of BLOCKS) for (const other of BLOCKS) if (other.from.layer > block.from.layer) assert.ok(other.lifted < block.lifted);
});
