// How each class's spellcasting grows from level 1 to 20 (2014 rules).

import { partOf } from './expansions/index.js';
import { exoticSpells } from './exotic.js';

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

// Spells a subclass adds, gained along with slots of their level. Classes that prepare
// spells always have these ready. A warlock can choose patron spells when learning new ones.
export const subclassSpells = {
  ...partOf('spells'), // from other books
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
  // artificer
  'Alchemist': [
    'Healing Word', 'Ray of Sickness', 'Flaming Sphere', "Melf's Acid Arrow", 'Gaseous Form', 'Mass Healing Word',
    'Blight', 'Death Ward', 'Cloudkill', 'Raise Dead',
  ],
  // paladin
  'Devotion': [
    'Protection from Evil and Good', 'Sanctuary', 'Lesser Restoration', 'Zone of Truth', 'Beacon of Hope', 'Dispel Magic',
    'Freedom of Movement', 'Guardian of Faith', 'Commune', 'Flame Strike',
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

// More of them for a subclass that has several kinds, by the kind chosen.
export const subclassKinds = partOf('kinds');

// Spells a subclass gives for free, as [level gained, name].
export const subclassGives = partOf('gives');

// Another class whose spells a subclass can learn.
export const subclassLists = partOf('lists');

// What the Land subclass adds instead, by the land chosen.
export const landSpells = {
  'Arctic': ['Hold Person', 'Spike Growth', 'Sleet Storm', 'Slow', 'Freedom of Movement', 'Ice Storm', 'Commune with Nature', 'Cone of Cold'],
  'Coast': ['Mirror Image', 'Misty Step', 'Water Breathing', 'Water Walk', 'Control Water', 'Freedom of Movement', 'Conjure Elemental', 'Scrying'],
  'Desert': ['Blur', 'Silence', 'Create Food and Water', 'Protection from Energy', 'Blight', 'Hallucinatory Terrain', 'Insect Plague', 'Wall of Stone'],
  'Forest': ['Barkskin', 'Spider Climb', 'Call Lightning', 'Plant Growth', 'Divination', 'Freedom of Movement', 'Commune with Nature', 'Tree Stride'],
  'Grassland': ['Invisibility', 'Pass without Trace', 'Daylight', 'Haste', 'Divination', 'Freedom of Movement', 'Dream', 'Insect Plague'],
  'Mountain': ['Spider Climb', 'Spike Growth', 'Lightning Bolt', 'Meld into Stone', 'Stone Shape', 'Stoneskin', 'Passwall', 'Wall of Stone'],
  'Swamp': ['Darkness', "Melf's Acid Arrow", 'Water Walk', 'Stinking Cloud', 'Freedom of Movement', 'Locate Creature', 'Insect Plague', 'Scrying'],
};

// Subclasses that raise how many spells or cantrips are known, and from which level. Lore's
// two spells can come from any class.
export const subclassExtras = {
  'Land': { from: 2, cantrips: 1 },
  'Lore': { from: 6, known: 2 },
};

// Spells that racial traits give, by trait. `by` says who gets it and the ability it uses,
// and `from` the level it comes at. High elves choose theirs, so its name is in the trait's
// own name.
export const HIGH_ELF_CANTRIP = 'High Elf Cantrip: ';
export const racialSpells = {
  'Infernal Legacy': [
    { spell: 'Thaumaturgy', by: 'Tiefling (Charisma)', from: 1 },
    { spell: 'Hellish Rebuke', by: 'Tiefling (Charisma)', from: 3 },
    { spell: 'Darkness', by: 'Tiefling (Charisma)', from: 5 },
  ],
  'Drow Magic': [
    { spell: 'Dancing Lights', by: 'Drow (Charisma)', from: 1 },
    { spell: 'Faerie Fire', by: 'Drow (Charisma)', from: 3 },
    { spell: 'Darkness', by: 'Drow (Charisma)', from: 5 },
  ],
  'Natural Illusionist': [{ spell: 'Minor Illusion', by: 'Forest Gnome (Intelligence)', from: 1 }],
  ...exoticSpells,
};

// `cantrips` is how many are known to begin with, `more_cantrips` the levels that add one.
// `known` is the number of spells known at each level. Classes with `prepares` instead
// prepare that share of their level, rounded down, plus their ability modifier.
// `rituals` is where a class with Ritual Casting can cast them from: spells it has
// ready ('prepared', which includes spells known) or anything in its 'spellbook'.
// `magical_secrets` are the levels when new spells can come from any class.
// `gives` lists spells that come free with the class, as { spell, by, from }.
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
  // Recipes are 1st-level spells, one more at every level.
  Chef: {
    caster: 'recipes',
    starts: 1,
    cantrips: 0,
    more_cantrips: [],
    known: Array.from({ length: 20 }, (_, i) => i + 3),
    gives: [{ spell: 'Goodberry', by: 'Chef (Healing Dish)', from: 3 }],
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
