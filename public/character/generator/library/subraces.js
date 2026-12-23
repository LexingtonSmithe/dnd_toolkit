// Rules text is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html) where it covers
// the entry. Everything else, including the introductions, is original.
export default [
  // hill dwarf
  {
    "name": "Hill Dwarf",
    "ability_bonuses": [
      0, 0, 0, 0, 1, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Dwarven Toughness",
        "description": "Your hit point maximum increases by 1, and it increases by 1 every time you gain a level."
      }
    ]
  },
  // mountain dwarf
  {
    "name": "Mountain Dwarf",
    "ability_bonuses": [
      2, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [
      "Medium Armour",
      "Heavy Armour"
    ],
    "languages": [],
    "additional_languages": {},
    "traits": []
  },
  // high elf
  {
    "name": "High Elf",
    "ability_bonuses": [
      0, 0, 0, 1, 0, 0,
    ],
    "skill_bonuses" :[
      "Perception"
    ],
    "starting_proficiencies": [
      "Longswords",
      "Shortswords",
      "Shortbows",
      "Longbows"
    ],
    "languages": [],
    "additional_languages": {
      "number": 1,
      "languages": [
        "Dwarvish",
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
    "choice": "high_elf_cantrip",
    "choose_one": [
        {
            "name": "High Elf Cantrip: Light",
            "description": "You touch one object that is no larger than 10 feet in any dimension.\nFor 1 hour, the object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. The light can be coloured as you like.\nCompletely covering the object with something opaque blocks the light.\nThe spell ends if you cast it again or dismiss it as an action."
        },
        {
            "name": "High Elf Cantrip: Mage Hand",
            "description": "A spectral, floating hand appears at a point you choose within 30 feet and lasts for 1 minute, or until you dismiss it as an action.\nYou can use your action to control the hand to:\n* Manipulate an object\n* Open an unlocked door or container\n* Stow or retrieve an item from an open container\n* Pour the contents out of a vial\nYou can move the hand up to 30 feet each time you use it, and it vanishes if it is ever more than 30 feet away from you.\nThe hand can't attack, activate magic items, or carry more than 10 pounds."
        },
        {
            "name": "High Elf Cantrip: Mending",
            "description": "This spell takes 1 minute to cast. It repairs a single break or tear in an object you touch, such as a broken chain link, two halves of a broken key, a torn cloak, or a leaking wineskin.\nAs long as the break or tear is no larger than 1 foot in any dimension, you mend it, leaving no trace of the former damage.\nThis spell can physically repair a magic item or construct, but it can't restore magic to such an object."
        },
        {
            "name": "High Elf Cantrip: Message",
            "description": "You point your finger toward a creature within 120 feet and whisper a message. The target (and only the target) hears the message and can reply in a whisper that only you can hear.\nYou can cast this spell through solid objects if you are familiar with the target and know it is beyond the barrier. It can travel freely around corners or through openings.\nThe spell is blocked by:\n* Magical silence\n* 1 foot of stone\n* 1 inch of common metal\n* A thin sheet of lead\n* 3 feet of wood"
        },
        {
            "name": "High Elf Cantrip: Minor Illusion",
            "description": "You create a sound or an image of an object within 30 feet that lasts for 1 minute.\nThe illusion ends if you dismiss it as an action or cast this spell again.\nA sound can range in volume from a whisper to a scream.\nAn image must be no larger than a 5-foot cube, and can't create sound, light, smell, or any other sensory effect.\nPhysical interaction with the image reveals it to be an illusion, because things can pass through it. A creature can use its action to examine the sound or image, and sees through it with a successful Intelligence (Investigation) check against your spell save DC."
        },
        {
            "name": "High Elf Cantrip: Acid Splash",
            "description": "You hurl a bubble of acid. Choose one creature within 60 feet, or two creatures within range that are within 5 feet of each other.\nA target must succeed on a Dexterity saving throw or take 1d6 acid damage.\nIntelligence is your spellcasting ability for it."
        },
        {
            "name": "High Elf Cantrip: Prestidigitation",
            "description": "You do one of the following within 10 feet:\n* Create a harmless sensory effect, such as a shower of sparks or an odd odour\n* Light or snuff out a candle, a torch, or a small campfire\n* Clean or soil an object no larger than 1 cubic foot\n* Chill, warm, or flavour up to 1 cubic foot of nonliving material for 1 hour\n* Make a colour, a small mark, or a symbol appear on an object or a surface for 1 hour\n* Create a nonmagical trinket or illusory image that fits in your hand and lasts until the end of your next turn\nYou can have up to three of its non-instantaneous effects active at a time, and you can dismiss one as an action."
        },
        {
            "name": "High Elf Cantrip: Ray of Frost",
            "description": "A frigid beam of blue-white light streaks toward a creature within 60 feet.\nMake a ranged spell attack against the target.\nOn a hit, it takes 1d8 cold damage, and its speed is reduced by 10 feet until the start of your next turn.\nIntelligence is your spellcasting ability for it."
        },
        {
            "name": "High Elf Cantrip: Shocking Grasp",
            "description": "Lightning springs from your hand to deliver a shock to a creature you try to touch.\nMake a melee spell attack against the target, with advantage if it is wearing armour made of metal.\nOn a hit, the target takes 1d8 lightning damage, and it can't take reactions until the start of its next turn.\nIntelligence is your spellcasting ability for it."
        },
        {
            "name": "High Elf Cantrip: True Strike",
            "description": "You extend your hand and point a finger at a target within 30 feet. Your magic grants you a brief insight into the target's defences.\nOn your next turn, you gain advantage on your first attack roll against the target, provided that you are still concentrating on this spell."
        },
        {
            "name": "High Elf Cantrip: Chill Touch",
            "description": "You create a ghostly, skeletal hand in the space of a creature within 120 feet.\nMake a ranged spell attack against the creature.\nOn a hit, the target takes 1d8 necrotic damage, and it can't regain hit points until the start of your next turn. Until then, the hand clings to the target.\nIf you hit an undead target, it also has disadvantage on attack rolls against you until the end of your next turn.\nIntelligence is your spellcasting ability for it."
        },
        {
            "name": "High Elf Cantrip: Dancing Lights",
            "description": "You create up to four torch-sized lights within 120 feet, making them appear as torches, lanterns, or glowing orbs that hover in the air for up to 1 minute while you concentrate.\nYou can also combine them into one glowing, vaguely humanoid form of Medium size.\nEach light sheds dim light in a 10-foot radius.\nAs a bonus action on your turn, you can move the lights up to 60 feet.\nA light must be within 20 feet of another light created by this spell, and it winks out if it exceeds the spell's range."
        }
      ]
  },
  // dark elf
  {
    "name": "Dark Elf (Drow)",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 1,
    ],
    "starting_proficiencies": [
      "Rapiers",
      "Shortswords",
      "Crossbows (1-hand)"
    ],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Superior Darkvision",
        "description": "Your eyes are made for deep caves. Your darkvision reaches 120 feet instead of 60."
      },
      {
        "name": "Sunlight Sensitivity",
        "description": "Bright sun dazzles you. If you, your target or whatever you are looking at is in direct sunlight, you have disadvantage on attack rolls and on Wisdom (Perception) checks that rely on sight."
      },
      {
        "name": "Drow Magic",
        "description": "You gain these spells as you level up:\n* 1st level: the dancing lights cantrip\n* 3rd level: faerie fire, once between long rests\n* 5th level: darkness, once between long rests\nThese spells use Charisma."
      }
    ]
  },
  // wood elf
  {
    "name": "Wood Elf",
    "ability_bonuses": [
      0, 0, 0, 0, 1, 0,
    ],
    "starting_proficiencies": [
      "Longswords",
      "Shortswords",
      "Shortbows",
      "Longbows",
    ],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Mask Of The Wild",
        "description": "Light natural cover is enough for you. You can try to hide in leaves, rain, snow, mist or anything similar, even if it only partly hides you."
      }
    ]
  },
  // lightfoot halfling
  {
  "name": "Lightfoot Halfling",
  "ability_bonuses": [
    0, 0, 0, 0, 0, 1,
  ],
  "starting_proficiencies": [],
  "languages": [],
  "additional_languages": {},
  "traits": [
    {
      "name": "Naturally Stealthy",
      "description": "You can attempt to hide even when you are obscured only by a creature that is at least one size larger than you."
    }
  ]
},
  // stout halfling
  {
  "name": "Stout Halfling",
  "ability_bonuses": [
    0, 0, 1, 0, 0, 0,
  ],
  "starting_proficiencies": [],
  "languages": [],
  "additional_languages": {},
  "traits": [
    {
      "name": "Stout Resilience",
      "description": "Poison has little effect on you. You have advantage on saving throws against it and take half damage from it."
    }
  ]
},
  // forest gnome
  {
    "name": "Forest Gnome",
    "ability_bonuses": [
      0, 1, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Natural Illusionist",
        "description": "You know the minor illusion cantrip, and\nIntelligence is your spellcasting ability for it.\nYou create a sound or an image of an object within 30 feet that lasts for 1 minute.\nThe illusion ends if you dismiss it as an action or cast this spell again.\nA sound can range in volume from a whisper to a scream.\nAn image must be no larger than a 5-foot cube, and can't create sound, light, smell, or any other sensory effect.\nPhysical interaction with the image reveals it to be an illusion, because things can pass through it. A creature can use its action to examine the sound or image, and sees through it with a successful Intelligence (Investigation) check against your spell save DC."
      },
      {
        "name": "Speak with small beasts",
        "description": "You can get simple ideas across to beasts of Small size or smaller, using noises and gestures."
      }

    ]
  },
  // rock gnome
  {
    "name": "Rock Gnome",
    "ability_bonuses": [
      0, 0, 1, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Artificer's Lore",
        "description": "Whenever you make an Intelligence (History) check related to magic items, alchemical objects, or technological devices, you can add twice your proficiency bonus, instead of any proficiency bonus you normally apply."
      },
      {
        "name": "Tinker",
        "description": "You have proficiency with tinker's tools.\nUsing those tools, you can spend 1 hour and 10 gp worth of materials to construct a Tiny clockwork device (AC 5, 1 hp). Choose one:\n* A clockwork toy\n* A fire starter\n* A music box\nThe device ceases to function after 24 hours (unless you spend 1 hour repairing it) or when you use your action to dismantle it.\nYou can have up to three such devices active at a time."
      }
    ]
  },
  // black draconic ancestry
  {
    "name": "Black",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Acid",
        "description": "You can use your action to exhale destructive energy in a 5-foot by 30-foot line.\nEach creature in the area must make a Dexterity saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 acid damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Acid",
        "description": "You have resistance to acid damage."
      }
    ]
  },
  // blue draconic ancestry
  {
    "name": "Blue",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Lightning",
        "description": "You can use your action to exhale destructive energy in a 5-foot by 30-foot line.\nEach creature in the area must make a Dexterity saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 lightning damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Lightning",
        "description": "You have resistance to lightning damage."
      }
    ]
  },
  // brass draconic ancestry
  {
    "name": "Brass",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Fire",
        "description": "You can use your action to exhale destructive energy in a 5-foot by 30-foot line.\nEach creature in the area must make a Dexterity saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 fire damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Fire",
        "description": "You have resistance to fire damage."
      }
    ]
  },
  // bronze draconic ancestry
  {
    "name": "Bronze",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Lightning",
        "description": "You can use your action to exhale destructive energy in a 5-foot by 30-foot line.\nEach creature in the area must make a Dexterity saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 lightning damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Lightning",
        "description": "You have resistance to lightning damage."
      }
    ]
  },
  // copper draconic ancestry
  {
    "name": "Copper",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Acid",
        "description": "You can use your action to exhale destructive energy in a 5-foot by 30-foot line.\nEach creature in the area must make a Dexterity saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 acid damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Acid",
        "description": "You have resistance to acid damage."
      }
    ]
  },
  // gold draconic ancestry
  {
    "name": "Gold",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Fire",
        "description": "You can use your action to exhale destructive energy in a 15-foot cone.\nEach creature in the area must make a Dexterity saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 fire damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Fire",
        "description": "You have resistance to fire damage."
      }
    ]
  },
  // green draconic ancestry
  {
    "name": "Green",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Poison",
        "description": "You can use your action to exhale destructive energy in a 15-foot cone.\nEach creature in the area must make a Constitution saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 poison damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Poison",
        "description": "You have resistance to poison damage."
      }
    ]
  },
  // red draconic ancestry
  {
    "name": "Red",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Fire",
        "description": "You can use your action to exhale destructive energy in a 15-foot cone.\nEach creature in the area must make a Dexterity saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 fire damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Fire",
        "description": "You have resistance to fire damage."
      }
    ]
  },
  // silver draconic ancestry
  {
    "name": "Silver",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Cold",
        "description": "You can use your action to exhale destructive energy in a 15-foot cone.\nEach creature in the area must make a Constitution saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 cold damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Cold",
        "description": "You have resistance to cold damage."
      }
    ]
  },
  // white draconic ancestry
  {
    "name": "White",
    "ability_bonuses": [
      0, 0, 0, 0, 0, 0,
    ],
    "starting_proficiencies": [],
    "languages": [],
    "additional_languages": {},
    "traits": [
      {
        "name": "Breath Weapon: Cold",
        "description": "You can use your action to exhale destructive energy in a 15-foot cone.\nEach creature in the area must make a Constitution saving throw. The DC equals 8 + your Constitution modifier + your proficiency bonus.\nA creature takes 2d6 cold damage on a failed save, and half as much damage on a successful one.\nThe damage increases to 3d6 at 6th level, 4d6 at 11th level, and 5d6 at 16th level.\nAfter you use your breath weapon, you can't use it again until you complete a short or long rest."
      },
      {
        "name": "Damage Resistance: Cold",
        "description": "You have resistance to cold damage."
      }
    ]
  },
]
