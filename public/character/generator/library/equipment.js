// Weapons, armour and what each class starts with.

const weapon = (category, kind, dice, type, details = {}) => ({ category, kind, dice, type, ...details });

// `thrown` and `range` are in feet: normal range, then long range.
export const weapons = {
  // Simple melee
  'Club': weapon('Simple', 'melee', '1d4', 'Bludgeoning', { light: true }),
  'Dagger': weapon('Simple', 'melee', '1d4', 'Piercing', { finesse: true, light: true, thrown: '20/60' }),
  'Greatclub': weapon('Simple', 'melee', '1d8', 'Bludgeoning', { twoHanded: true }),
  'Handaxe': weapon('Simple', 'melee', '1d6', 'Slashing', { light: true, thrown: '20/60' }),
  'Javelin': weapon('Simple', 'melee', '1d6', 'Piercing', { thrown: '30/120' }),
  'Light Hammer': weapon('Simple', 'melee', '1d4', 'Bludgeoning', { light: true, thrown: '20/60' }),
  'Mace': weapon('Simple', 'melee', '1d6', 'Bludgeoning'),
  'Quarterstaff': weapon('Simple', 'melee', '1d6', 'Bludgeoning', { versatile: '1d8' }),
  'Sickle': weapon('Simple', 'melee', '1d4', 'Slashing', { light: true }),
  'Spear': weapon('Simple', 'melee', '1d6', 'Piercing', { thrown: '20/60', versatile: '1d8' }),
  // Simple ranged
  'Light Crossbow': weapon('Simple', 'ranged', '1d8', 'Piercing', { range: '80/320', loading: true, twoHanded: true }),
  'Dart': weapon('Simple', 'ranged', '1d4', 'Piercing', { finesse: true, thrown: '20/60' }),
  'Shortbow': weapon('Simple', 'ranged', '1d6', 'Piercing', { range: '80/320', twoHanded: true }),
  'Sling': weapon('Simple', 'ranged', '1d4', 'Bludgeoning', { range: '30/120' }),
  // Martial melee
  'Battleaxe': weapon('Martial', 'melee', '1d8', 'Slashing', { versatile: '1d10' }),
  'Flail': weapon('Martial', 'melee', '1d8', 'Bludgeoning'),
  'Glaive': weapon('Martial', 'melee', '1d10', 'Slashing', { heavy: true, reach: true, twoHanded: true }),
  'Greataxe': weapon('Martial', 'melee', '1d12', 'Slashing', { heavy: true, twoHanded: true }),
  'Greatsword': weapon('Martial', 'melee', '2d6', 'Slashing', { heavy: true, twoHanded: true }),
  'Halberd': weapon('Martial', 'melee', '1d10', 'Slashing', { heavy: true, reach: true, twoHanded: true }),
  'Longsword': weapon('Martial', 'melee', '1d8', 'Slashing', { versatile: '1d10' }),
  'Maul': weapon('Martial', 'melee', '2d6', 'Bludgeoning', { heavy: true, twoHanded: true }),
  'Morningstar': weapon('Martial', 'melee', '1d8', 'Piercing'),
  'Pike': weapon('Martial', 'melee', '1d10', 'Piercing', { heavy: true, reach: true, twoHanded: true }),
  'Rapier': weapon('Martial', 'melee', '1d8', 'Piercing', { finesse: true }),
  'Scimitar': weapon('Martial', 'melee', '1d6', 'Slashing', { finesse: true, light: true }),
  'Shortsword': weapon('Martial', 'melee', '1d6', 'Piercing', { finesse: true, light: true }),
  'Trident': weapon('Martial', 'melee', '1d6', 'Piercing', { thrown: '20/60', versatile: '1d8' }),
  'War Pick': weapon('Martial', 'melee', '1d8', 'Piercing'),
  'Warhammer': weapon('Martial', 'melee', '1d8', 'Bludgeoning', { versatile: '1d10' }),
  'Whip': weapon('Martial', 'melee', '1d4', 'Slashing', { finesse: true, reach: true }),
  // Martial ranged
  'Longbow': weapon('Martial', 'ranged', '1d8', 'Piercing', { heavy: true, range: '150/600', twoHanded: true }),
  // From a chef's utensils
  'Pan': weapon('Cooking', 'melee', '1d8', 'Bludgeoning', { twoHanded: true }),
  'Chef\'s Knife': weapon('Cooking', 'melee', '1d4', 'Slashing', { finesse: true, light: true, thrown: '30/90' }),
  'Ladle': weapon('Cooking', 'ranged', '1d4', 'Bludgeoning', { range: '30/120' }),
};

export const damageCodes = { Bludgeoning: 'BLUD', Piercing: 'PIER', Slashing: 'SLSH' };

