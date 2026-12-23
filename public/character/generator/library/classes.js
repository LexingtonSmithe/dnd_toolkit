// Rules text is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html) where it covers
// the entry. Everything else, including the introductions, is original.
export default [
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
        "description": "With thieves' tools or artisan's tools in hand, you can use an action to put a small magical effect into a Tiny nonmagical object you touch. Choose one: it sheds dim light, plays a short recorded message when tapped, gives off a constant smell or simple sound, or shows a picture or a few words on its surface. The effect lasts until you touch the object and end it as an action. You can have as many of these objects at once as your Intelligence modifier (minimum of 1). Making one more ends the oldest."
      },
      {
        "name": "Tools Required",
        "description": "You cast your artificer spells through your tools, so you must be holding thieves' tools or a type of artisan's tools you are proficient with. After each long rest you can prepare a new set of 1st-level artificer spells. The number is your Intelligence modifier + half your artificer level, rounded down (minimum of 1). You can cast a prepared spell as a ritual if it has the ritual tag."
      }
    ],
    "spellcasting":{
      "modifier": "Intelligence",
      "cantrips": 2,
      "first_level_slots": 2,
      "first_level_known": "All Artificer Spells"
    },
    "saving_throws": [
      "Constitution",
      "Intelligence"
    ],
    "subclasses": []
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
        "description": "On your turn, you can enter a rage as a bonus action. While raging, you gain the following benefits if you aren't wearing heavy armour. You have advantage on Strength checks and Strength saving throws. When you make a melee weapon attack using Strength, you gain a +2 bonus to the damage roll, which increases as you gain levels. You have resistance to bludgeoning, piercing, and slashing damage. You can't cast spells or concentrate on them while raging. Your rage lasts for 1 minute. It ends early if you are knocked unconscious, or if your turn ends and you haven't attacked a hostile creature since your last turn or taken damage since then. You can also end it as a bonus action. At 1st level you can rage twice before you must finish a long rest."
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
    "subclasses": []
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
        "description": "You can use a bonus action on your turn to choose one creature other than yourself within 60 feet of you who can hear you. That creature gains one Bardic Inspiration die, a d6. Once within the next 10 minutes, the creature can roll the die and add the number rolled to one ability check, attack roll, or saving throw it makes. It can wait until after it rolls the d20 before deciding to use the die, but must decide before the DM says whether the roll succeeds or fails. A creature can have only one Bardic Inspiration die at a time. You can use this feature a number of times equal to your Charisma modifier (a minimum of once), and regain any expended uses when you finish a long rest. The die becomes a d8 at 5th level, a d10 at 10th level, and a d12 at 15th level."
      }
    ],
    "spellcasting":{
      "modifier": "Charisma",
      "cantrips": 2,
      "first_level_slots": 2,
      "first_level_known": 4
    },
    "saving_throws": [
      "Dexterity",
      "Charisma"
    ],
    "subclasses": []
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
      "modifier": "Wisdom",
      "cantrips": 2,
      "first_level_slots": 2,
      "first_level_known": "All Cleric Spells"
    },
    "saving_throws": [
      "Wisdom",
      "Charisma"
    ],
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
        "description": "You know Druidic, the secret language of druids. You can speak the language and use it to leave hidden messages. You and others who know this language automatically spot such a message. Others spot the message's presence with a successful DC 15 Wisdom (Perception) check but can't decipher it without magic."
      }
    ],
    "spellcasting":{
      "modifier": "Wisdom",
      "cantrips": 2,
      "first_level_slots": 2,
      "first_level_known": "All Druid Spells"
    },
    "saving_throws": [
      "Intelligence",
      "Wisdom"
    ],
    "subclasses": []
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
        "description": "You have a limited well of stamina that you can draw on to protect yourself from harm. On your turn, you can use a bonus action to regain hit points equal to 1d10 + your fighter level. Once you use this feature, you must finish a short or long rest before you can use it again."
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
        "description" :"When you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll, even if the new roll is a 1 or a 2. The weapon must have the two-handed or versatile property for you to gain this benefit."
      },
      {
        "name": "Fighting Style: Protection",
        "description" :"When a creature you can see attacks a target other than you that is within 5 feet of you, you can use your reaction to impose disadvantage on the attack roll. You must be wielding a shield."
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
    "subclasses": []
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
        "description": "You gain the following benefits while you are unarmed or wielding only monk weapons (shortswords and any simple melee weapons that don't have the two-handed or heavy property) and you aren't wearing armour or wielding a shield. You can use Dexterity instead of Strength for the attack and damage rolls of your unarmed strikes and monk weapons. You can roll a d4 in place of their normal damage, and this die changes as you gain monk levels. When you use the Attack action with an unarmed strike or a monk weapon on your turn, you can make one unarmed strike as a bonus action."
      },
    ],
    "spellcasting":{},
    "saving_throws": [
      "Dexterity",
      "Strength"
    ],
    "subclasses": []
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
        "description": "As an action, you can open your awareness to powerful good and evil. Until the end of your next turn, you know the location of any celestial, fiend, or undead within 60 feet of you that is not behind total cover. You know the type of any being whose presence you sense, but not its identity. Within the same radius, you also detect the presence of any place or object that has been consecrated or desecrated. You can use this feature a number of times equal to 1 + your Charisma modifier. When you finish a long rest, you regain all expended uses."
      },
      {
        "name": "Lay On Hands",
        "description": "You have a pool of healing power that replenishes when you take a long rest. With that pool, you can restore a total number of hit points equal to your paladin level x 5. As an action, you can touch a creature and draw power from the pool to restore a number of hit points to that creature, up to the maximum amount remaining in your pool. Alternatively, you can expend 5 hit points from your pool of healing to cure the target of one disease or neutralise one poison affecting it. This feature has no effect on undead and constructs."
      }
    ],
    "spellcasting":{},
    "saving_throws": [
      "Wisdom",
      "Charisma"
    ],
    "subclasses": []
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
        "description": "You have studied and hunted one type of enemy. You have advantage on Wisdom (Survival) checks to track your favoured enemies, as well as on Intelligence checks to recall information about them. You also learn one language that is spoken by your favoured enemies, if they speak one you don't already know."
      },
      {
        "name": "Natural Explorer",
        "description": "You know one type of terrain particularly well. When you make an Intelligence or Wisdom check related to your favoured terrain, your proficiency bonus is doubled if you are using a skill that you're proficient in. While travelling for an hour or more in your favoured terrain: difficult terrain doesn't slow your group's travel; your group can't become lost except by magical means; you remain alert to danger even when you are engaged in another activity; if you are travelling alone, you can move stealthily at a normal pace; when you forage, you find twice as much food; and while tracking other creatures, you also learn their exact number, their sizes, and how long ago they passed through the area."
      }
    ],
    "spellcasting":{},
    "saving_throws": [
      "Strength",
      "Dexterity"
    ],
    "subclasses": []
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
        "description": "Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies. The skills on this sheet already include it."
      },
      {
        "name": "Sneak Attack",
        "description": "Once per turn, you can deal an extra 1d6 damage to one creature you hit with an attack if you have advantage on the attack roll. The attack must use a finesse or a ranged weapon. You don't need advantage on the attack roll if another enemy of the target is within 5 feet of it, that enemy isn't incapacitated, and you don't have disadvantage on the attack roll."
      },
      {
        "name": "Thieves' Cant",
        "description": "You learned thieves' cant, a secret mix of dialect, jargon, and code that allows you to hide messages in seemingly normal conversation. Only another creature that knows thieves' cant understands such messages. It takes four times longer to convey such a message than it does to speak the same idea plainly. In addition, you understand a set of secret signs and symbols used to convey short, simple messages, such as whether an area is dangerous, whether loot is nearby, or whether the people in an area will provide a safe house for thieves on the run."
      }
    ],
    "spellcasting":{},
    "saving_throws": [
      "Intelligence",
      "Dexterity"
    ],
    "subclasses": []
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
      "modifier": "Charisma",
      "cantrips": 4,
      "first_level_slots": 2,
      "first_level_known": 2
    },
    "saving_throws": [
      "Constitution",
      "Charisma"
    ],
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
        "description": "You have struck a bargain with an otherworldly being, shown as your subclass. It grants you your magic and some special features. Agree with your DM what it asks of you in return, and how it gets in touch."
      }
    ],
    "spellcasting":{
      "modifier": "Charisma",
      "cantrips": 2,
      "first_level_slots": 2,
      "first_level_known": 2
    },
    "saving_throws": [
      "Wisdom",
      "Charisma"
    ],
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
        "description": "You have a spellbook containing six 1st-level wizard spells of your choice. When you find a wizard spell of 1st level or higher, you can add it to your spellbook if it is of a spell level you can prepare and if you can spare the time to decipher and copy it. For each level of the spell, the process takes 2 hours and costs 50 gp. You can copy a spell from your own spellbook into another book for only 1 hour and 10 gp for each level of the copied spell. If you lose your spellbook, you can use the same procedure to transcribe the spells that you have prepared into a new one."
      },
      {
        "name": "Arcane Recovery",
        "description": "Once per day when you finish a short rest, you can choose expended spell slots to recover. The spell slots can have a combined level that is equal to or less than half your wizard level (rounded up), and none of the slots can be 6th level or higher."
      }
    ],
    "spellcasting":{
      "modifier": "Intelligence",
      "cantrips": 3,
      "first_level_slots": 2,
      "first_level_known": 6
    },
    "saving_throws": [
      "Wisdom",
      "Intelligence"
    ],
    "subclasses": []
  },
]
