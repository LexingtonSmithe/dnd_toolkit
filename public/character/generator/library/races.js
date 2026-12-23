// Rules text is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html) where it covers
// the entry. Everything else, including the introductions, is original.
import { exoticRaces } from './exotic.js';

// `type` is 'standard' for the Player's Handbook races, or 'exotic' for those in exotic.js.
const standardRaces = [
  // dwarf
  {
    "name": "Dwarf",
    "type": "standard",
    "description": "Short, broad and hard to knock over. Dwarves live long, work stone and metal, and remember every favour and every insult. Most grow up in close clans, often underground, where good work is praised and shoddy work is never forgotten.",
    "min_age": 50,
    "max_age": 350,
    "min_height": 3,
    "max_height": 4,
    "min_weight": 60,
    "max_weight": 80,
    "ability_bonuses": [
      0, 0, 2, 0, 0, 0,
    ],
    "size": "Medium",
    "speed": 25,
    "starting_proficiencies": [
      "Battleaxes",
      "Handaxes",
      "Light hammers",
      "Warhammers"
    ],
    "skill_bonuses": [],
    "languages": [
      "Dwarvish",
      "Common"
    ],
    "additional_languages": {},
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey."
      },
      {
        "name": "Dwarven Resilience",
        "description": "You have advantage on saving throws against poison, and you have resistance against poison damage."
      },
      {
        "name": "Stonecunning",
        "description": "Whenever you make an Intelligence (History) check related to the origin of stonework, you are considered proficient in the History skill and add double your proficiency bonus to the check, instead of your normal proficiency bonus."
      }
    ],
    "subraces": [
      "Hill Dwarf",
      "Mountain Dwarf",
      "Duergar"
    ]},
  // elf
  {
    "name": "Elf",
    "type": "standard",
    "description": "Elves live for centuries, and it shows. They are graceful, patient and rarely in a hurry, with sharp senses and a love of beautiful things. A quarrel from two hundred years ago can feel like last week to them.",
    "min_age": 100,
    "max_age": 750,
    "min_height": 4,
    "max_height": 6,
    "min_weight": 50,
    "max_weight": 75,
    "ability_bonuses": [
      0, 2, 0, 0, 0, 0,
    ],
    "size": "Medium",
    "speed": 30,
    "starting_proficiencies": [],
    "skill_bonuses": [
      "Perception"
    ],
    "languages": [
      "Elvish",
      "Common"
    ],
    "additional_languages": {},
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey."
      },
      {
        "name": "Fey Ancestry",
        "description": "You have advantage on saving throws against being charmed, and magic can't put you to sleep."
      },
      {
        "name": "Trance",
        "description": "Elves don't need to sleep. Instead, they meditate deeply, remaining semiconscious, for 4 hours a day.\nWhile meditating, you can dream after a fashion. After resting in this way, you gain the same benefit that a human does from 8 hours of sleep."
      }
    ],
    "subraces": [
      "High Elf",
      "Wood Elf",
      "Dark Elf (Drow)",
      "Sea Elf",
      "Eladrin",
      "Shadar-Kai"
    ]},
  // halfling
  {
    "name": "Halfling",
    "type": "standard",
    "description": "Halflings are half the height of a human and twice as fond of supper. They are cheerful, practical and harder to frighten than they look. Luck seems to follow them about, though they would rather put it down to good sense.",
    "min_age": 20,
    "max_age": 250,
    "min_height": 2,
    "max_height": 3,
    "min_weight": 20,
    "max_weight": 40,
    "ability_bonuses": [
      0, 2, 0, 0, 0, 0,
    ],
    "size": "Small",
    "speed": 25,
    "starting_proficiencies": [],
    "skill_bonuses": [],
    "languages": [
      "Halfling",
      "Common"
    ],
    "additional_languages": {},
    "traits": [
      {
        "name": "Brave",
        "description": "You have advantage on saving throws against being frightened."
      },
      {
        "name": "Halfling Nimbleness",
        "description": "You can move through the space of any creature that is of a size larger than yours."
      },
      {
        "name": "Lucky",
        "description": "When you roll a 1 on the d20 for an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll."
      }
    ],
    "subraces": [
      "Lightfoot Halfling",
      "Stout Halfling"
    ]
  },
  // human
  {
    "name": "Human",
    "type": "standard",
    "description": "Humans turn up everywhere and try everything. Their lives are short beside those of elves and dwarves, so they tend to be in a rush: building, exploring, arguing and starting again. No two are alike, which is their great strength.",
    "min_age": 18,
    "max_age": 90,
    "min_height": 4,
    "max_height": 5,
    "min_weight": 60,
    "max_weight": 90,
    "ability_bonuses": [
      1, 1, 1, 1, 1, 1,
    ],
    "size": "Medium",
    "speed": 30,
    "starting_proficiencies": [],
    "skill_bonuses": [],
    "languages": [
      "Common"
    ],
    "additional_languages": {
      "number": 1,
      "languages": [
        "Dwarvish",
        "Elvish",
        "Giant",
        "Gnomish",
        "Goblin",
        "Halfling",
        "Orc",
        "Abyssal",
        "Celestial",
        "Draconic",
        "Deep Speech",
        "Infernal",
        "Primordial",
        "Sylvan",
        "Undercommon"
      ]
    },
    "traits": [],
    "subraces": []},
  // dragonborn
  {
    "name": "Dragonborn",
    "type": "standard",
    "description": "Dragonborn walk upright like people but have the scales, claws and breath of a dragon. They have no wings or tail. They are tall and powerful, they take pride in their clan and their word, and they do not enjoy being called lizards.",
    "min_age": 12,
    "max_age": 70,
    "min_height": 5,
    "max_height": 6,
    "min_weight": 110,
    "max_weight": 140,
    "ability_bonuses": [
      2, 0, 0, 0, 0, 1,
    ],
    "size": "Medium",
    "speed": 30,
    "starting_proficiencies": [],
    "skill_bonuses": [],
    "languages": [
      "Draconic",
      "Common"
    ],
    "additional_languages": {},
    "traits": [
      {
        "name": "Draconic Ancestry",
        "description": "You are descended from the type of dragon shown in your race. It decides the damage type of your breath weapon and what you have resistance to."
      }
    ],
    "subraces": [
      "Black",
      "Blue",
      "Bronze",
      "Brass",
      "Copper",
      "Gold",
      "Green",
      "Red",
      "Silver",
      "White"
    ]
  },
  // gnome
  {
    "name": "Gnome",
    "type": "standard",
    "description": "Gnomes are small, bright-eyed and interested in absolutely everything. They fill their long lives with inventions, jokes, puzzles and hobbies, and they will happily tell you about all of them. What looks like chaos to others is usually a gnome's work in progress.",
    "min_age": 35,
    "max_age": 400,
    "min_height": 2,
    "max_height": 3,
    "min_weight": 20,
    "max_weight": 40,
    "ability_bonuses": [
      0, 0, 0, 2, 0, 0,
    ],
    "size": "Small",
    "speed": 25,
    "starting_proficiencies": [],
    "skill_bonuses": [],
    "languages": [
      "Gnomish",
      "Common"
    ],
    "additional_languages": {},
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey."
      },
      {
        "name": "Gnome Cunning",
        "description": "You have advantage on all Intelligence, Wisdom, and Charisma saving throws against magic."
      }
    ],
    "subraces": [
      "Forest Gnome",
      "Rock Gnome",
      "Deep Gnome"
    ]
  },
  // half-elf
  {
    "name": "Half-Elf",
    "type": "standard",
    "description": "Half-elves have one foot in each of two worlds and do not quite fit either. They have some of an elf's grace and some of a human's drive. Many become travellers or go-betweens, because they learned early how to get along with anyone.",
    "min_age": 20,
    "max_age": 160,
    "min_height": 4,
    "max_height": 6,
    "min_weight": 60,
    "max_weight": 80,
    "ability_bonuses": [
      0, 0, 0, 0, 0, 2,
    ],
    "size": "Medium",
    "speed": 30,
    "starting_proficiencies": [],
    "skill_choices": 2,
    "ability_choices": 2,
    "skill_bonuses": [],
    "languages": [
      "Elvish",
      "Common"
    ],
    "additional_languages": {
      "number": 1,
      "languages": [
        "Dwarvish",
        "Elvish",
        "Giant",
        "Gnomish",
        "Goblin",
        "Halfling",
        "Orc",
        "Abyssal",
        "Celestial",
        "Draconic",
        "Deep Speech",
        "Infernal",
        "Primordial",
        "Sylvan",
        "Undercommon"
      ]
    },
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey."
      },
      {
        "name": "Fey Ancestry",
        "description": "You have advantage on saving throws against being charmed, and magic can't put you to sleep."
      }
    ],
    "subraces": []
  },
  // half-orc
  {
    "name": "Half-Orc",
    "type": "standard",
    "description": "Half-orcs are big, strong and very hard to put down. People often judge them on sight, so some learn to be frightening and others learn to be patient. They feel things deeply, laugh loudly and stand by those who stand by them.",
    "min_age": 14,
    "max_age": 75,
    "min_height": 4,
    "max_height": 6,
    "min_weight": 90,
    "max_weight": 120,
    "ability_bonuses": [
      2, 0, 1, 0, 0, 0,
    ],
    "size": "Medium",
    "speed": 30,
    "starting_proficiencies": [],
    "skill_bonuses": [
      "Intimidation"
    ],
    "languages": [
      "Orc",
      "Common"
    ],
    "additional_languages": {},
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey."
      },
      {
        "name": "Savage Attacks",
        "description": "When you score a critical hit with a melee weapon attack, you can roll one of the weapon's damage dice one additional time and add it to the extra damage of the critical hit."
      },
      {
        "name": "Relentless Endurance",
        "description": "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead.\nYou can't use this feature again until you finish a long rest."
      }
    ],
    "subraces": []
  },
  // tiefling
  {
    "name": "Tiefling",
    "type": "standard",
    "description": "Somewhere in a tiefling's family tree is a bargain with a devil. It shows in their horns, their tail and their strangely coloured eyes. Strangers can be wary of them, so tieflings tend to rely on themselves and trust slowly, but completely.",
    "min_age": 18,
    "max_age": 80,
    "min_height": 4,
    "max_height": 6,
    "min_weight": 70,
    "max_weight": 90,
    "ability_bonuses": [
      0, 0, 0, 1, 0, 2,
    ],
    "size": "Medium",
    "speed": 30,
    "starting_proficiencies": [],
    "skill_bonuses": [],
    "languages": [
      "Infernal",
      "Common"
    ],
    "additional_languages": {},
    "traits": [
      {
        "name": "Darkvision",
        "description": "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey."
      },
      {
        "name": "Hellish Resistance",
        "description": "You have resistance to fire damage."
      },
      {
        "name": "Infernal Legacy",
        "description": "You know the thaumaturgy cantrip.\nCharisma is your spellcasting ability for it."
      }
    ],
    "subraces": []
  },
]

export default [...standardRaces, ...exoticRaces];
