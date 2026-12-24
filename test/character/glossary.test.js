import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY } from '../../public/character/glossary.js';

test('glossary terms are in order, never repeated and explained in full sentences', () => {
  const seen = new Set();
  for (const [group, terms] of Object.entries(GLOSSARY)) {
    const names = Object.keys(terms);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'en-GB')), group);
    for (const [term, meaning] of Object.entries(terms)) {
      assert.ok(!seen.has(term), `${term} appears twice`);
      seen.add(term);
      assert.match(meaning, /^[A-Z0-9].*\.$/, term);
    }
  }
});
