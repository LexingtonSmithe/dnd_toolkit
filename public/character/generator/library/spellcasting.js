// How each class's spellcasting grows from level 1 to 20 (2014 rules).

// Slots of each spell level, 1st first, for a full caster at each character level.
export const fullCasterSlots = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

// `cantrips` is how many are known to begin with, `more_cantrips` the levels that add one.
// `known` is the number of spells known at each level. Classes with `prepares` instead
// prepare that share of their level, rounded down, plus their ability modifier.
// `rituals` is where a class with Ritual Casting can cast them from: spells it has
// ready ('prepared', which includes spells known) or anything in its 'spellbook'.
// `magical_secrets` are the levels when new spells can come from any class.
export default {
  Artificer: { caster: 'half', starts: 1, cantrips: 2, more_cantrips: [10, 14], prepares: 1 / 2, rituals: 'prepared' },
  Bard: {
    caster: 'full',
    starts: 1,
    cantrips: 2,
    more_cantrips: [4, 10],
    known: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    rituals: 'prepared',
    magical_secrets: [10, 14, 18],
  },
  Cleric: { caster: 'full', starts: 1, cantrips: 3, more_cantrips: [4, 10], prepares: 1, rituals: 'prepared' },
  Druid: { caster: 'full', starts: 1, cantrips: 2, more_cantrips: [4, 10], prepares: 1, rituals: 'prepared' },
  Paladin: { caster: 'half', starts: 2, cantrips: 0, more_cantrips: [], prepares: 1 / 2 },
  Ranger: {
    caster: 'half',
    starts: 2,
    cantrips: 0,
    more_cantrips: [],
    known: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
  },
  Sorcerer: {
    caster: 'full',
    starts: 1,
    cantrips: 4,
    more_cantrips: [4, 10],
    known: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  },
  Warlock: {
    caster: 'pact',
    starts: 1,
    cantrips: 2,
    more_cantrips: [4, 10],
    known: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  },
  Wizard: {
    caster: 'full',
    starts: 1,
    cantrips: 3,
    more_cantrips: [4, 10],
    prepares: 1,
    spellbook: true,
    rituals: 'spellbook',
  },
};
