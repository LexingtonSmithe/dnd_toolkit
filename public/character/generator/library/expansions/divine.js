// Cleric and paladin subclasses. See index.js for what each part means.
import { by, strike, potentSpellcasting, feature } from '../steps.js';

export default {
  Cleric: {
    // Sword Coast Adventurer's Guide
    'Arcana': {
      description: "The Arcana domain belongs to gods of magic. Their clerics treat spellcraft as a holy thing, study it as closely as any wizard and guard it from those who would misuse it.",
      spells: ['Detect Magic', 'Magic Missile', 'Magic Weapon', "Nystul's Magic Aura", 'Dispel Magic', 'Magic Circle', 'Arcane Eye', "Leomund's Secret Chest", 'Planar Binding', 'Teleportation Circle'],
      traits: [
        { name: 'Arcane Initiate', skills: ['Arcana'], choose_spells: { count: 2, label: 'Cantrip', cantrips_of: 'Wizard' }, description: "You are proficient in Arcana, and know two wizard cantrips that count as cleric cantrips for you. All of these are already included on this sheet." },
      ],
      features: [
        feature(2, 'Channel Divinity: Arcane Abjuration', ({ level }) => `As an action, you present your holy symbol to a celestial, elemental, fey or fiend within 30 feet. If it fails a Wisdom saving throw, it is turned for 1 minute or until it takes damage.${level >= 5 ? `\nIf it is on a plane that isn't its own, it is also banished for a minute when its challenge rating is ${by(level, [[5, '1/2'], [8, '1'], [11, '2'], [14, '3'], [17, '4']])} or lower.` : ''}`),
        feature(6, 'Spell Breaker', "When you restore hit points to an ally with a spell of 1st level or higher, you can also end one spell on them. Its level can't be higher than the slot you used."),
        potentSpellcasting,
        feature(17, 'Arcane Mastery', "Choose four wizard spells, one each of 6th, 7th, 8th and 9th level. They become domain spells, so they are always prepared and count as cleric spells.\nThey aren't in the spell list on this sheet, so add them by hand."),
      ],
    },
    // Xanathar's Guide to Everything
    'Forge': {
      description: "The Forge domain belongs to gods of craft and invention. Their clerics find holiness in honest work and hot metal, and would rather make something useful than preach about it.",
      proficiencies: ['Heavy Armour'],
      tools: ['Smiths tools'],
      spells: ['Identify', 'Searing Smite', 'Heat Metal', 'Magic Weapon', 'Elemental Weapon', 'Protection from Energy', 'Fabricate', 'Wall of Fire', 'Animate Objects', 'Creation'],
      traits: [
        { name: 'Blessing Of The Forge', description: "After a long rest, you can touch a nonmagical weapon or suit of armour to make it magical until your next long rest. Armour adds 1 to AC, and a weapon adds 1 to its attack and damage rolls." },
      ],
      features: [
        feature(2, "Channel Divinity: Artisan's Blessing", "In an hour-long ritual, which can be part of a short rest, you make a nonmagical item that includes some metal. It can be worth up to 100 gp, and uses up metal or coins of the same value."),
        feature(6, 'Soul Of The Forge', ({ level }) => `You ${level >= 17 ? 'are immune' : 'have resistance'} to fire damage. While you wear heavy armour you have a +1 bonus to AC, which the AC on this sheet already includes.`),
        strike('fire'),
        feature(17, 'Saint Of Forge And Fire', "While you wear heavy armour, you have resistance to bludgeoning, piercing and slashing damage from nonmagical attacks."),
      ],
    },
    'Grave': {
      description: "The Grave domain belongs to gods who watch the line between life and death. Their clerics ease the dying, hold back a death that comes too soon and put the restless back in the ground.",
      spells: ['Bane', 'False Life', 'Gentle Repose', 'Ray of Enfeeblement', 'Revivify', 'Vampiric Touch', 'Blight', 'Death Ward', 'Antilife Shell', 'Raise Dead'],
      gives: [[1, 'Spare the Dying']],
      traits: [
        { name: 'Circle Of Mortality', description: "When you use a spell to heal a creature at 0 hit points, each die counts as its highest number.\nYou know the spare the dying cantrip. You can cast it as a bonus action, with a range of 30 feet." },
        { name: 'Eyes Of The Grave', description: "As an action, you sense where any undead are within 60 feet until the end of your next turn, unless they are behind total cover or hidden from divination.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest." },
      ],
      features: [
        feature(2, 'Channel Divinity: Path To The Grave', "As an action, you curse a creature within 30 feet until the end of your next turn. The next attack to hit it from you or an ally deals double damage, as it is vulnerable to all of it, and ends the curse."),
        feature(6, "Sentinel At Death's Door", "When you or a creature within 30 feet suffers a critical hit, you can use your reaction to turn it into a normal hit.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."),
        potentSpellcasting,
        feature(17, 'Keeper Of Souls', "Once a round, when an enemy you can see dies within 60 feet, you or a creature within 60 feet regains as many hit points as the enemy had Hit Dice."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Order': {
      description: "The Order domain belongs to gods of law, duty and leadership. Their clerics believe that good rules, well kept, are what stand between people and chaos, and they expect to be listened to.",
      proficiencies: ['Heavy Armour'],
      spells: ['Command', 'Heroism', 'Hold Person', 'Zone of Truth', 'Mass Healing Word', 'Slow', 'Compulsion', 'Locate Creature', 'Commune', 'Dominate Person'],
      traits: [
        { name: 'Law Bringer', choose_skills: ['Intimidation', 'Persuasion'], description: "You are proficient in one skill for keeping people in line, which is already included on this sheet." },
        { name: 'Voice Of Authority', description: "When you cast a spell with a slot of 1st level or higher on an ally, they can use their reaction to make one weapon attack against a creature you choose. If the spell is on several allies, you pick one." },
      ],
      features: [
        feature(2, "Channel Divinity: Order's Demand", "As an action, each creature of your choice within 30 feet that can see or hear you makes a Wisdom saving throw. Those that fail are charmed until the end of your next turn or until they take damage, and you can make any of them drop what they hold."),
        feature(6, 'Embodiment Of The Law', "When you cast an enchantment spell of 1st level or higher that takes an action, you can cast it as a bonus action instead.\nYou have as many uses as your Wisdom modifier (at least one), and they return after a long rest."),
        strike('psychic'),
        feature(17, "Order's Wrath", "Once a turn, when your Divine Strike damages a creature, you can curse it until your next turn starts. The next hit from one of your allies deals an extra 2d8 psychic damage and ends the curse."),
      ],
    },
    'Peace': {
      description: "The Peace domain belongs to gods of harmony, friendship and patience. Their clerics bind people together, talk down feuds and make sure nobody has to face a danger alone.",
      spells: ['Heroism', 'Sanctuary', 'Aid', 'Warding Bond', 'Beacon of Hope', 'Sending', 'Aura of Purity', "Otiluke's Resilient Sphere", 'Greater Restoration', "Rary's Telepathic Bond"],
      traits: [
        { name: 'Implement Of Peace', choose_skills: ['Insight', 'Performance', 'Persuasion'], description: "You are proficient in one skill for bringing people together, which is already included on this sheet." },
        { name: 'Emboldening Bond', description: ({ level }) => `As an action, you link willing creatures within 30 feet, as many as your proficiency bonus, for 10 minutes. You can be one of them.\nOnce a turn, while within ${level >= 17 ? 60 : 30} feet of another in the bond, each can add 1d4 to an attack roll, ability check or saving throw.\nYou have as many uses as your proficiency bonus, and they return after a long rest.` },
      ],
      features: [
        feature(2, 'Channel Divinity: Balm Of Peace', "As an action, you can move up to your speed without provoking opportunity attacks. Each creature you pass within 5 feet of regains 2d6 + your Wisdom modifier hit points, once each."),
        feature(6, 'Protective Bond', ({ level }) => `When a creature in your Emboldening Bond is about to take damage, another within ${level >= 17 ? 60 : 30} feet of it can use its reaction to teleport to its side and take all the damage instead.`),
        potentSpellcasting,
        feature(17, 'Expansive Bond', "Your Emboldening Bond and Protective Bond work within 60 feet. A creature that takes damage for another has resistance to it."),
      ],
    },
    'Twilight': {
      description: "The Twilight domain belongs to gods of dusk, rest and safe journeys home. Their clerics keep watch while others sleep, and stand between the firelight and whatever is out there.",
      proficiencies: ['Heavy Armour', 'Martial Weapons'],
      spells: ['Faerie Fire', 'Sleep', 'Moonbeam', 'See Invisibility', 'Aura of Vitality', "Leomund's Tiny Hut", 'Aura of Life', 'Greater Invisibility', 'Circle of Power', 'Mislead'],
      traits: [
        { name: 'Eyes Of Night', description: "You have darkvision out to 300 feet. As an action, you can share it for an hour with willing creatures within 10 feet, as many as your Wisdom modifier (at least one).\nOnce you share it, you need a long rest or a spell slot to do so again." },
        { name: 'Vigilant Blessing', description: "As an action, you touch a creature, or yourself, to give it advantage on its next initiative roll. The blessing ends when it rolls or when you use this again." },
      ],
      features: [
        feature(2, 'Channel Divinity: Twilight Sanctuary', ({ level }) => `As an action, you fill a 30-foot radius around you with dim light for 1 minute. It moves with you.\nWhen a creature ends its turn there, you can give it 1d6 + ${level} temporary hit points, or end one effect that is charming or frightening it.${level >= 17 ? '\nYou and your allies have half cover while in the light.' : ''}`),
        feature(6, 'Steps Of Night', "While you are in dim light or darkness, you can use a bonus action to gain a flying speed equal to your walking speed for 1 minute.\nYou have as many uses as your proficiency bonus, and they return after a long rest."),
        strike('radiant'),
        feature(17, 'Twilight Shroud', "You and your allies have half cover while inside your Twilight Sanctuary."),
      ],
    },
  },

  Paladin: {
    // Sword Coast Adventurer's Guide
    'Crown': {
      description: "The Oath of the Crown is sworn to a ruler, a city or the idea of law itself. Those who take it put civilisation first, keep their word and stand in front of the people they serve.",
      spells: ['Command', 'Compelled Duel', 'Warding Bond', 'Zone of Truth', 'Aura of Vitality', 'Spirit Guardians', 'Banishment', 'Guardian of Faith', 'Circle of Power', 'Geas'],
      features: [
        feature(3, 'Channel Divinity: Champion Challenge', "As a bonus action, you challenge creatures of your choice within 30 feet. Any that fail a Wisdom saving throw can't willingly move more than 30 feet away from you until you are incapacitated, die or move out of that range."),
        feature(3, 'Channel Divinity: Turn The Tide', "As a bonus action, each creature of your choice within 30 feet that can hear you regains 1d6 + your Charisma modifier hit points if it has no more than half its hit points left."),
        feature(7, 'Divine Allegiance', "When a creature within 5 feet of you takes damage, you can use your reaction to take that damage in its place. Nothing can reduce or prevent it."),
        feature(15, 'Unyielding Spirit', "You have advantage on saving throws against being paralysed or stunned."),
        feature(20, 'Exalted Champion', "As an action, for 1 hour:\n* You have resistance to bludgeoning, piercing and slashing damage from nonmagical weapons\n* Your allies within 30 feet have advantage on death saving throws\n* You and your allies within 30 feet have advantage on Wisdom saving throws\nIt ends early if you are incapacitated. You must finish a long rest before you can use this again."),
      ],
    },
    // Xanathar's Guide to Everything
    'Conquest': {
      description: "The Oath of Conquest is for those who want to win so completely that nobody dares to try again. Its paladins rule by fear and strength, and some come to serve much darker powers.",
      spells: ['Armour of Agathys', 'Command', 'Hold Person', 'Spiritual Weapon', 'Bestow Curse', 'Fear', 'Dominate Beast', 'Stoneskin', 'Cloudkill', 'Dominate Person'],
      features: [
        feature(3, 'Channel Divinity: Conquering Presence', "As an action, each creature of your choice within 30 feet makes a Wisdom saving throw or is frightened of you for 1 minute. It can repeat the save at the end of each of its turns."),
        feature(3, 'Channel Divinity: Guided Strike', "When you make an attack roll, you can add 10 to it. You can decide after seeing the roll, but before hearing whether it hits."),
        feature(7, 'Aura Of Conquest', ({ level }) => `While a creature is frightened of you and within ${level >= 18 ? 30 : 10} feet, its speed is 0. If it starts its turn there, it also takes ${Math.floor(level / 2)} psychic damage. You must be conscious.`),
        feature(15, 'Scornful Rebuke', "Whenever a creature hits you with an attack, it takes psychic damage equal to your Charisma modifier (minimum of 1) if you aren't incapacitated."),
        feature(20, 'Invincible Conqueror', "As an action, for 1 minute:\n* You have resistance to all damage\n* You can make one more attack when you take the Attack action\n* Your melee weapon attacks score a critical hit on a 19 or 20\nYou must finish a long rest before you can use this again."),
      ],
    },
    'Redemption': {
      description: "The Oath of Redemption holds that almost anyone can change. Its paladins try words first and violence last, and they would rather take a blow than see it land on someone else.",
      spells: ['Sanctuary', 'Sleep', 'Calm Emotions', 'Hold Person', 'Counterspell', 'Hypnotic Pattern', "Otiluke's Resilient Sphere", 'Stoneskin', 'Hold Monster', 'Wall of Force'],
      features: [
        feature(3, 'Channel Divinity: Emissary Of Peace', "As a bonus action, you gain a +5 bonus to Charisma (Persuasion) checks for 10 minutes."),
        feature(3, 'Channel Divinity: Rebuke The Violent', "When a creature within 30 feet damages someone other than you with an attack, you can use your reaction to make it feel the same. It takes that much radiant damage, or half if it succeeds on a Wisdom saving throw."),
        feature(7, 'Aura Of The Guardian', ({ level }) => `When a creature within ${level >= 18 ? 30 : 10} feet of you takes damage, you can use your reaction to take it instead. You don't take on any other effects, and nothing can reduce or prevent the damage.`),
        feature(15, 'Protective Spirit', ({ level }) => `If you end your turn in combat with less than half your hit points and aren't incapacitated, you regain 1d6 + ${Math.floor(level / 2)} hit points.`),
        feature(20, 'Emissary Of Redemption', "You have resistance to all damage from other creatures. When one damages you, it takes radiant damage equal to half of what you took.\nNeither works against a creature you have attacked, damaged or cast a spell on, until you finish a long rest."),
      ],
    },
    // Tasha's Cauldron of Everything
    'Glory': {
      description: "The Oath of Glory is taken by those who believe they are meant to be legends. Its paladins train hard, aim high and drag their friends into the story with them.",
      spells: ['Guiding Bolt', 'Heroism', 'Enhance Ability', 'Magic Weapon', 'Haste', 'Protection from Energy', 'Compulsion', 'Freedom of Movement', 'Commune', 'Flame Strike'],
      features: [
        feature(3, 'Channel Divinity: Peerless Athlete', "As a bonus action, for 10 minutes you have advantage on Athletics and Acrobatics checks, can carry, push, drag and lift twice as much, and jump 10 feet further."),
        feature(3, 'Channel Divinity: Inspiring Smite', ({ level }) => `Straight after you use Divine Smite, you can use a bonus action to share out 2d8 + ${level} temporary hit points among creatures of your choice within 30 feet, including yourself.`),
        feature(7, 'Aura Of Alacrity', ({ level }) => `Your walking speed increases by 10 feet, already included on this sheet. While you aren't incapacitated, an ally that starts its turn within ${level >= 18 ? 10 : 5} feet of you also moves 10 feet faster that turn.`),
        feature(15, 'Glorious Defence', "When an attack hits you or a creature within 10 feet, you can use your reaction to add your Charisma modifier (minimum of 1) to the target's AC against it. If that makes it miss, you can attack the attacker with a weapon.\nYou have as many uses as your Charisma modifier (at least one), and they return after a long rest."),
        feature(20, 'Living Legend', "As a bonus action, for 1 minute:\n* You have advantage on Charisma checks\n* Once on each of your turns, you can turn a missed weapon attack into a hit\n* You can use your reaction to reroll a failed saving throw, and must use the new roll\nYou must finish a long rest, or spend a 5th-level slot, before you can use this again."),
      ],
    },
    'Watchers': {
      description: "The Oath of the Watchers guards the world against things from outside it. Its paladins learn the signs of an intruder from another plane, and rarely sleep as well as they used to.",
      spells: ['Alarm', 'Detect Magic', 'Moonbeam', 'See Invisibility', 'Counterspell', 'Nondetection', 'Aura of Purity', 'Banishment', 'Hold Monster', 'Scrying'],
      features: [
        feature(3, "Channel Divinity: Watcher's Will", "As an action, choose creatures within 30 feet, as many as your Charisma modifier (at least one). For 1 minute, you and they have advantage on Intelligence, Wisdom and Charisma saving throws."),
        feature(3, 'Channel Divinity: Abjure The Extraplanar', "As an action, each aberration, celestial, elemental, fey or fiend within 30 feet that can hear you makes a Wisdom saving throw or is turned for 1 minute, or until it takes damage."),
        feature(7, 'Aura Of The Sentinel', ({ level }) => `When you roll initiative and aren't incapacitated, you and creatures of your choice within ${level >= 18 ? 30 : 10} feet add your proficiency bonus to the roll. The initiative on this sheet already includes it.`),
        feature(15, 'Vigilant Rebuke', "When you or a creature within 30 feet succeeds on an Intelligence, Wisdom or Charisma saving throw, you can use your reaction to deal 2d8 + your Charisma modifier force damage to whoever forced it."),
        feature(20, 'Mortal Bulwark', "As a bonus action, for 1 minute:\n* You have truesight out to 120 feet\n* You have advantage on attack rolls against aberrations, celestials, elementals, fey and fiends\n* A creature you damage makes a Charisma saving throw or is sent back to its home plane, if it isn't already there\nYou must finish a long rest, or spend a 5th-level slot, before you can use this again."),
      ],
    },
  },
};
