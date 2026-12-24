import { cantripShorthand } from './spelltext.js';
import shorthand from './library/spellshorthand.js';
import spells from './library/spells.js';
import { recipeShorthand } from './library/recipes.js';

const MOST_SHOWN = 5;
const MOST_CANTRIPS = 2; // above level 1, while there are other spells to show

// Damage and healing matter most in a fight, then other spells that use a slot, then minor cantrips.
function rank({ level, name }) {
  if (Object.hasOwn(recipeShorthand, name)) return /^\d/.test(recipeShorthand[name](1)[0]) ? 0 : 1;
  if (!Object.hasOwn(shorthand, name) || /^(\d|Weapon attack)/.test(shorthand[name][0])) return 0;
  return level ? 1 : 2;
}

// Damaging cantrips first, as they never run out, then the highest level.
const compare = (a, b) => rank(a) - rank(b) || (a.level && b.level ? b.level - a.level : a.level - b.level);

const SAVES = {
  Strength: 'STR', Dexterity: 'DEX', Constitution: 'CON', Intelligence: 'INT', Wisdom: 'WIS', Charisma: 'CHA',
};

// Spells above 1st level have no shorthand of their own, so the damage, save and area are read
// from the description. Returns null for a spell without any damage, which stays off the summary.
function readShorthand({ description, range }) {
  const [, dice, plus, type] = description.match(/(\d+d\d+)( \+ \d+)? (\w+) damage/) ?? [];
  if (!dice) return null;
  const [, ability] = description.match(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) save/) ?? [];
  let ending = '';
  if (ability) ending = `, ${SAVES[ability]} save`;
  else if (/spell attack/.test(description)) ending = ' on a hit';
  const [, size, shape] = `${range} ${description}`.match(/(\d+)-foot[- ](radius|cone|cube|line)/) ?? [];
  return [`${dice}${(plus ?? '').replaceAll(' ', '')} ${type}${ending}`, size ? `${size}ft ${shape}` : 'See Spells'];
}

function shorthandFor(spell, characterLevel) {
  if (Object.hasOwn(recipeShorthand, spell.name)) return recipeShorthand[spell.name](characterLevel);
  return Object.hasOwn(shorthand, spell.name) ? shorthand[spell.name] : readShorthand(spell);
}

/**
 * Up to five spells in shorthand, in the order given. `modifier` is the spellcasting
 * modifier, or null when it isn't known yet, which leaves just the dice. `level` is the
 * character's.
 */
function summariseSpells(list, modifier, characterLevel = 1) {
  const known = list.filter((spell) => shorthandFor(spell, characterLevel));
  const sorted = [...known].sort(compare);
  const spare = characterLevel > 1 ? sorted.filter((spell) => spell.level === 0).slice(MOST_CANTRIPS) : [];
  const shown = new Set([...sorted.filter((spell) => !spare.includes(spell)), ...spare].slice(0, MOST_SHOWN));
  let sum = '';
  if (modifier) sum = modifier > 0 ? `+${modifier}` : `${modifier}`;
  return known.filter((spell) => shown.has(spell)).map((spell) => {
    const { level, name, range } = spell;
    const [words, targets, reach] = shorthandFor(spell, characterLevel);
    // The character's own copy of a cantrip no longer says how its dice grow, so look it up.
    const effect = level ? words : cantripShorthand(spells.find((entry) => entry.name === name), words, characterLevel);
    return {
      level,
      name,
      // The size of an area is in its targets.
      range: reach ?? range.replace(/ \(.*\)$/, '').replace(/ feet$/, 'ft'),
      effect: effect.replace('{mod}', sum),
      targets,
    };
  });
}

export { summariseSpells };
