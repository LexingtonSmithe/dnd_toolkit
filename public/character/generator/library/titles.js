// How a character's race and subclass are written out. The names in the other files stay as
// they are, since links and saved characters use them.

// What each class calls its subclasses. `join` goes between the word and the name, as in
// "Circle of the Land", and `joins` has the ones that differ. A class with no word of its
// own is left out.
const words = {
  Artificer: { word: 'Specialist' },
  Barbarian: { word: 'Path', join: 'of the', joins: { 'Path Of Wild Magic': 'of' } },
  Bard: { word: 'College', join: 'of' },
  Cleric: { word: 'Domain' },
  Druid: { word: 'Circle', join: 'of', joins: { Land: 'of the', Shepherd: 'of the' } },
  Fighter: { word: 'Archetype' },
  Monk: { word: 'Way', join: 'of the', joins: { Mercy: 'of' } },
  Paladin: { word: 'Oath', join: 'of', joins: { Crown: 'of the', Watchers: 'of the' } },
  Ranger: { word: 'Archetype' },
  Rogue: { word: 'Archetype' },
  Sorcerer: { word: 'Origin' },
  Warlock: { word: 'Patron' },
  Wizard: { word: 'Tradition' },
};

const subclassWord = (className) => words[className]?.word ?? 'Subclass';

// The name without the class's word, for showing beside it.
const subclassName = (name) => name.replace(/^Path Of /, '');

// The word to go before a subclass's name, such as "Circle of the" or "Domain".
function subclassLabel(className, subclass) {
  const { join, joins = {} } = words[className] ?? {};
  const isChosen = subclass && subclass !== 'None';
  return [subclassWord(className), isChosen && (joins[subclass] ?? join)].filter(Boolean).join(' ');
}

// The whole thing, for use in a sentence, such as "Circle of the Land" or "Life domain".
function subclassTitle(className, subclass) {
  if (words[className]?.join) return `${subclassLabel(className, subclass)} ${subclassName(subclass)}`;
  return `${subclass} ${subclassWord(className).toLowerCase()}`;
}

// A race and subrace as one name, such as "Wood Elf". Most subraces already say it all.
function raceTitle({ Race: race, 'Sub-Race': subrace }) {
  if (!subrace || subrace === 'None') return race;
  if (race === 'Dragonborn') return `${subrace} ${race}`;
  return subrace === 'Dark Elf (Drow)' ? 'Drow' : subrace;
}

export { subclassWord, subclassName, subclassLabel, subclassTitle, raceTitle };
