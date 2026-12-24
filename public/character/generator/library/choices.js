// Options for features that ask the player to choose something.
const languages = [
  'Common', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc', 'Abyssal', 'Celestial',
  'Draconic', 'Deep Speech', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon',
];

// Each kind of enemy, with the languages a ranger could learn from it.
const HUMANOIDS = 'Humanoids (two kinds)';
const enemies = {
  'Aberrations': ['Deep Speech', 'Undercommon'],
  'Beasts': [],
  'Celestials': ['Celestial'],
  'Constructs': [],
  'Dragons': ['Draconic'],
  'Elementals': ['Primordial'],
  'Fey': ['Elvish', 'Sylvan'],
  'Fiends': ['Abyssal', 'Infernal'],
  'Giants': ['Giant'],
  [HUMANOIDS]: [], // depends on the two kinds
  'Monstrosities': ['Abyssal', 'Draconic', 'Elvish', 'Sylvan'],
  'Oozes': [],
  'Plants': ['Elvish', 'Sylvan'],
  'Undead': languages, // whatever they spoke in life
};
const humanoids = {
  'Bugbears': ['Goblin'],
  'Drow': ['Elvish', 'Undercommon'],
  'Dwarves': ['Dwarvish'],
  'Elves': ['Elvish'],
  'Gnolls': ['Gnoll'],
  'Goblins': ['Goblin'],
  'Hobgoblins': ['Goblin'],
  'Humans': ['Common'],
  'Kobolds': ['Draconic'],
  'Lizardfolk': ['Draconic'],
  'Merfolk': ['Primordial'],
  'Orcs': ['Orc'],
};

const terrains = ['Arctic', 'Coast', 'Desert', 'Forest', 'Grassland', 'Mountain', 'Swamp'];

const dragons = [
  'Black (acid)', 'Blue (lightning)', 'Brass (fire)', 'Bronze (lightning)', 'Copper (acid)',
  'Gold (fire)', 'Green (poison)', 'Red (fire)', 'Silver (cold)', 'White (cold)',
];

const knowledgeSkills = ['Arcana', 'History', 'Nature', 'Religion'];
const natureSkills = ['Animal Handling', 'Nature', 'Survival'];

const druidCantrips = {
  'Druidcraft': 'You work a tiny piece of nature magic, such as opening a bud, making a small natural sound or smell, lighting or putting out a candle, or getting a sign of tomorrow\'s weather.',
  'Guidance': 'A willing creature you touch can add 1d4 to one ability check of its choice in the next minute, while you concentrate.',
  'Mending': 'You spend a minute repairing one break or tear, up to 1 foot long, in an object you touch.',
  'Poison Spray': 'A creature you can see within 10 feet makes a Constitution saving throw, or takes 1d12 poison damage.',
  'Produce Flame': 'A harmless flame burns in your hand for 10 minutes, giving light. You can throw it up to 30 feet as a ranged spell attack for 1d8 fire damage, which ends the spell.',
  'Resistance': 'A willing creature you touch can add 1d4 to one saving throw of its choice in the next minute, while you concentrate.',
  'Shillelagh': 'For 1 minute, a club or quarterstaff you hold is magical, deals 1d8 damage and can use your spellcasting ability for its attack and damage rolls.',
};

export {
  languages, enemies, humanoids, HUMANOIDS, terrains, dragons, knowledgeSkills, natureSkills, druidCantrips,
};
