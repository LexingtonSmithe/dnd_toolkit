import shorthand from './library/spellshorthand.js';

const MOST_SHOWN = 5;

// Damage and healing matter most in a fight, then other spells that use a slot, then minor cantrips.
function rank({ level, name }) {
  if (/^(\d|Weapon attack)/.test(shorthand[name][0])) return 0;
  return level ? 1 : 2;
}

/**
 * Up to five spells in shorthand, in the order given. `modifier` is the spellcasting
 * modifier, or null when it isn't known yet, which leaves just the dice.
 */
function summariseSpells(list, modifier) {
  const known = list.filter((spell) => Object.hasOwn(shorthand, spell.name));
  const shown = new Set([...known].sort((a, b) => rank(a) - rank(b)).slice(0, MOST_SHOWN));
  let sum = '';
  if (modifier) sum = modifier > 0 ? `+${modifier}` : `${modifier}`;
  return known.filter((spell) => shown.has(spell)).map(({ level, name, range }) => {
    const [effect, targets, reach] = shorthand[name];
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
