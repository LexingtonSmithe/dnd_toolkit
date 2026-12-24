import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, listOptions } from '../../public/character/generator/builder.js';
import { describeLevel } from '../../public/character/generator/levelup.js';
import { toMarkdown } from '../../public/character/markdown.js';
import { subclassLabel, subclassTitle, raceTitle } from '../../public/character/generator/library/titles.js';

test('a race and subrace make one name', () => {
  const title = (race, subrace = 'None') => raceTitle({ 'Race': race, 'Sub-Race': subrace });
  assert.equal(title('Human'), 'Human');
  assert.equal(title('Elf', 'Wood Elf'), 'Wood Elf');
  assert.equal(title('Elf', 'Dark Elf (Drow)'), 'Drow');
  assert.equal(title('Dragonborn', 'Red'), 'Red Dragonborn');
  const all = listOptions().races.flatMap(({ name, subraces }) => (subraces.length ? subraces : [undefined]).map((subrace) => title(name, subrace)));
  assert.equal(new Set(all).size, all.length);
});

test('subclasses use the word their class does', () => {
  const titles = {
    'Life domain': ['Cleric', 'Life'], 'Circle of the Land': ['Druid', 'Land'], 'Circle of Dreams': ['Druid', 'Dreams'],
    'Path of the Berserker': ['Barbarian', 'Berserker'], 'Path of Wild Magic': ['Barbarian', 'Path Of Wild Magic'],
    'Way of Mercy': ['Monk', 'Mercy'], 'Oath of the Crown': ['Paladin', 'Crown'], 'College of Lore': ['Bard', 'Lore'],
    'The Fiend patron': ['Warlock', 'The Fiend'], 'Evocation school': ['Wizard', 'Evocation'], 'Head Chef subclass': ['Chef', 'Head Chef'],
  };
  for (const [title, parts] of Object.entries(titles)) assert.equal(subclassTitle(...parts), title);
  assert.equal(subclassLabel('Druid', 'None'), 'Circle');
  assert.equal(subclassLabel('Druid', 'Land'), 'Circle of the');
});

test('level up messages and Markdown use both', () => {
  const at = (level) => createCharacter({ seed: 't', race: 'Elf', subrace: 'Dark Elf (Drow)', class: 'Druid', level, ...(level > 1 && { subclass: 'Land' }) });
  assert.match(describeLevel(at(1), at(2)), /Circle of the Land/);
  const text = toMarkdown(at(2));
  assert.match(text, /Drow/);
  assert.match(text, /Circle of the/);
  assert.doesNotMatch(text, /Subrace|Subclass|Dark Elf \(Drow\)/);
});
