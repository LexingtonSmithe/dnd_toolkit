// Helpers for features that grow with level, and features that several classes share.

// The entry for the highest level reached, from pairs of [level, value].
const by = (level, steps) => steps.filter(([from]) => level >= from).at(-1)[1];

const proficiency = (level) => 1 + Math.ceil(level / 4);

const extraAttackAt = (level) => ({ level, name: 'Extra Attack', description: 'You can attack twice, instead of once, whenever you take the Attack action on your turn.' });
const extraAttack = extraAttackAt(5);

const strike = (type) => ({
  level: 8,
  name: 'Divine Strike',
  description: ({ level }) => `Once on each of your turns when you hit a creature with a weapon attack, you can deal an extra ${level >= 14 ? 2 : 1}d8 ${type} damage.`,
});
const potentSpellcasting = { level: 8, name: 'Potent Spellcasting', description: 'You add your Wisdom modifier to the damage you deal with any cleric cantrip.' };

// A feature gained after level 1. `more` can hold anything else advancement.js allows.
const feature = (level, name, description, more) => ({ level, name, description, ...more });

export { by, proficiency, extraAttack, extraAttackAt, strike, potentSpellcasting, feature };
