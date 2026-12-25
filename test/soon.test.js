// The scene on the page for tools that aren't made yet
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLOCKS, blockAt, LOOP, piecesAt, RESTING } from '../public/soon/scene.js';

test('the loop begins and ends with nothing built and nothing left lying about', () => {
  for (const [i, block] of BLOCKS.entries()) {
    for (const time of [0, LOOP]) {
      assert.equal(blockAt(block, time, i), null);
      assert.deepEqual(piecesAt(block, time, i), []);
    }
  }
});

test('the castle is finished, with every block in its own place, before it is smashed', () => {
  const places = BLOCKS.map((block, i) => {
    const { x, y, size, isFlying } = blockAt(block, RESTING, i);
    assert.deepEqual([x, y, size, isFlying], [block.to.x, block.to.y, 1, false]);
    return `${x} ${y}`;
  });
  assert.equal(new Set(places).size, BLOCKS.length);
});

test('a block is in pieces as soon as it is smashed', () => {
  for (const [i, block] of BLOCKS.entries()) {
    assert.equal(blockAt(block, block.smashed, i), null);
    assert.ok(piecesAt(block, block.smashed, i).length > 1);
  }
});
