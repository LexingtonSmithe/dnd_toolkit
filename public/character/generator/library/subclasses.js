// Rules text is adapted from the SRD 5.1 (CC BY 4.0, credited in index.html) where it covers
// the entry. Everything else, including the introductions, is original.
import spells from './spells.js';
import { spellText } from '../spelltext.js';
import { all } from './expansions/index.js';

// Clerics and warlocks list their subclass's 1st-level spells with its features.
const SPELL_TITLES = { Cleric: 'Domain Spell', Warlock: 'Patron Spell' };
const titleCase = (name) => name.replace(/(^| )[a-z]/g, (letter) => letter.toUpperCase());

function spellTraits({ className, spells: names = [] }) {
  if (!SPELL_TITLES[className]) return [];
  return names.map((name) => spells.find((spell) => spell.name === name)).filter((spell) => spell.level === 1).map((spell) => ({
    name: `${SPELL_TITLES[className]}: ${titleCase(spell.name)}`,
    description: `1st Level: ${spellText(spell, 1, 1)}`,
  }));
}

export default [
  // sorcerer - draconic bloodline
  {
    "name": "Draconic Bloodline",
    "description": "There is dragon in your blood. An ancestor may have made a pact with one, or been one, and the magic has come down through the family to you. It might have slept for generations before it woke.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Dragon Ancestor",
        "description": "One type of dragon is your ancestor.\nYou can speak, read, and write Draconic.\nWhenever you make a Charisma check when interacting with dragons, your proficiency bonus is doubled if it applies to the check."
      },
      {
        "name": "Draconic Resilience",
        "description": "Your hit point maximum increases by 1. The hit points on this sheet already include it.\nParts of your skin are covered by a thin sheen of dragon-like scales. When you aren't wearing armour, your AC equals 13 + your Dexterity modifier."
      }
    ]
  },
  // sorcerer - wild magic
  {
    "name": "Wild Magic",
    "description": "Your magic comes from raw chaos, and it does not always do as it is told. You may have stood too close to a tear in the world, been touched by something strange or just been born unlucky. When you cast a spell, odd things can happen.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Wild Magic Surge",
        "description": "Your spells sometimes get away from you. After you cast a sorcerer spell of 1st level or higher, your DM can ask you to roll a d20.\nOn a 1, something random happens, chosen by rolling on the Wild Magic Surge table."
      },
      {
        "name": "Tides Of Chaos",
        "description": "You can bend luck your way and take advantage on one attack roll, ability check or saving throw.\nYou get this back after a long rest. It can come back sooner: when you next cast a sorcerer spell of 1st level or higher, the DM may have you roll on the Wild Magic Surge table, and that restores it."
      }
    ]
  },
  // cleric - life
  {
    "name": "Life",
    "description": "The Life domain belongs to gods of healing, harvest, home and sunlight. Their clerics tend the sick, protect the weak and stand against death and the undead.",
    "starting_proficiencies": [
      "Heavy Armour"
    ],
    "traits": [
      {
        "name": "Disciple Of Life",
        "description": "Your healing spells are more effective. Whenever you use a 1st-level spell to restore hit points to a creature, the creature regains 3 additional hit points."
      },
      {
        "name": "Domain Spell: Bless",
        "description": "1st Level: You bless up to three creatures of your choice within 30 feet. For up to 1 minute while you concentrate, whenever a target makes an attack roll or a saving throw, it can roll a d4 and add the number rolled."
      },
      {
        "name": "Domain Spell: Cure Wounds",
        "description": "1st Level: A creature you touch regains a number of hit points equal to 1d8 + your spellcasting ability modifier. This spell has no effect on undead or constructs."
      }
    ]
  },
  // cleric - knowledge
  {
    "name": "Knowledge",
    "description": "The Knowledge domain values learning and understanding above all. Its clerics gather lore, study the hidden workings of the world and guard, or share, the secrets they uncover.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Blessings Of Knowledge",
        "description": "You learn two extra languages. You also become proficient in two skills, and your proficiency bonus is doubled for checks using them.\nThe languages and skills on this sheet already include these."
      },
      {
        "name": "Domain Spell: Command",
        "description": "You speak a one-word command to a creature you can see within 60 feet. If it fails a Wisdom saving throw, it follows the command on its next turn."
      },
      {
        "name": "Domain Spell: Identify",
        "description": "You touch an object throughout the casting and learn whether it is magical, what its properties are and how to use them."
      }
    ]
  },
  // cleric - light
  {
    "name": "Light",
    "description": "The Light domain belongs to gods of the sun, truth and beauty. Their clerics carry that light into dark places, drive away shadows and burn through lies.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Warding Flare",
        "description": "When a creature you can see within 30 feet attacks you, you can use your reaction to flash a burst of light in its face, giving that attack disadvantage.\nThis doesn't work on creatures that can't be blinded.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."
      },
      {
        "name": "Domain Spell: Light",
        "description": "Cantrip: You touch one object that is no larger than 10 feet in any dimension.\nFor 1 hour, the object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. The light can be coloured as you like.\nCompletely covering the object with something opaque blocks the light.\nThe spell ends if you cast it again or dismiss it as an action."
      },
      {
        "name": "Domain Spell: Burning Hands",
        "description": "1st Level: As you hold your hands with thumbs touching and fingers spread, a thin sheet of flames shoots forth from your outstretched fingertips. Each creature in a 15-foot cone must make a Dexterity saving throw.\nA creature takes 3d6 fire damage on a failed save, or half as much damage on a successful one.\nThe fire ignites any flammable objects in the area that aren't being worn or carried."
      },
      {
        "name": "Domain Spell: Faerie Fire",
        "description": "1st Level: Each object in a 20-foot cube within 60 feet is outlined in blue, green, or violet light (your choice). Any creature in the area is also outlined in light if it fails a Dexterity saving throw.\nFor up to 1 minute while you concentrate, objects and affected creatures shed dim light in a 10-foot radius.\nAny attack roll against an affected creature or object has advantage if the attacker can see it, and it can't benefit from being invisible."
      }
    ]
  },
  // cleric - nature
  {
    "name": "Nature",
    "description": "The Nature domain belongs to gods of forest, field, beast and river. Their clerics bless crops, guard wild places and remind people, sometimes forcefully, that they do not own the land.",
    "starting_proficiencies": [
      "Heavy Armour"
    ],
    "traits": [
      {
        "name": "Acolyte Of Nature",
        "description": "You learn one druid cantrip and become proficient in one skill, which is already included on this sheet."
      },
      {
        "name": "Domain Spell: Animal Friendship",
        "description": "1st Level: You calm a beast within 30 feet that can see and hear you. It must make a Wisdom saving throw, which it passes automatically if its Intelligence is 4 or higher.\nIf it fails, it is charmed by you for 24 hours, or until you or a companion harms it."
      },
      {
        "name": "Domain Spell: Speak With Animals",
        "description": "1st Level: For 10 minutes, you gain the ability to comprehend and verbally communicate with beasts.\nThe knowledge and awareness of many beasts is limited by their intelligence, but at minimum, beasts can give you information about nearby locations and monsters, including whatever they can perceive or have perceived within the past day.\nYou might be able to persuade a beast to perform a small favour for you, at the DM's discretion."
      }
    ]
  },
  // cleric - tempest
  {
    "name": "Tempest",
    "description": "The Tempest domain belongs to gods of storm, sea and thunder. Their clerics are respected by sailors, feared by almost everyone else and never far from bad weather.",
    "starting_proficiencies": [
      "Heavy Armour",
      "Martial Weapons"
    ],
    "traits": [
      {
        "name": "Wrath Of The Storm",
        "description": "When a creature you can see within 5 feet hits you, you can use your reaction to strike back with the storm. It makes a Dexterity saving throw, taking 2d8 lightning or thunder damage (you pick) if it fails, or half if it passes.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."
      },
      {
        "name": "Domain Spell: Fog Cloud",
        "description": "1st Level: You create a 20-foot-radius sphere of fog centred on a point within 120 feet. The sphere spreads around corners, and its area is heavily obscured.\nIt lasts for up to 1 hour while you concentrate, or until a wind of moderate or greater speed (at least 10 miles per hour) disperses it."
      },
      {
        "name": "Domain Spell: Thunderwave",
        "description": "1st Level: A wave of thunderous force sweeps out from you. Each creature in a 15-foot cube originating from you must make a Constitution saving throw:\n* On a failed save, a creature takes 2d8 thunder damage and is pushed 10 feet away from you\n* On a successful save, the creature takes half as much damage and isn't pushed\nUnsecured objects completely within the area are also pushed 10 feet away from you, and the spell emits a thunderous boom audible out to 300 feet."
      }
    ]
  },
  // cleric - trickery
  {
    "name": "Trickery",
    "description": "The Trickery domain belongs to gods of mischief, luck and clever escapes. Their clerics tease the proud, trip up tyrants and prefer a good prank or a quiet theft to an open fight.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Blessing Of The Trickster",
        "description": "As an action, touch a friend who agrees to it. They have advantage on Dexterity (Stealth) checks for an hour, or until you bless someone else."
      },
      {
        "name": "Domain Spell: Charm Person",
        "description": "1st Level: You attempt to charm a humanoid you can see within 30 feet. It must make a Wisdom saving throw, and does so with advantage if you or your companions are fighting it.\nIf it fails, it is charmed by you for 1 hour or until you or your companions do anything harmful to it. The charmed creature regards you as a friendly acquaintance.\nWhen the spell ends, the creature knows it was charmed by you."
      },
      {
        "name": "Domain Spell: Disguise Self",
        "description": "1st Level: You make yourself, including your clothing, armour, weapons, and other belongings, look different for 1 hour or until you use your action to dismiss the spell.\nYou can seem 1 foot shorter or taller and can appear thin, fat, or in between, but you must keep the same basic arrangement of limbs.\nThe changes fail to hold up to physical inspection: anyone who touches an illusory hat feels only your head.\nTo discern that you are disguised, a creature can use its action to inspect your appearance and must succeed on an Intelligence (Investigation) check against your spell save DC."
      }
    ]
  },
  // cleric - war
  {
    "name": "War",
    "description": "The War domain belongs to gods of battle, whether they prize honour, conquest or simple courage. Their clerics fight at the front, and treat a well-placed blow as a kind of prayer.",
    "starting_proficiencies": [
      "Heavy Armour",
      "Martial Weapons"
    ],
    "traits": [
      {
        "name": "War Priest",
        "description": "When you take the Attack action, you can make one extra weapon attack as a bonus action.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."
      },
      {
        "name": "Domain Spell: Divine Favour",
        "description": "1st Level: Your prayer empowers you with divine radiance. For up to 1 minute while you concentrate, your weapon attacks deal an extra 1d4 radiant damage on a hit."
      },
      {
        "name": "Domain Spell: Shield Of Faith",
        "description": "1st Level: A shimmering field appears and surrounds a creature of your choice within 60 feet, granting it a +2 bonus to AC for up to 10 minutes while you concentrate."
      }
    ]
  },
  // warlock - the archfey
  {
    "name": "The Archfey",
    "description": "Your patron is one of the great lords or ladies of the fey: ancient, beautiful and very easily bored. Its wishes may be generous, petty or impossible to follow, often all in the same afternoon.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Fey Presence",
        "description": "As an action, you let your patron's glamour show. Every creature in a 10-foot cube that starts at you makes a Wisdom saving throw against your spell save DC.\nThose that fail are either charmed or frightened by you, as you choose, until your next turn ends.\nYou get this back after a short or long rest."
      },
      {
        "name": "Patron Spell: Faerie Fire",
        "description": "1st Level: Each object in a 20-foot cube within 60 feet is outlined in blue, green, or violet light (your choice). Any creature in the area is also outlined in light if it fails a Dexterity saving throw.\nFor up to 1 minute while you concentrate, objects and affected creatures shed dim light in a 10-foot radius.\nAny attack roll against an affected creature or object has advantage if the attacker can see it, and it can't benefit from being invisible."
      },
      {
        "name": "Patron Spell: Sleep",
        "description": "1st Level: This spell sends creatures into a magical slumber for 1 minute.\nRoll 5d8; the total is how many hit points of creatures this spell can affect. Creatures within 20 feet of a point you choose within 90 feet are affected in ascending order of their current hit points, ignoring unconscious creatures. Subtract each creature's hit points from the total before moving on to the next. A creature's hit points must be equal to or less than the remaining total for it to be affected.\nEach creature affected falls unconscious until:\n* The spell ends\n* The sleeper takes damage\n* Someone uses an action to shake or slap the sleeper awake\nUndead and creatures immune to being charmed aren't affected."
      }
    ]
  },
  // warlock - the fiend
  {
    "name": "The Fiend",
    "description": "Your patron is a powerful devil or demon from the lower planes. It wants ruin and corruption, whatever it tells you, and you may be working against it even as you use its gifts.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Dark One's Blessing",
        "description": "When you reduce a hostile creature to 0 hit points, you gain temporary hit points equal to your Charisma modifier + 1 (minimum of 1)."
      },
      {
        "name": "Patron Spell: Burning Hands",
        "description": "1st Level: As you hold your hands with thumbs touching and fingers spread, a thin sheet of flames shoots forth from your outstretched fingertips. Each creature in a 15-foot cone must make a Dexterity saving throw.\nA creature takes 3d6 fire damage on a failed save, or half as much damage on a successful one.\nThe fire ignites any flammable objects in the area that aren't being worn or carried."
      },
      {
        "name": "Patron Spell: Command",
        "description": "1st Level: You speak a one-word command to a creature you can see within 60 feet. The target must succeed on a Wisdom saving throw or follow the command on its next turn.\nThe spell has no effect if:\n* The target is undead\n* It doesn't understand your language\n* Your command is directly harmful to it\nThe DM determines how the target behaves. If the target can't follow your command, the spell ends."
      }
    ]
  },
  // warlock - the great old one
  {
    "name": "The Great Old One",
    "description": "Your patron is something vast and old from outside the world you know. It may not have noticed you. Even so, you have learned enough of its secrets to draw on its power, and it has left your mind a little changed.",
    "starting_proficiencies": [],
    "traits": [
      {
        "name": "Awakened Mind",
        "description": "You can speak directly into the mind of any creature you can see within 30 feet. You need no language in common, as long as it understands at least one."
      },
      {
        "name": "Patron Spell: Dissonant Whispers",
        "description": "1st Level: Only one creature, which you choose within 60 feet, hears your maddening whisper. It makes a Wisdom saving throw:\n* If it fails, it takes 3d6 psychic damage and must spend its reaction, if it has one, fleeing from you at full speed by any safe route\n* If it passes, it takes half the damage and stays put\nDeafened creatures always pass."
      },
      {
        "name": "Patron Spell: Hideous Laughter",
        "description": "1st Level: A creature of your choice that you can see within 30 feet perceives everything as hilariously funny and falls into fits of laughter. The target must succeed on a Wisdom saving throw or fall prone, becoming incapacitated and unable to stand up for up to 1 minute while you concentrate.\nA creature with an Intelligence score of 4 or less isn't affected.\nAt the end of each of its turns, and each time it takes damage, the target can make another Wisdom saving throw, with advantage if it's triggered by damage. On a success, the spell ends."
      }
    ]
  },
  // These are chosen after level 1, so all their traits are in advancement.js.
  // artificer - alchemist
  {
    "name": "Alchemist",
    "description": "Alchemists believe there is very little that the right mixture can't fix. Their bottles heal, burn, lift people off the ground and occasionally do something nobody planned for.",
    "starting_proficiencies": [],
    "traits": []
  },
  // barbarian - berserker
  {
    "name": "Berserker",
    "description": "Berserkers follow their rage as far as it will go. In the thick of a fight they stop counting wounds or weighing risks, and there is a grim sort of joy in it.",
    "starting_proficiencies": [],
    "traits": []
  },
  // bard - lore
  {
    "name": "Lore",
    "description": "Bards of the College of Lore collect knowledge wherever it hides, from scholarly books to tavern gossip. They use what they learn to charm a crowd, and to take the powerful down a peg.",
    "starting_proficiencies": [],
    "traits": []
  },
  // chef - head chef
  {
    "name": "Head Chef",
    "description": "Head Chefs run a battle the way they run a kitchen: loudly, precisely and with everyone where they should be. Their friends hit harder for it, and nobody goes hungry.",
    "starting_proficiencies": [],
    "traits": []
  },
  // chef - war chef
  {
    "name": "War Chef",
    "description": "War Chefs see little difference between a kitchen and a battlefield. They carry a carving knife the size of a greatsword, and they know exactly where to cut.",
    "starting_proficiencies": [],
    "traits": []
  },
  // druid - land
  {
    "name": "Land",
    "description": "Druids of the Circle of the Land keep old knowledge and rites, passed on by word of mouth. Their magic is shaped by the place where they first learned to listen.",
    "starting_proficiencies": [],
    "traits": []
  },
  // fighter - champion
  {
    "name": "Champion",
    "description": "Champions put everything into raw strength and skill, trained until both are close to perfect. There is nothing fancy about how they fight, and nothing easy about stopping it.",
    "starting_proficiencies": [],
    "traits": []
  },
  // monk - open hand
  {
    "name": "Open Hand",
    "description": "Monks of the Way of the Open Hand are masters of fighting without weapons. They learn to push, trip and unsettle an opponent, and to turn the same energy to healing themselves.",
    "starting_proficiencies": [],
    "traits": []
  },
  // paladin - devotion
  {
    "name": "Devotion",
    "description": "The Oath of Devotion holds a paladin to honesty, courage, compassion, honour and duty. Those who swear it try to be the knight in the old stories, and hold themselves to it when nobody is looking.",
    "starting_proficiencies": [],
    "traits": []
  },
  // ranger - hunter
  {
    "name": "Hunter",
    "description": "Hunters stand between ordinary people and the things that would eat them. They study how each threat fights, and learn the answer to it.",
    "starting_proficiencies": [],
    "traits": []
  },
  // rogue - thief
  {
    "name": "Thief",
    "description": "Thieves have practised every larcenous art there is, from cutting purses to climbing walls. Many prefer to be called treasure seekers, explorers or investigators.",
    "starting_proficiencies": [],
    "traits": []
  },
  // wizard - evocation
  {
    "name": "Evocation",
    "description": "Evokers study magic that makes raw power out of nothing: bitter cold, searing flame and crackling lightning. The careful ones learn to leave their friends standing.",
    "starting_proficiencies": [],
    "traits": []
  },
  // The rest, from other books.
  ...all.map((entry) => ({
    name: entry.name,
    description: entry.description,
    starting_proficiencies: entry.proficiencies ?? [],
    tool_proficiencies: entry.tools ?? [],
    traits: [...(entry.traits ?? []), ...spellTraits(entry)],
  })),
];
