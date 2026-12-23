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

// Spells a subclass adds, gained along with slots of their level. A cleric always has
// domain spells prepared. A warlock can choose patron spells when learning new ones.
export const subclassSpells = {
  // cleric
  'Knowledge': [
    'Command', 'Identify', 'Augury', 'Suggestion', 'Nondetection', 'Speak with Dead',
    'Arcane Eye', 'Confusion', 'Legend Lore', 'Scrying',
  ],
  'Life': [
    'Bless', 'Cure Wounds', 'Lesser Restoration', 'Spiritual Weapon', 'Beacon of Hope', 'Revivify',
    'Death Ward', 'Guardian of Faith', 'Mass Cure Wounds', 'Raise Dead',
  ],
  'Light': [
    'Light', 'Burning Hands', 'Faerie Fire', 'Flaming Sphere', 'Scorching Ray', 'Daylight', 'Fireball',
    'Guardian of Faith', 'Wall of Fire', 'Flame Strike', 'Scrying',
  ],
  // Nature also gives a druid cantrip of the player's choice.
  'Nature': [
    'Animal Friendship', 'Speak with Animals', 'Barkskin', 'Spike Growth', 'Plant Growth', 'Wind Wall',
    'Dominate Beast', 'Grasping Vine', 'Insect Plague', 'Tree Stride',
  ],
  'Tempest': [
    'Fog Cloud', 'Thunderwave', 'Gust of Wind', 'Shatter', 'Call Lightning', 'Sleet Storm',
    'Control Water', 'Ice Storm', 'Destructive Wave', 'Insect Plague',
  ],
  'Trickery': [
    'Charm Person', 'Disguise Self', 'Mirror Image', 'Pass without Trace', 'Blink', 'Dispel Magic',
    'Dimension Door', 'Polymorph', 'Dominate Person', 'Modify Memory',
  ],
  'War': [
    'Divine Favour', 'Shield of Faith', 'Magic Weapon', 'Spiritual Weapon', "Crusader's Mantle", 'Spirit Guardians',
    'Freedom of Movement', 'Stoneskin', 'Flame Strike', 'Hold Monster',
  ],
  // warlock
  'The Archfey': [
    'Faerie Fire', 'Sleep', 'Calm Emotions', 'Phantasmal Force', 'Blink', 'Plant Growth',
    'Dominate Beast', 'Greater Invisibility', 'Dominate Person', 'Seeming',
  ],
  'The Fiend': [
    'Burning Hands', 'Command', 'Blindness/Deafness', 'Scorching Ray', 'Fireball', 'Stinking Cloud',
    'Fire Shield', 'Wall of Fire', 'Flame Strike', 'Hallow',
  ],
  'The Great Old One': [
    'Dissonant Whispers', "Tasha's Hideous Laughter", 'Detect Thoughts', 'Phantasmal Force', 'Clairvoyance', 'Sending',
    'Dominate Beast', "Evard's Black Tentacles", 'Dominate Person', 'Telekinesis',
  ],
};

// Cantrips that racial traits give at level 1, by trait. `by` says who gets it and the
// ability it uses. High elves choose theirs, so its name is in the trait's own name.
// Tieflings and drow gain more spells at levels 3 and 5, which are not covered here.
export const HIGH_ELF_CANTRIP = 'High Elf Cantrip: ';
export const racialCantrips = {
  'Infernal Legacy': { spell: 'Thaumaturgy', by: 'Tiefling (Charisma)' },
  'Drow Magic': { spell: 'Dancing Lights', by: 'Drow (Charisma)' },
  'Natural Illusionist': { spell: 'Minor Illusion', by: 'Forest Gnome (Intelligence)' },
};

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