// `maxDexterity` caps how much of the Dexterity modifier counts.
export const armours = {
  'Leather Armour': { proficiency: 'Light Armour', base: 11, maxDexterity: Infinity },
  'Studded Leather Armour': { proficiency: 'Light Armour', base: 12, maxDexterity: Infinity },
  'Scale Mail': { proficiency: 'Medium Armour', base: 14, maxDexterity: 2, noisy: true },
  'Chain Mail': { proficiency: 'Heavy Armour', base: 16, maxDexterity: 0, noisy: true, strength: 13 },
};

export const SHIELD_BONUS = 2;

// An item is a name, or [name, how many], or { any: category } for a random
// melee weapon of that category the character is proficient with.
const anySimple = { any: 'Simple' };
const anyMartial = { any: 'Martial' };
const crossbow = ['Light Crossbow', '20 bolts'];
const focus = [['Component pouch'], ['Arcane focus']];
const swordAndBoard = [{ any: 'Martial', oneHanded: true }, 'Shield'];
const packs = (...names) => names.map((name) => [`${name} pack`]);

// Everyone gets `always`, plus one option from each entry in `choices`.
export const kits = {
  Artificer: {
    always: [anySimple, anySimple, ...crossbow, 'Thieves tools', "Dungeoneer's pack"],
    choices: [[['Studded Leather Armour'], ['Scale Mail']]],
  },
  Barbarian: {
    always: ["Explorer's pack", ['Javelin', 4]],
    choices: [[['Greataxe'], [anyMartial]], [[['Handaxe', 2]], [anySimple]]],
  },
  Bard: {
    always: ['Leather Armour', 'Dagger'],
    choices: [
      [['Rapier'], ['Longsword'], [anySimple]],
      packs("Diplomat's", "Entertainer's"),
      [['Lute'], ['Flute'], ['Drum'], ['Lyre']],
    ],
  },
  Chef: {
    always: ['Pan', ["Chef's Knife", 10], 'Ladle', "Cook's utensils", 'Cookbook', "Chef's pouch"],
    choices: [[['Iron pot'], [['Rations', 5]]], packs("Scholar's", "Explorer's")],
  },
  Cleric: {
    always: ['Shield', 'A holy symbol'],
    choices: [
      [['Mace'], ['Warhammer']],
      [['Scale Mail'], ['Leather Armour'], ['Chain Mail']],
      [[anySimple]], // the crossbow in the rules needs both hands, so it doesn't go with a shield
      packs("Priest's", "Explorer's"),
    ],
  },
  Druid: {
    always: ['Leather Armour', "Explorer's pack", 'Druidic focus'],
    choices: [[['Shield'], [anySimple]], [['Scimitar'], [anySimple]]],
  },
  Fighter: {
    always: [],
    choices: [
      [['Chain Mail'], ['Leather Armour', 'Longbow', '20 arrows']],
      [swordAndBoard, [anyMartial, anyMartial]],
      [crossbow, [['Handaxe', 2]]],
      packs("Dungeoneer's", "Explorer's"),
    ],
  },
  Monk: {
    always: [['Dart', 10]],
    choices: [[['Shortsword'], [{ any: 'Simple', oneHanded: true }]], packs("Dungeoneer's", "Explorer's")],
  },
  Paladin: {
    always: ['Chain Mail', 'A holy symbol'],
    choices: [
      [swordAndBoard, [anyMartial, anyMartial]],
      [[['Javelin', 5]], [anySimple]],
      packs("Priest's", "Explorer's"),
    ],
  },
  Ranger: {
    always: ['Longbow', '20 arrows'],
    choices: [
      [['Scale Mail'], ['Leather Armour']],
      [[['Shortsword', 2]], [anySimple, anySimple]],
      packs("Dungeoneer's", "Explorer's"),
    ],
  },
  Rogue: {
    always: ['Leather Armour', ['Dagger', 2], 'Thieves tools'],
    choices: [
      [['Rapier'], ['Shortsword']],
      [['Shortbow', '20 arrows'], ['Shortsword']],
      packs("Burglar's", "Dungeoneer's", "Explorer's"),
    ],
  },
  Sorcerer: {
    always: [['Dagger', 2]],
    choices: [[crossbow, [anySimple]], focus, packs("Dungeoneer's", "Explorer's")],
  },
  Warlock: {
    always: ['Leather Armour', anySimple, ['Dagger', 2]],
    choices: [[crossbow, [anySimple]], focus, packs("Scholar's", "Dungeoneer's")],
  },
  Wizard: {
    always: ['Spellbook'],
    choices: [[['Quarterstaff'], ['Dagger']], focus, packs("Scholar's", "Explorer's")],
  },
};
