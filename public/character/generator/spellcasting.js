import { MAX_LEVEL } from './character.js';
import progression, { fullCasterSlots, subclassExtras } from './library/spellcasting.js';

// A warlock's few slots are all of one level, up to 5th.
function pactSlots(level) {
  const count = [1, 2, 11, 17].filter((from) => level >= from).length;
  return { [Math.min(5, Math.ceil(level / 2))]: count };
}

// A chef's slots are the recipes they can make in a long rest.
const recipeSlots = (level, abilityModifier) => ({ 1: Math.max(1, abilityModifier + Math.ceil(level / 2)) });

function slotsFor(caster, level, abilityModifier) {
  if (caster === 'recipes') return recipeSlots(level, abilityModifier);
  if (caster === 'pact') return pactSlots(level);
  const row = fullCasterSlots[(caster === 'half' ? Math.ceil(level / 2) : level) - 1];
  return Object.fromEntries(row.map((count, i) => [i + 1, count]));
}

/**
 * How many spells a single-class character can have, including any extra choices from
 * their subclass, but not spells that come free. Returns null for a class that doesn't cast spells.
 *
 * - `slots`: slots by spell level, such as { 1: 4, 2: 2 }
 * - `slots_return_on`: the rest that restores them, 'long rest' or 'short rest'
 * - `known`: spells known, or null for classes that prepare spells
 * - `prepared`: spells prepared each day, or null for classes that know spells
 * - `spellbook`: spells in a wizard's book from levelling up alone, otherwise null
 * - `once_a_day`: spell levels a warlock can cast one spell of without a slot
 *
 * `known` and `prepared` don't include cantrips.
 */
function spellLimits(className, level, abilityModifier, subclass) {
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL) {
    throw new RangeError(`level must be a whole number from 1 to ${MAX_LEVEL}`);
  }
  if (!Number.isInteger(abilityModifier)) throw new TypeError('abilityModifier must be a whole number');
  if (!Object.hasOwn(progression, className)) return null;

  const rules = progression[className];
  const casting = level >= rules.starts;
  const pact = rules.caster === 'pact';
  const bonus = subclassExtras[subclass];
  const extra = (kind) => (bonus && level >= bonus.from && bonus[kind]) || 0;
  let prepared = null;
  if (rules.prepares) prepared = casting ? Math.max(1, Math.floor(level * rules.prepares) + abilityModifier) : 0;

  return {
    cantrips: rules.cantrips + rules.more_cantrips.filter((from) => level >= from).length + extra('cantrips'),
    slots: casting ? slotsFor(rules.caster, level, abilityModifier) : {},
    slots_return_on: pact ? 'short rest' : 'long rest',
    known: rules.known ? rules.known[level - 1] + extra('known') : null,
    prepared,
    spellbook: rules.spellbook ? 6 + 2 * (level - 1) : null,
    once_a_day: pact ? [6, 7, 8, 9].filter((spellLevel) => level >= spellLevel * 2 - 1) : [],
  };
}

export { spellLimits };
