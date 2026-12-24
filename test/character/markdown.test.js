import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions } from '../../public/character/generator/builder.js';
import { toMarkdown } from '../../public/character/markdown.js';

test('every class makes a tidy Markdown sheet at every level', () => {
  for (const { name } of listOptions().classes) {
    for (let level = 1; level <= 20; level += 1) {
      const c = createCharacter({ class: name, seed: `md-${level}`, level });
      const text = toMarkdown(c);
      assert.ok(text.startsWith(`# ${c.Name}\n`));
      assert.doesNotMatch(text, /undefined|null|NaN|\[object|\*\* None|\n{3}/, `${name} ${level}`);
      // Every heading and list needs a blank line above it, and no section may be empty.
      assert.doesNotMatch(text, /[^\n]\n#/);
      assert.doesNotMatch(text, /\n## [^\n]+\n\n## /, `${name} ${level}: empty section`);
      assert.doesNotMatch(text, /\n[^-\n][^\n]*\n- /, `${name} ${level}: list without a gap above`);
      for (const block of text.split('\n\n').filter((part) => part.startsWith('|'))) {
        const widths = block.split('\n').map((row) => row.split('|').length);
        assert.equal(new Set(widths).size, 1, `${name} ${level}: uneven table`);
      }
    }
  }
});

test('the Markdown sheet marks prepared spells and leaves out unknown ones', () => {
  const c = createCharacter({ class: 'Wizard', seed: '5', level: 5 });
  const text = toMarkdown(c);
  for (const spell of c['Spell List']) {
    assert.equal(text.includes(`#### ${spell.name}`), spell.known, spell.name);
    if (spell.level && spell.prepared && !spell.granted_by) assert.ok(text.includes(`#### ${spell.name} (Prepared)`), spell.name);
  }
});
