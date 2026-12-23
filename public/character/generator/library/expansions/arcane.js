// Artificer, bard, sorcerer, warlock and wizard subclasses. See index.js for what each part means.
import { by, proficiency, extraAttack, extraAttackAt, feature } from '../steps.js';

// The spell a divine soul knows, by where their power comes from.
const AFFINITIES = {
  'Good (Cure Wounds)': 'Cure Wounds',
  'Evil (Inflict Wounds)': 'Inflict Wounds',
  'Law (Bless)': 'Bless',
  'Chaos (Bane)': 'Bane',
  'Neutrality (Protection from Evil and Good)': 'Protection from Evil and Good',
};

const inspirationDie = (level) => by(level, [[1, 6], [5, 8], [10, 10], [15, 12]]);

export default {
  Artificer: {
    // Tasha's Cauldron of Everything
    'Armourer': {
      description: "Armourers treat a suit of armour as a second skin, and then keep improving it. By the time they have finished, it is hard to say where the metal stops.",
      spells: ['Magic Missile', 'Thunderwave', 'Mirror Image', 'Shatter', 'Hypnotic Pattern', 'Lightning Bolt', 'Fire Shield', 'Greater Invisibility', 'Passwall', 'Wall of Force'],
      features: [
        feature(3, 'Tools Of The Trade', "You are proficient with heavy armour and smith's tools, which are already included on this sheet.", { proficiencies: ['Heavy Armour'], tools: ['Smiths tools'] }),
        feature(3, 'Arcane Armour', "As an action, you can turn armour you wear into arcane armour. You ignore its Strength requirement, can use it as a focus and can put it on or take it off as an action. It can't be removed against your will."),
        feature(3, 'Armour Model', ({ level }) => `Your arcane armour is one of two models, which you can change after a short or long rest. Its weapons can use Intelligence:\n* Guardian: gauntlets that deal 1d8 thunder damage and give the target disadvantage on attacks against others, and a bonus action that gives ${level} temporary hit points, as many times as your proficiency bonus between long rests\n* Infiltrator: a launcher with a range of 90/300 feet that deals 1d6 lightning damage, plus 1d6 more once a turn, 5 feet more speed and advantage on Stealth checks`),
        extraAttack,
        feature(9, 'Armour Modifications', "You can infuse the chest, boots, helmet and weapon of your arcane armour as if they were separate items. You can also have two more infused items at once, if both are part of the armour."),
        feature(15, 'Perfected Armour', "Your arcane armour gains more, depending on its model:\n* Guardian: when a Huge or smaller creature ends its turn within 30 feet, use your reaction to pull it up to 30 feet closer unless it succeeds on a Strength save, and attack it if it ends within 5 feet\n* Infiltrator: a creature your launcher damages glows until your next turn starts, has disadvantage on attacks against you, and the next attack against it has advantage and deals an extra 1d6 lightning damage"),
      ],
    },
    'Artillerist': {
      description: "Artillerists make things that explode, on purpose. They like a clear line of sight, a sturdy tripod and friends who know to stand behind them.",
      spells: ['Shield', 'Thunderwave', 'Scorching Ray', 'Shatter', 'Fireball', 'Wind Wall', 'Ice Storm', 'Wall of Fire', 'Cone of Cold', 'Wall of Force'],
      features: [
        feature(3, 'Tool Proficiency', "You are proficient with woodcarver's tools, which are already included on this sheet.", { tools: ['Woodcarvers tools'] }),
        feature(3, 'Eldritch Cannon', ({ level }) => `As an action, you make a Small or Tiny cannon within 5 feet that lasts an hour, with AC 18 and ${5 * level} hit points. You can use a bonus action to fire it if you are within 60 feet:\n* Flamethrower: ${level >= 9 ? 3 : 2}d8 fire damage in a 15-foot cone, halved by a Dexterity save\n* Force Ballista: a ranged spell attack within 120 feet for ${level >= 9 ? 3 : 2}d8 force damage that pushes 5 feet\n* Protector: 1d8 + your Intelligence modifier temporary hit points to creatures of your choice within 10 feet\nYou can do this once between long rests, and again for a spell slot.`),
        feature(5, 'Arcane Firearm', "After a long rest, you can carve a wand, staff or rod into a firearm. When you cast an artificer spell through it, you add 1d8 to one of the spell's damage rolls."),
        feature(9, 'Explosive Cannon', "Your cannon's damage rolls are 1d8 higher. As an action, you can blow it up from within 60 feet: each creature within 20 feet of it takes 3d8 force damage, halved by a Dexterity save."),
        feature(15, 'Fortified Position', "You can have two cannons at once, make both with one action and fire both with one bonus action. You and your allies have half cover within 10 feet of either."),
      ],
    },
    'Battle Smith': {
      description: "Battle Smiths keep soldiers standing, and mend them when they fall. A loyal metal companion goes with them, and it is a better listener than most people.",
      spells: ['Heroism', 'Shield', 'Branding Smite', 'Warding Bond', 'Aura of Vitality', 'Conjure Barrage', 'Aura of Purity', 'Fire Shield', 'Banishing Smite', 'Mass Cure Wounds'],
      features: [
        feature(3, 'Battle Ready', "You are proficient with martial weapons and smith's tools, which are already included on this sheet.\nWhen you attack with a magic weapon, you can use Intelligence for the attack and damage rolls.", { proficiencies: ['Martial Weapons'], tools: ['Smiths tools'] }),
        feature(3, 'Steel Defender', ({ level }) => `You have built a metal companion. It has ${2 + 5 * level} hit points plus your Intelligence modifier, acts after you and only Dodges unless you use a bonus action to command it.\nIt can use its reaction to give disadvantage on an attack against someone else within 5 feet of it. You can make a new one after a long rest.`),
        extraAttack,
        feature(9, 'Arcane Jolt', ({ level }) => `Once a turn, when you hit with a magic weapon or your steel defender hits, you can do one of these:\n* Deal the target an extra ${level >= 15 ? 4 : 2}d6 force damage\n* Restore ${level >= 15 ? 4 : 2}d6 hit points to a creature or object within 30 feet of it\nYou have as many uses as your Intelligence modifier (at least one), and they return after a long rest.`),
        feature(15, 'Improved Defender', "Your Arcane Jolt is stronger. Your steel defender has 2 more AC, and when it uses its reaction to defend someone, the attacker takes 1d4 + your Intelligence modifier force damage."),
      ],
    },
  },

  Bard: {
    // Xanathar's Guide to Everything
    'Glamour': {
      description: "Bards of the College of Glamour learned their craft in the Feywild, or from someone who did. Their performances are lovely, and people come away a little less sure of themselves.",
      features: [
        feature(3, 'Mantle Of Inspiration', ({ level }) => `As a bonus action, spend a use of Bardic Inspiration to give ${by(level, [[3, 5], [5, 8], [10, 11], [15, 14]])} temporary hit points to creatures within 60 feet, as many as your Charisma modifier (at least one). Each can use its reaction to move up to its speed at once without provoking opportunity attacks.`),
        feature(3, 'Enthralling Performance', "After performing for at least 1 minute, choose humanoids within 60 feet who watched, as many as your Charisma modifier (at least one). Each makes a Wisdom saving throw or is charmed by you for an hour, and speaks up for you to others.\nYou must finish a short or long rest before you can do so again."),
        feature(6, 'Mantle Of Majesty', "As a bonus action, you cast command without a slot, and can do so again as a bonus action on each turn for 1 minute while you concentrate. Creatures charmed by you fail the save automatically.\nYou must finish a long rest before you can do so again."),
        feature(14, 'Unbreakable Majesty', "As a bonus action, for 1 minute the first creature to attack you on each turn makes a Charisma saving throw. If it fails, it must choose another target or miss. If it succeeds, it has disadvantage on saves against your spells on your next turn.\nYou must finish a short or long rest before you can do so again."),
      ],
    },
    'Swords': {
      description: "Bards of the College of Swords juggle knives, swallow blades and stage thrilling duels. The act is real enough that they can manage without the stage.",
      features: [
        feature(3, 'Blade Training', "You are proficient with medium armour and scimitars, which are already included on this sheet. You can use a weapon you are proficient with as a focus for your bard spells.", { proficiencies: ['Medium Armour', 'Scimitars'] }),
        feature(3, 'Bladework', "You have a fighting style. The weapons on this sheet already include any bonus from it.", { pool: 'swordsStyles', at: [3] }),
        feature(3, 'Blade Flourish', ({ level }) => `When you take the Attack action, your speed increases by 10 feet that turn. Once a turn when you hit with a weapon, you can spend a use of Bardic Inspiration, a d${inspirationDie(level)}, to deal that much extra damage and do one of these:\n* Defensive Flourish: add the roll to your AC until your next turn starts\n* Slashing Flourish: deal the roll in damage to any other creatures of your choice within 5 feet\n* Mobile Flourish: push the target 5 feet plus the roll, then use your reaction to follow it${level >= 14 ? '\nYou can roll a d6 instead of spending a use.' : ''}`),
        extraAttackAt(6),
        feature(14, "Master's Flourish", "When you use a Blade Flourish, you can roll a d6 instead of spending a use of Bardic Inspiration."),
      ],
    },
    'Whispers': {
      description: "Bards of the College of Whispers look like any others, which is the idea. They collect secrets, spread fears and leave a court in ruins without anyone knowing they were there.",
      features: [
        feature(3, 'Psychic Blades', ({ level }) => `Once a round when you hit a creature with a weapon, you can spend a use of Bardic Inspiration to deal it an extra ${by(level, [[3, 2], [5, 3], [10, 5], [15, 8]])}d6 psychic damage.`),
        feature(3, 'Words Of Terror', "After talking alone with a humanoid for a minute, you can make it save against Wisdom or be frightened of you, or of someone else you choose, for an hour. If it succeeds, it has no idea you tried.\nYou must finish a short or long rest before you can do so again."),
        feature(6, 'Mantle Of Whispers', "When a humanoid dies within 30 feet, you can use your reaction to catch its shadow. As an action, you can wear it for an hour, looking like that person and knowing what they would tell a casual acquaintance. You have a +5 bonus to Deception checks to keep it up.\nYou must finish a short or long rest before you can catch another."),
        feature(14, 'Shadow Lore', "As an action, you whisper to a creature within 30 feet that shares a language with you. If it fails a Wisdom saving throw, it is charmed for 8 hours, believing you know its darkest secret, and does you favours to keep it quiet.\nYou must finish a long rest before you can do so again."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Creation': {
      description: "Bards of the College of Creation believe the world was sung into being, and that the song is still going. They hum along, and things appear.",
      features: [
        feature(3, 'Mote Of Potential', "When you give someone Bardic Inspiration, a small mote follows them until they use the die. What happens then depends on the roll they add it to:\n* Ability check: they roll the die twice and choose which to use\n* Attack roll: the mote bursts, and creatures within 5 feet of the target take thunder damage equal to the die unless they succeed on a Constitution save\n* Saving throw: they gain temporary hit points equal to the die + your Charisma modifier"),
        feature(3, 'Performance Of Creation', ({ level }) => `As an action, you create a nonmagical item within 10 feet that lasts ${proficiency(level)} hours. It can be up to ${by(level, [[3, 'Medium'], [6, 'Large'], [14, 'Huge']])}${level >= 14 ? '' : `, and worth up to ${20 * level} gp`}.\nYou can do this once between long rests, and again for a spell slot of 2nd level or higher.`),
        feature(6, 'Animating Performance', ({ level }) => `As an action, you bring a Large or smaller nonmagical item within 30 feet to life for an hour. It has ${10 + 5 * level} hit points, acts after you and only Dodges unless you use a bonus action to command it, which can be the same one you use for Bardic Inspiration.\nYou can do this once between long rests, and again for a spell slot of 3rd level or higher.`),
        feature(14, 'Creative Crescendo', "Your Performance Of Creation can make several items at once, as many as your Charisma modifier (at least two). Only one can be of the largest size, and the rest must be Small or Tiny. There is no limit to their value."),
      ],
    },
    'Eloquence': {
      description: "Bards of the College of Eloquence can win any argument, including ones they don't agree with. They speak carefully, and what they say tends to stick.",
      features: [
        feature(3, 'Silver Tongue', "When you make a Persuasion or Deception check, a d20 roll of 9 or lower counts as a 10."),
        feature(3, 'Unsettling Words', "As a bonus action, spend a use of Bardic Inspiration on a creature within 60 feet. It subtracts the die from the next saving throw it makes before your next turn starts."),
        feature(6, 'Unfailing Inspiration', "When someone adds your Bardic Inspiration die to a roll and still fails, they keep the die."),
        feature(6, 'Universal Speech', "As an action, choose creatures within 60 feet, as many as your Charisma modifier (at least one). They understand you for an hour, whatever languages they know.\nYou can do this once between long rests, and again for a spell slot."),
        feature(14, 'Infectious Inspiration', "When a creature within 60 feet succeeds on a roll using your Bardic Inspiration, you can use your reaction to give a different creature within 60 feet a die without spending a use.\nYou have as many uses as your Charisma modifier (at least one), and they return after a long rest."),
      ],
    },
  },

  Sorcerer: {
    // Xanathar's Guide to Everything
    'Divine Soul': {
      description: "Your magic comes from something holy. There may be an angel in the family, or a god may have taken an interest on the day you were born, and priests are never quite sure what to do with you.",
      lists: 'Cleric',
      traits: [
        { name: 'Divine Magic', description: "When you learn a sorcerer spell or cantrip, it can also come from the cleric list. You also know one spell from your tie to the divine, on top of the usual number.", choose_spells: { count: 1, label: 'Divine tie', options: AFFINITIES } },
        { name: 'Favoured By The Gods', description: "When you fail a saving throw or miss with an attack, you can add 2d4 to the roll, which might change the result.\nYou must finish a short or long rest before you can do so again." },
      ],
      features: [
        feature(6, 'Empowered Healing', "Once a turn, when you or an ally within 5 feet rolls dice to restore hit points with a spell, you can spend 1 sorcery point to reroll any of those dice."),
        feature(14, 'Otherworldly Wings', "As a bonus action, you can grow or dismiss spectral wings, which give you a flying speed of 30 feet. They vanish if you are incapacitated."),
        feature(18, 'Unearthly Recovery', "As a bonus action when you have less than half your hit points left, you regain half your hit point maximum.\nYou must finish a long rest before you can do so again."),
      ],
    },
    'Shadow Magic': {
      description: "Your magic comes from the Shadowfell, the grey echo of the world. You may have been born near it, or died for a moment and come back with something extra.",
      gives: [[3, 'Darkness']],
      traits: [
        { name: 'Eyes Of The Dark', description: "You have darkvision out to 120 feet." },
        { name: 'Strength Of The Grave', description: "When damage reduces you to 0 hit points, you can make a Charisma saving throw (DC 5 + the damage) to drop to 1 instead. This doesn't work against radiant damage or a critical hit.\nOnce you succeed, you must finish a long rest before you can do so again." },
      ],
      features: [
        feature(3, 'Shadowed Sight', "You know the darkness spell, on top of the usual number. If you cast it with 2 sorcery points instead of a slot, you can see through it."),
        feature(6, 'Hound Of Ill Omen', ({ level }) => `As a bonus action, spend 3 sorcery points to set a shadowy hound on a creature within 120 feet. It has a dire wolf's statistics with ${Math.floor(level / 2)} temporary hit points, always knows where its target is and only attacks it. While it is within 5 feet of the target, the target has disadvantage on saves against your spells.`),
        feature(14, 'Shadow Walk', "While you are in dim light or darkness, you can use a bonus action to teleport up to 120 feet to another space in dim light or darkness that you can see."),
        feature(18, 'Umbral Form', "As a bonus action, spend 6 sorcery points to become a shadow for 1 minute. You have resistance to all damage except force and radiant, and can move through creatures and objects. You take 5 force damage if you end your turn inside an object."),
      ],
    },
    'Storm Sorcery': {
      description: "Your magic comes from the sky. Your family may have made a bargain with an air elemental, or you may have been born in the middle of a gale that hasn't really stopped.",
      traits: [
        { name: 'Wind Speaker', description: "You can speak, read and write Primordial, which lets you understand its dialects: Aquan, Auran, Ignan and Terran. Add it to your languages by hand." },
        { name: 'Tempestuous Magic', description: "Just before or after you cast a spell of 1st level or higher, you can use a bonus action to fly up to 10 feet without provoking opportunity attacks." },
      ],
      features: [
        feature(6, 'Heart Of The Storm', ({ level }) => `You have ${level >= 18 ? 'immunity' : 'resistance'} to lightning and thunder damage. When you start casting a spell of 1st level or higher that deals either, creatures of your choice within 10 feet take ${Math.floor(level / 2)} lightning or thunder damage.`),
        feature(6, 'Storm Guide', "You can stop rain falling within 20 feet of you as an action, or choose which way the wind blows within 100 feet as a bonus action."),
        feature(14, "Storm's Fury", ({ level }) => `When you are hit by a melee attack, you can use your reaction to deal the attacker ${level} lightning damage. It also makes a Strength saving throw or is pushed up to 20 feet away.`),
        feature(18, 'Wind Soul', "You are immune to lightning and thunder damage, and have a flying speed of 60 feet.\nAs an action, you can lower your own to 30 feet to give creatures within 30 feet, as many as 3 + your Charisma modifier, a flying speed of 30 feet for an hour. You must finish a short or long rest before you can share it again."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Aberrant Mind': {
      description: "Something from far outside the world has touched your mind and left part of itself behind. You hear what others think, and now and then something else answers.",
      gives: [
        [1, 'Mind Sliver'], [1, 'Arms of Hadar'], [1, 'Dissonant Whispers'], [3, 'Calm Emotions'], [3, 'Detect Thoughts'],
        [5, 'Hunger of Hadar'], [5, 'Sending'], [7, "Evard's Black Tentacles"], [7, 'Summon Aberration'],
        [9, "Rary's Telepathic Bond"], [9, 'Telekinesis'],
      ],
      traits: [
        { name: 'Psionic Spells', description: "You know extra spells, on top of the usual number. They are included in your spell list." },
        { name: 'Telepathic Speech', description: ({ level }) => `As a bonus action, choose a creature you can see within 30 feet. The two of you can speak by telepathy while within a number of miles equal to your Charisma modifier (at least one), if you share a language.\nIt lasts ${level > 1 ? `${level} minutes` : '1 minute'}, or until you choose someone else.` },
      ],
      features: [
        feature(6, 'Psionic Sorcery', "You can cast your Psionic Spells of 1st level or higher with sorcery points equal to the spell's level, instead of a slot. Done this way, they need no spoken words or gestures, and no materials unless they are used up."),
        feature(6, 'Psychic Defences', "You have resistance to psychic damage, and advantage on saves against being charmed or frightened."),
        feature(14, 'Revelation In Flesh', "As a bonus action, spend sorcery points to change your body for 10 minutes, gaining one of these for each point:\n* See invisible creatures within 60 feet\n* Fly at your walking speed, and hover\n* Swim at twice your walking speed, and breathe underwater\n* Squeeze through a gap an inch wide, and escape bonds or a grapple with 5 feet of movement"),
        feature(18, 'Warping Implosion', "As an action, you teleport up to 120 feet. Each creature within 30 feet of where you were makes a Strength saving throw, taking 3d10 force damage and being pulled towards that spot, or half and no pull if it succeeds.\nYou can do this once between long rests, and again for 5 sorcery points."),
      ],
    },
    'Clockwork Soul': {
      description: "Your magic comes from Mechanus, a plane of gears and perfect order. Things around you tend to run on time, and you may tick very faintly when it is quiet.",
      gives: [
        [1, 'Alarm'], [1, 'Protection from Evil and Good'], [3, 'Aid'], [3, 'Lesser Restoration'], [5, 'Dispel Magic'],
        [5, 'Protection from Energy'], [7, 'Freedom of Movement'], [7, 'Summon Construct'], [9, 'Greater Restoration'], [9, 'Wall of Force'],
      ],
      traits: [
        { name: 'Clockwork Magic', description: "You know extra spells, on top of the usual number. They are included in your spell list." },
        { name: 'Restore Balance', description: "When a creature within 60 feet is about to roll a d20 with advantage or disadvantage, you can use your reaction to cancel it.\nYou have as many uses as your proficiency bonus, and they return after a long rest." },
      ],
      features: [
        feature(6, 'Bastion Of Law', "As an action, spend 1 to 5 sorcery points to ward yourself or a creature within 30 feet with that many d8s. When it takes damage, it can spend any of the dice to reduce it by the total. The ward lasts until your next long rest or until you use this again."),
        feature(14, 'Trance Of Order', "As a bonus action, for 1 minute attacks against you can't have advantage, and a d20 roll of 9 or lower on your attacks, checks and saves counts as a 10.\nYou can do this once between long rests, and again for 5 sorcery points."),
        feature(18, 'Clockwork Cavalcade', "As an action, spirits of order fill a 30-foot cube that starts at you. They do all of these, then vanish:\n* Restore up to 100 hit points, divided as you like among creatures there\n* Repair any damaged objects entirely inside\n* End every spell of 6th level or lower on creatures and objects you choose\nYou can do this once between long rests, and again for 7 sorcery points."),
      ],
    },
  },

  Warlock: {
    // Sword Coast Adventurer's Guide
    'The Undying': {
      description: "Your patron has beaten death, and may have been mortal once. It has all the time in the world and shares a few of its secrets with you, though never the most important one.",
      spells: ['False Life', 'Ray of Sickness', 'Blindness/Deafness', 'Silence', 'Feign Death', 'Speak with Dead', 'Aura of Life', 'Death Ward', 'Contagion', 'Legend Lore'],
      gives: [[1, 'Spare the Dying']],
      traits: [
        { name: 'Among The Dead', description: "You know the spare the dying cantrip, and have advantage on saves against disease.\nAn undead that targets you directly makes a Wisdom saving throw against your spell save DC. If it fails, it must choose someone else or waste its attack. If it succeeds, or if you attack it, it ignores this for 24 hours." },
      ],
      features: [
        feature(6, 'Defy Death', "When you succeed on a death saving throw, or stabilise someone with spare the dying, you regain 1d8 + your Constitution modifier hit points (at least 1).\nYou must finish a long rest before you can do so again."),
        feature(10, 'Undying Nature', "You can hold your breath for as long as you like, and don't need food, water or sleep, though you still need rest. You age only 1 year for every 10, and can't be aged by magic."),
        feature(14, 'Indestructible Life', ({ level }) => `As a bonus action, you regain 1d8 + ${level} hit points. If you hold a severed part of your body in place as you do, it reattaches.\nYou must finish a short or long rest before you can do so again.`),
      ],
    },
    // Xanathar's Guide to Everything
    'The Celestial': {
      description: "Your patron is a being of the upper planes, such as an angel, a unicorn or a ki-rin. It wants light brought to dark places, and has decided that you will carry it.",
      spells: ['Cure Wounds', 'Guiding Bolt', 'Flaming Sphere', 'Lesser Restoration', 'Daylight', 'Revivify', 'Guardian of Faith', 'Wall of Fire', 'Flame Strike', 'Greater Restoration'],
      gives: [[1, 'Light'], [1, 'Sacred Flame']],
      traits: [
        { name: 'Bonus Cantrips', description: "You know the light and sacred flame cantrips, on top of the usual number. They are included in your spell list." },
        { name: 'Healing Light', description: ({ level }) => `You have a pool of ${level + 1} d6s, which returns after a long rest. As a bonus action, heal a creature within 60 feet by spending dice from it, and restoring the total.\nYou can spend as many at once as your Charisma modifier (at least one).` },
      ],
      features: [
        feature(6, 'Radiant Soul', "You have resistance to radiant damage. When you cast a spell that deals fire or radiant damage, you add your Charisma modifier to one of its damage rolls against one target."),
        feature(10, 'Celestial Resilience', ({ level }) => `After a short or long rest, you gain temporary hit points equal to ${level} + your Charisma modifier. Up to five creatures you choose each gain ${Math.floor(level / 2)} + your Charisma modifier.`),
        feature(14, 'Searing Vengeance', "When you would make a death saving throw at the start of your turn, you can spring up instead. You regain half your hit points, and each creature of your choice within 30 feet takes 2d8 + your Charisma modifier radiant damage and is blinded until the end of the turn.\nYou must finish a long rest before you can do so again."),
      ],
    },
    'The Hexblade': {
      description: "Your patron is a power from the Shadowfell that shows itself through weapons with minds of their own. You may have one, or it may have you.",
      proficiencies: ['Medium Armour', 'Shields', 'Martial Weapons'],
      spells: ['Shield', 'Wrathful Smite', 'Blur', 'Branding Smite', 'Blink', 'Elemental Weapon', 'Phantasmal Killer', 'Staggering Smite', 'Banishing Smite', 'Cone of Cold'],
      traits: [
        { name: "Hexblade's Curse", description: ({ level }) => `As a bonus action, you curse a creature within 30 feet for 1 minute. Against it, you add your proficiency bonus to damage rolls and score critical hits on a 19 or 20. If it dies, you regain ${level} + your Charisma modifier hit points (minimum of 1).\nYou must finish a short or long rest before you can do so again.` },
        { name: 'Hex Warrior', description: "You are proficient with medium armour, shields and martial weapons, which are already included on this sheet.\nAfter a long rest, touch a weapon that isn't two-handed. You can use Charisma for its attack and damage rolls until your next, which the weapons on this sheet leave out. This also works for any weapon from the Pact Of The Blade." },
      ],
      features: [
        feature(6, 'Accursed Spectre', ({ level }) => `When you kill a humanoid, you can raise its spirit as a spectre that obeys you until your next long rest. It has ${Math.floor(level / 2)} temporary hit points and adds your Charisma modifier to its attack rolls.\nYou must finish a long rest before you can do so again.`),
        feature(10, 'Armour Of Hexes', "When the target of your Hexblade's Curse hits you, you can use your reaction to roll a d6. On a 4 or higher, the attack misses."),
        feature(14, 'Master Of Hexes', "When the target of your Hexblade's Curse dies, you can move the curse to another creature within 30 feet instead of regaining hit points."),
      ],
    },
    // Tasha's Cauldron of Everything
    'The Fathomless': {
      description: "Your patron lives in the deepest water, or somewhere that only looks like it. It is old and slow and enormous, and you are one of the few small things it has noticed.",
      spells: ['Create or Destroy Water', 'Thunderwave', 'Gust of Wind', 'Silence', 'Lightning Bolt', 'Sleet Storm', 'Control Water', 'Summon Elemental', "Bigby's Hand", 'Cone of Cold'],
      gives: [[10, "Evard's Black Tentacles"]],
      traits: [
        { name: 'Tentacle Of The Deeps', description: ({ level }) => `As a bonus action, you summon a tentacle within 60 feet for 1 minute and make a melee spell attack with it against a creature within 10 feet of it. A hit deals ${level >= 10 ? 2 : 1}d8 cold damage and slows the target by 10 feet until your next turn starts. On later turns, a bonus action moves it 30 feet and attacks again.\nYou have as many uses as your proficiency bonus, and they return after a long rest.` },
        { name: 'Gift Of The Sea', description: "You have a swimming speed of 40 feet, and can breathe underwater." },
      ],
      features: [
        feature(6, 'Oceanic Soul', "You have resistance to cold damage. While you are underwater, you and any other creature there can understand each other's speech."),
        feature(6, 'Guardian Coil', ({ level }) => `When you or a creature takes damage within 10 feet of your tentacle, you can use your reaction to reduce it by ${level >= 10 ? 2 : 1}d8.`),
        feature(10, 'Grasping Tentacles', ({ level }) => `You know Evard's black tentacles, on top of the usual number, and can cast it once between long rests without a slot.\nWhen you cast it, you gain ${level} temporary hit points, and damage can't break your concentration on it.`),
        feature(14, 'Fathomless Plunge', "As an action, you teleport yourself and up to five willing creatures within 30 feet to a body of water you have seen, up to 1 mile away. You arrive in it or within 30 feet of it.\nYou must finish a short or long rest before you can do so again."),
      ],
    },
    'The Genie': {
      description: "Your patron is a noble genie: proud, wealthy and used to being served. You have a small vessel that links you to it, with more room inside than you would expect.",
      spells: ['Detect Evil and Good', 'Phantasmal Force', 'Create Food and Water', 'Phantasmal Killer', 'Creation'],
      kinds: {
        'Dao': ['Sanctuary', 'Spike Growth', 'Meld into Stone', 'Stone Shape', 'Wall of Stone'],
        'Djinni': ['Thunderwave', 'Gust of Wind', 'Wind Wall', 'Greater Invisibility', 'Seeming'],
        'Efreeti': ['Burning Hands', 'Scorching Ray', 'Fireball', 'Fire Shield', 'Flame Strike'],
        'Marid': ['Fog Cloud', 'Blur', 'Sleet Storm', 'Control Water', 'Cone of Cold'],
      },
      traits: [
        { name: 'Genie Patron', pool: 'genies', at: [1], description: "Your patron is one kind of genie, which decides some of your patron spells and the damage your vessel lets you deal." },
        { name: "Genie's Vessel", description: "You have a Tiny object, such as a lamp or ring, that you can use as a focus. It has two powers:\n* Bottled Respite: as an action, enter the vessel for up to twice your proficiency bonus in hours, once between long rests\n* Genie's Wrath: once on each of your turns when you hit with an attack roll, deal extra damage equal to your proficiency bonus" },
      ],
      features: [
        feature(6, 'Elemental Gift', "You have resistance to the damage type of your Genie's Wrath.\nAs a bonus action, you have a flying speed of 30 feet for 10 minutes and can hover. You have as many uses as your proficiency bonus, and they return after a long rest."),
        feature(10, 'Sanctuary Vessel', "When you enter your vessel, you can bring up to five willing creatures within 30 feet. Anyone who stays inside for at least 10 minutes gains the benefits of a short rest, and adds your proficiency bonus to any hit points regained from Hit Dice."),
        feature(14, 'Limited Wish', "As an action, you ask your patron for the effect of any spell of 6th level or lower that takes 1 action to cast. You need none of its components.\nYou must finish 1d4 long rests before you can do so again."),
      ],
    },
  },

  Wizard: {
    // Xanathar's Guide to Everything
    'War Magic': {
      description: "War mages study magic for the battlefield, where a spell has to work first time. They mix attack and defence, and think several moves ahead of whoever is throwing things at them.",
      features: [
        feature(2, 'Arcane Deflection', "When you are hit by an attack or fail a saving throw, you can use your reaction to add 2 to your AC against that attack or 4 to that save. You can then only cast cantrips until the end of your next turn."),
        feature(2, 'Tactical Wit', "You add your Intelligence modifier to initiative rolls. The initiative on this sheet already includes it."),
        feature(6, 'Power Surge', ({ level }) => `You can store power surges, as many as your Intelligence modifier (at least one). You have one after a long rest, and gain another when you end a spell with dispel magic or counterspell, or finish a short rest with none.\nOnce a turn when you damage something with a wizard spell, spend one to deal it ${Math.floor(level / 2)} extra force damage.`),
        feature(10, 'Durable Magic', "While you concentrate on a spell, you have a +2 bonus to AC and all saving throws."),
        feature(14, 'Deflecting Shroud', ({ level }) => `When you use Arcane Deflection, up to three creatures of your choice within 60 feet each take ${Math.floor(level / 2)} force damage.`),
      ],
    },
    // Tasha's Cauldron of Everything
    'Bladesinging': {
      description: "Bladesingers weave swordplay, magic and dance into one art, first practised by elves. It looks graceful, and is much more dangerous than it looks.",
      features: [
        feature(2, 'Training In War And Song', "You are proficient with light armour and in Performance, which are already included on this sheet. You are also proficient with one kind of one-handed melee weapon, which you can add by hand.", { proficiencies: ['Light Armour'], skills: ['Performance'] }),
        feature(2, 'Bladesong', ({ level }) => `As a bonus action, for 1 minute:\n* You add your Intelligence modifier (minimum of +1) to your AC and to saves to keep concentration\n* Your walking speed increases by 10 feet\n* You have advantage on Acrobatics checks\nIt ends if you put on medium or heavy armour or a shield, or attack with two hands. You can do this ${proficiency(level)} times between long rests.`),
        feature(6, 'Extra Attack', "You can attack twice, instead of once, whenever you take the Attack action on your turn. You can cast a cantrip in place of one of the attacks."),
        feature(10, 'Song Of Defence', "During your Bladesong, when you take damage you can use your reaction and a spell slot to reduce it by 5 for each level of the slot."),
        feature(14, 'Song Of Victory', "During your Bladesong, you add your Intelligence modifier (minimum of +1) to the damage of your melee weapon attacks."),
      ],
    },
    'Order Of Scribes': {
      description: "Wizards of the Order of Scribes love books, and have written so much magic into one of theirs that it has woken up. It is good company, and very particular about page corners.",
      features: [
        feature(2, 'Wizardly Quill', "As a bonus action, you create a magic quill that needs no ink. With it, copying a spell into your spellbook takes only 2 minutes for each level of the spell, and you can rub out anything you write."),
        feature(2, 'Awakened Spellbook', "While you hold your spellbook, you can use it as a focus, and:\n* When you cast a wizard spell with a slot, you can swap its damage type for one from another spell in the book of the same level as the slot\n* Once between long rests, you can cast a wizard ritual in its normal casting time instead of 10 minutes longer"),
        feature(6, 'Manifest Mind', ({ level }) => `As a bonus action, you call up your spellbook's mind as a Tiny, glowing spectral object within 60 feet. You can see and hear through it, and move it 30 feet as a bonus action.\n${proficiency(level)} times between long rests, you can cast a wizard spell as if from its space. You can call it up once between long rests, and again for a spell slot.`),
        feature(10, 'Master Scrivener', "After a long rest, you can write out a 1st or 2nd-level spell from your spellbook as a scroll, which casts it one level higher and only works for you. Crafting other spell scrolls takes you half the time and gold."),
        feature(14, 'One With The Word', "While you carry your spellbook, you have advantage on Arcana checks.\nIf you take damage while your book's mind is present, you can use your reaction to prevent it all by dismissing the mind. Roll 3d6: spells in your book with levels adding up to that vanish from it for 1d6 long rests. You must finish a long rest before you can do so again."),
      ],
    },
  },
};
