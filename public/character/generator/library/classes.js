// Rules text is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html) where it covers
// the entry. Everything else, including the introductions, is original.
//
// Traits are the ones gained at level 1. Later ones are in advancement.js. A class picks from
// its `subclasses` at `subclass_level`, and one that casts spells starts at the level in spellcasting.js.
import { addedNames } from './expansions/index.js';

const classes = [
  // artificer
  {
    "name": "Artificer",
    "added_later": true, // keeps old saved characters in their class, see chooseClass
    "description": "Artificers treat magic as a craft. Their spells come out of tools, tinctures and half-finished inventions, and they are happiest taking something apart to see why it works. If the right device doesn't exist yet, they will have a prototype by morning.",
    "primary_ability": "Intelligence",
    "stat_weighting": ['Intelligence', 'Constitution', 'Dexterity', 'Wisdom', 'Charisma', 'Strength'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Light Armour",
      "Medium Armour",
      "Shields",
      "Simple Weapons"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Arcana",
        "History",
        "Investigation",
        "Medicine",
        "Nature",
        "Perception",
        "Sleight Of Hand"
      ]
    },
    "tool_proficiencies": [
      "Thieves tools",
      "Tinkers tools",
      "One type of artisans tools"
    ],
    "traits": [
      {
        "name": "Magical Tinkering",
        "description": "With thieves' tools or artisan's tools in hand, you can use an action to put a small magical effect into a Tiny nonmagical object you touch.\nChoose one:\n* It sheds dim light\n* Plays a short recorded message when tapped\n* Gives off a constant smell or simple sound\n* Shows a picture or a few words on its surface\nThe effect lasts until you touch the object and end it as an action.\nYou can have as many of these objects at once as your Intelligence modifier (minimum of 1).\nMaking one more ends the oldest."
      },
      {
        "name": "Tools Required",
        "description": "You cast your artificer spells through your tools, so you must be holding thieves' tools or a type of artisan's tools you are proficient with.\nAfter each long rest you can prepare a new set of 1st-level artificer spells. The number is your Intelligence modifier (minimum of 1).\nYou can cast a prepared spell as a ritual if it has the ritual tag."
      }
    ],
    "spellcasting":{
      "modifier": "Intelligence"
    },
    "saving_throws": [
      "Constitution",
      "Intelligence"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Alchemist"
    ]
  },
  // barbarian
  {
    "name": "Barbarian",
    "description": "Barbarians fight with a fury that most people never touch. When it takes hold they hit harder, shrug off wounds and forget to be afraid. Outside a fight they might be gentle, solemn or great fun, but few people care to test them.",
    "primary_ability": "Strength",
    "stat_weighting": ['Strength', 'Constitution', 'Dexterity', 'Intelligence', 'Wisdom', 'Charisma'],
    "hit_die": 12,
    "starting_proficiencies": [
      "Light Armour",
      "Medium Armour",
      "Shields",
      "Simple Weapons",
      "Martial Weapons"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Animal Handling",
        "Athletics",
        "Intimidation",
        "Nature",
        "Perception",
        "Survival"
      ]
    },
    "traits": [
      {
        "name": "Rage",
        "description": "On your turn, you can enter a rage as a bonus action.\nWhile raging, you gain these benefits if you aren't wearing heavy armour:\n* You have advantage on Strength checks and Strength saving throws\n* You gain a +2 bonus to damage rolls for melee weapon attacks using Strength\n* You have resistance to bludgeoning, piercing, and slashing damage\nYou can't cast spells or concentrate on them while raging.\nYour rage lasts for 1 minute. It ends early if:\n* You are knocked unconscious\n* Your turn ends and you haven't attacked a hostile creature since your last turn or taken damage since then\n* You end it as a bonus action\nYou can rage twice before you must finish a long rest."
      },
      {
        "name": "Unarmoured Defence",
        "description": "While you are not wearing any armour, your Armour Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a shield and still gain this benefit."
      }
    ],
    "spellcasting":{},
    "saving_throws": [
      "Strength",
      "Constitution"
    ],
    "starting_equipment": {

    },
    "subclass_level": 3,
    "subclasses": [
      "Berserker"
    ]
  },
  // bard
  {
    "name": "Bard",
    "description": "Bards know that words and music have real power, and they use it as magic. They can lift a friend's courage, cloud an enemy's mind or close a wound with a song. They pick up a little of every skill along the way, and a story about each.",
    "primary_ability": "Charisma",
    "stat_weighting": ['Charisma', 'Wisdom', 'Dexterity', 'Intelligence', 'Constitution', 'Strength'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Light Armour",
      "Simple Weapons",
      "Longswords",
      "Rapiers",
      "Shortswords",
      "Crossbows (1-hand)"
    ],
    "proficiency_choices": {
      "how_many": 3,
      "choices": [
        "Acrobatics",
        "Animal Handling",
        "Arcana",
        "Athletics",
        "Deception",
        "History",
        "Insight",
        "Intimidation",
        "Investigation",
        "Medicine",
        "Nature",
        "Perception",
        "Performance",
        "Persuasion",
        "Religion",
        "Sleight Of Hand",
        "Stealth",
        "Survival",
      ]
    },
    "tool_proficiencies": [
      "One type of musical instrument"
    ],
    "traits": [
      {
        "name": "Bardic Inspiration",
        "description": "You can use a bonus action on your turn to choose one creature other than yourself within 60 feet of you who can hear you. That creature gains one Bardic Inspiration die, a d6.\nOnce within the next 10 minutes, the creature can roll the die and add the number rolled to one ability check, attack roll, or saving throw it makes. It can wait until after it rolls the d20 before deciding to use the die, but must decide before the DM says whether the roll succeeds or fails.\nA creature can have only one Bardic Inspiration die at a time.\nYou can use this feature a number of times equal to your Charisma modifier (a minimum of once), and regain any expended uses when you finish a long rest."
      }
    ],
    "spellcasting":{
      "modifier": "Charisma"
    },
    "saving_throws": [
      "Dexterity",
      "Charisma"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Lore"
    ]
  },
  // chef
  {
    "name": "Chef",
    "added_later": true,
    "description": "Chefs go adventuring for the ingredients. They work magic into their food, so a slice of cake can close a wound and a bowl of curry can join minds. In a pinch, the pan and the knives do a good deal more than cook.\nThis is a homebrew class, not one from the official books.",
    "primary_ability": "Wisdom",
    "stat_weighting": ['Wisdom', 'Dexterity', 'Constitution', 'Strength', 'Charisma', 'Intelligence'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Light Armour",
      "Simple Weapons",
      "Cooking Weapons"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Medicine",
        "Nature",
        "Perception",
        "Performance",
        "Sleight Of Hand",
        "Survival"
      ]
    },
    "tool_proficiencies": [
      "Cooks utensils"
    ],
    "traits": [
      {
        "name": "Recipes",
        "description": "Your recipes are listed as spells. Each spell slot is one recipe you can make during a long rest with your cookbook and chef's pouch to hand.\nYou can make your Wisdom modifier + 1 (minimum of 1), choosing any you know and repeating them if you like. Making new ones spoils any that are left.\nAnyone holding a recipe can use a bonus action and a free hand to eat it, or to feed it to a willing, conscious creature within 5 feet.\nDifferent recipes work together, but the same one eaten twice doesn't add up. They always use your spell save DC and attack bonus, and their damage is magical."
      },
      {
        "name": "Culinary Arts",
        "description": "Your proficiency bonus is doubled for ability checks that use your cook's utensils.\nYou can also fight with them:\n* Pan: adds 2 to your AC while you wield it, which the AC on this sheet leaves out\n* Chef's knives: when you fight with one in each hand, you add your ability modifier to the damage of the second attack\n* Ladle: while you hold it, you can feed a recipe to a creature up to 30 feet away, which uses its reaction to catch and eat it"
      }
    ],
    "spellcasting":{
      "modifier": "Wisdom"
    },
    "saving_throws": [
      "Dexterity",
      "Wisdom"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Head Chef",
      "War Chef"
    ]
  },
  // cleric
  {
    "name": "Cleric",
    "description": "Clerics carry the power of a god into the world. They heal, protect and, when they must, strike down whatever their god opposes. Their domain shows which side of that god they serve, and it shapes the magic they are given.",
    "primary_ability": "Wisdom",
    "stat_weighting": ['Wisdom', 'Constitution', 'Strength', 'Intelligence', 'Dexterity', 'Charisma'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Light Armour",
      "Medium Armour",
      "Shields",
      "Simple Weapons"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "History",
        "Insight",
        "Medicine",
        "Persuasion",
        "Religion"
      ]
    },
    "traits": [],
    "spellcasting":{
      "modifier": "Wisdom"
    },
    "saving_throws": [
      "Wisdom",
      "Charisma"
    ],
    "subclass_level": 1,
    "subclasses": [
      "Life",
      "Light",
      "Knowledge",
      "Nature",
      "Tempest",
      "Trickery",
      "War"
    ]
  },
  // druid
  {
    "name": "Druid",
    "description": "Druids draw their magic from the living world: its weather, its beasts and its slow green patience. They do not see themselves as its masters, but as part of it. They guard wild places, and they can be as kind or as harsh as a season.",
    "primary_ability": "Wisdom",
    "stat_weighting": ['Wisdom', 'Constitution', 'Dexterity', 'Intelligence', 'Strength', 'Charisma'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Light Armour",
      "Medium Armour (Non Metal)",
      "Shields (Non Metal)",
      "Clubs",
      "Daggers",
      "Darts",
      "Javelins",
      "Maces",
      "Quarterstaffs",
      "Scimitars",
      "Sickles",
      "Slings",
      "Spears"
    ],
    "proficiency_choices": {
      "how_many": 3,
      "choices": [
        "Animal Handling",
        "Arcana",
        "Insight",
        "Medicine",
        "Nature",
        "Perception",
        "Religion",
        "Survival"
      ]
    },
    "tool_proficiencies": [
      "Herbalism kit"
    ],
    "traits": [
      {
        "name": "Druidic",
        "description": "You know Druidic, the secret language of druids. You can speak the language and use it to leave hidden messages.\nYou and others who know this language automatically spot such a message. Others spot the message's presence with a successful DC 15 Wisdom (Perception) check but can't decipher it without magic."
      }
    ],
    "spellcasting":{
      "modifier": "Wisdom"
    },
    "saving_throws": [
      "Intelligence",
      "Wisdom"
    ],
    "subclass_level": 2,
    "subclasses": [
      "Land"
    ]
  },
  // fighter
  {
    "name": "Fighter",
    "description": "Fighters master weapons, armour and the art of still being there at the end. Some are drilled soldiers, others are duellists, guards or brawlers who learned the hard way. Whatever their style, they have practised it more than you have.",
    "primary_ability": "Strength",
    "stat_weighting": ['Strength', 'Dexterity', 'Constitution', 'Charisma', 'Wisdom', 'Intelligence'],
    "hit_die": 10,
    "starting_proficiencies": [
      "Light Armour",
      "Medium Armour",
      "Heavy Armour",
      "Shields",
      "Simple Weapons",
      "Martial Weapons"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Acrobatics",
        "Animal Handling",
        "Athletics",
        "History",
        "Insight",
        "Intimidation",
        "Perception",
        "Survival",
      ]
    },
    "traits": [
      {
        "name": "Second Wind",
        "description": "You have a limited well of stamina that you can draw on to protect yourself from harm.\nOn your turn, you can use a bonus action to regain hit points equal to 1d10 + 1.\nOnce you use this feature, you must finish a short or long rest before you can use it again."
      },
    ],
    "choice": "fighting_style",
    "choose_one": [
      {
        "name": "Fighting Style: Archery",
        "description" :"You gain a +2 bonus to attack rolls you make with ranged weapons."
      },
      {
        "name": "Fighting Style: Defence",
        "description" :"While you are wearing armour, you gain a +1 bonus to AC."
      },
      {
        "name": "Fighting Style: Dueling",
        "description" :"When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon."
      },
      {
        "name": "Fighting Style: Great Weapon Fighting",
        "description" :"When you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll, even if the new roll is a 1 or a 2.\nThe weapon must have the two-handed or versatile property for you to gain this benefit."
      },
      {
        "name": "Fighting Style: Protection",
        "description" :"When a creature you can see attacks a target other than you that is within 5 feet of you, you can use your reaction to impose disadvantage on the attack roll.\nYou must be wielding a shield."
      },
      {
        "name": "Fighting Style: Two-weapon Fighting",
        "description" :"When you engage in two-weapon fighting, you can add your ability modifier to the damage of the second attack."
      },
    ],
    "spellcasting":{},
    "saving_throws": [
      "Strength",
      "Constitution"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Champion"
    ]
  },
  // monk
  {
    "name": "Monk",
    "description": "Monks train body and mind until the two work as one. They draw on an inner energy that lets them move faster, strike harder and stay calm where others panic. Their hands and feet are as dangerous as most people's swords.",
    "primary_ability": "Dexterity",
    "stat_weighting": ['Dexterity', 'Wisdom', 'Constitution', 'Strength', 'Intelligence', 'Charisma'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Simple Weapons",
      "Shortswords"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Acrobatics",
        "Athletics",
        "History",
        "Insight",
        "Religion",
        "Stealth"
      ]
    },
    "tool_proficiencies": [
      "One type of musical instrument"
    ],
    "traits": [
      {
        "name": "Unarmoured Defence",
        "description": "While you are wearing no armour and not wielding a shield, your AC equals 10 + your Dexterity modifier + your Wisdom modifier."
      },
      {
        "name": "Martial Arts",
        "description": "Monk weapons are shortswords and any simple melee weapons that don't have the two-handed or heavy property.\nYou gain these benefits while you are unarmed or wielding only monk weapons, and you aren't wearing armour or wielding a shield:\n* You can use Dexterity instead of Strength for the attack and damage rolls of your unarmed strikes and monk weapons\n* You can roll a d4 in place of their normal damage\n* When you use the Attack action with an unarmed strike or a monk weapon on your turn, you can make one unarmed strike as a bonus action"
      },
    ],
    "spellcasting":{},
    "saving_throws": [
      "Dexterity",
      "Strength"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Open Hand"
    ]
  },
  // paladin
  {
    "name": "Paladin",
    "description": "Paladins are warriors held to a solemn oath, and the oath is where their power comes from. It lets them heal with a touch and sense great evil nearby. Keeping it is seldom easy, and that is rather the point.",
    "primary_ability": "Charisma",
    "stat_weighting": ['Charisma', 'Strength', 'Constitution', 'Wisdom', 'Dexterity', 'Intelligence'],
    "hit_die": 10,
    "starting_proficiencies": [
      "Light Armour",
      "Medium Armour",
      "Heavy Armour",
      "Shields",
      "Simple Weapons",
      "Martial Weapons"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Athletics",
        "Insight",
        "Intimidation",
        "Medicine",
        "Persuasion",
        "Religion"
      ]
    },
    "traits": [
      {
        "name": "Divine Sense",
        "description": "As an action, you can open your awareness to powerful good and evil.\nUntil the end of your next turn, you know the location of any celestial, fiend, or undead within 60 feet of you that is not behind total cover. You know the type of any being whose presence you sense, but not its identity.\nWithin the same radius, you also detect the presence of any place or object that has been consecrated or desecrated.\nYou can use this feature a number of times equal to 1 + your Charisma modifier. When you finish a long rest, you regain all expended uses."
      },
      {
        "name": "Lay On Hands",
        "description": "You have a pool of healing power that replenishes when you take a long rest. With that pool, you can restore a total of 5 hit points.\nAs an action, you can touch a creature and do one of these:\n* Restore a number of hit points to it, up to the amount remaining in your pool\n* Expend 5 hit points from your pool to cure it of one disease or neutralise one poison affecting it\nThis feature has no effect on undead and constructs."
      }
    ],
    "spellcasting":{
      "modifier": "Charisma"
    },
    "saving_throws": [
      "Wisdom",
      "Charisma"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Devotion"
    ]
  },
  // ranger
  {
    "name": "Ranger",
    "description": "Rangers are at home where the roads run out. They track, hunt and scout, and they know the habits of the creatures they have sworn to stop. Many a quiet village sleeps safely without knowing that a ranger is out there.",
    "primary_ability": "Dexterity",
    "stat_weighting": ['Dexterity', 'Wisdom', 'Intelligence', 'Constitution', 'Strength', 'Charisma'],
    "hit_die": 10,
    "starting_proficiencies": [
      "Light Armour",
      "Medium Armour",
      "Shields",
      "Simple Weapons",
      "Martial Weapons"
    ],
    "proficiency_choices": {
      "how_many": 3,
      "choices": [
        "Animal Handling",
        "Athletics",
        "Insight",
        "Investigation",
        "Nature",
        "Perception",
        "Stealth",
        "Survival"
      ]
    },
    "traits": [
      {
        "name": "Favoured Enemy",
        "description": "You have studied and hunted one type of enemy.\nYou have advantage on:\n* Wisdom (Survival) checks to track your favoured enemies\n* Intelligence checks to recall information about them\nYou also learn one language that is spoken by your favoured enemies, if they speak one you don't already know."
      },
      {
        "name": "Natural Explorer",
        "description": "You know one type of terrain particularly well.\nWhen you make an Intelligence or Wisdom check related to your favoured terrain, your proficiency bonus is doubled if you are using a skill that you're proficient in.\nWhile travelling for an hour or more in your favoured terrain:\n* Difficult terrain doesn't slow your group's travel\n* Your group can't become lost except by magical means\n* You remain alert to danger even when you are engaged in another activity\n* If you are travelling alone, you can move stealthily at a normal pace\n* When you forage, you find twice as much food\n* While tracking other creatures, you also learn their exact number, their sizes, and how long ago they passed through the area"
      }
    ],
    "spellcasting":{
      "modifier": "Wisdom"
    },
    "saving_throws": [
      "Strength",
      "Dexterity"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Hunter"
    ]
  },
  // rogue
  {
    "name": "Rogue",
    "description": "Rogues win by being clever, careful and somewhere you weren't looking. They pick locks, spot traps and strike at exactly the wrong moment for their enemy. Not all of them are thieves, though most have at least thought about it.",
    "primary_ability": "Dexterity",
    "stat_weighting": ['Dexterity', 'Intelligence', 'Charisma', 'Constitution', 'Wisdom', 'Strength'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Light Armour",
      "Simple Weapons",
      "Crossbows (1-hand)",
      "Longswords",
      "Rapiers",
      "Shortswords"
    ],
    "proficiency_choices": {
      "how_many": 4,
      "choices": [
        "Acrobatics",
        "Athletics",
        "Deception",
        "Insight",
        "Intimidation",
        "Investigation",
        "Perception",
        "Performance",
        "Persuasion",
        "Sleight Of Hand",
        "Stealth"
      ]
    },
    "tool_proficiencies": [
      "Thieves tools"
    ],
    "traits": [
      {
        "name": "Expertise",
        "description": "Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies.\nThe skills on this sheet already include it."
      },
      {
        "name": "Sneak Attack",
        "description": "Once per turn, you can deal an extra 1d6 damage to one creature you hit with an attack if you have advantage on the attack roll.\nThe attack must use a finesse or a ranged weapon.\nYou don't need advantage on the attack roll if all of these are true:\n* Another enemy of the target is within 5 feet of it\n* That enemy isn't incapacitated\n* You don't have disadvantage on the attack roll"
      },
      {
        "name": "Thieves' Cant",
        "description": "You learned thieves' cant, a secret mix of dialect, jargon, and code that allows you to hide messages in seemingly normal conversation. Only another creature that knows thieves' cant understands such messages.\nIt takes four times longer to convey such a message than it does to speak the same idea plainly.\nYou also understand a set of secret signs and symbols used to convey short, simple messages, such as:\n* Whether an area is dangerous\n* Whether loot is nearby\n* Whether the people in an area will provide a safe house for thieves on the run"
      }
    ],
    "spellcasting":{},
    "saving_throws": [
      "Intelligence",
      "Dexterity"
    ],
    "subclass_level": 3,
    "subclasses": [
      "Thief"
    ]
  },
  // sorcerer
  {
    "name": "Sorcerer",
    "description": "Sorcerers did not learn magic. They were born with it, or something happened to them, and it has been part of them ever since. Where a wizard studies, a sorcerer simply reaches for the power inside and shapes it by force of will.",
    "primary_ability": "Charisma",
    "stat_weighting": ['Charisma', 'Constitution', 'Wisdom', 'Intelligence', 'Dexterity', 'Strength'],
    "hit_die": 6,
    "starting_proficiencies": [
      "Daggers",
      "Darts",
      "Slings",
      "Quarterstaffs",
      "Light Crossbows"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Arcana",
        "Deception",
        "Insight",
        "Intimidation",
        "Persuasion",
        "Religion"
      ]
    },
    "traits": [],
    "spellcasting":{
      "modifier": "Charisma"
    },
    "saving_throws": [
      "Constitution",
      "Charisma"
    ],
    "subclass_level": 1,
    "subclasses": [
      "Draconic Bloodline",
      "Wild Magic"
    ]
  },
  // warlock
  {
    "name": "Warlock",
    "description": "Warlocks have made a deal with something powerful and strange. In return for service, secrets or a promise they may not fully understand, they are given magic. What the patron wants, and when it will ask, is another question.",
    "primary_ability": "Charisma",
    "stat_weighting": ['Charisma', 'Constitution', 'Wisdom', 'Intelligence', 'Dexterity', 'Strength'],
    "hit_die": 8,
    "starting_proficiencies": [
      "Light Armour",
      "Simple Weapons"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Arcana",
        "Deception",
        "History",
        "Intimidation",
        "Investigation",
        "Nature",
        "Religion"
      ]
    },
    "traits": [
      {
        "name": "Otherworldly Patron",
        "description": "You have struck a bargain with an otherworldly being, shown as your subclass. It grants you your magic and some special features.\nAgree with your DM what it asks of you in return, and how it gets in touch."
      }
    ],
    "spellcasting":{
      "modifier": "Charisma"
    },
    "saving_throws": [
      "Wisdom",
      "Charisma"
    ],
    "subclass_level": 1,
    "subclasses": [
      "The Archfey",
      "The Fiend",
      "The Great Old One"
    ]
  },
  // wizard
  {
    "name": "Wizard",
    "description": "Wizards learn magic through years of hard study. Every spell they know is written down in a precious book, and they are always looking for another. Given time to prepare, a wizard has an answer for nearly everything.",
    "primary_ability": "Intelligence",
    "stat_weighting": ['Intelligence', 'Constitution', 'Wisdom', 'Dexterity', 'Charisma', 'Strength'],
    "hit_die": 6,
    "starting_proficiencies": [
      "Daggers",
      "Darts",
      "Slings",
      "Quarterstaffs",
      "Light Crossbows"
    ],
    "proficiency_choices": {
      "how_many": 2,
      "choices": [
        "Arcana",
        "History",
        "Insight",
        "Investigation",
        "Medicine",
        "Religion"
      ]
    },
    "traits": [
      {
        "name": "Spellbook",
        "description": "You have a spellbook containing six 1st-level wizard spells of your choice.\nWhen you find another 1st-level wizard spell, you can add it to your spellbook if you can spare the time to decipher and copy it. The process takes 2 hours and costs 50 gp.\nYou can copy a spell from your own spellbook into another book for only 1 hour and 10 gp.\nIf you lose your spellbook, you can use the same procedure to transcribe the spells that you have prepared into a new one."
      },
      {
        "name": "Arcane Recovery",
        "description": "Once per day when you finish a short rest, you can recover one expended 1st-level spell slot."
      }
    ],
    "spellcasting":{
      "modifier": "Intelligence"
    },
    "saving_throws": [
      "Wisdom",
      "Intelligence"
    ],
    "subclass_level": 2,
    "subclasses": [
      "Evocation"
    ]
  },
];

// `added_subclasses` are the ones from other books, which are in `subclasses` too.
export default classes.map((entry) => ({
  ...entry,
  subclasses: [...entry.subclasses, ...addedNames(entry.name)],
  added_subclasses: addedNames(entry.name),
}));
