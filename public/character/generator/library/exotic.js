// Exotic races: ones from outside the Player's Handbook. They only come up at random when the
// player asks for them.
//
// None of these are in the SRD. The text is original: short summaries, not the full rules.
// Where a race has been printed more than once, this has the earlier version, which has set
// ability score increases like the standard races.
//
// These have the same parts as the races in races.js, and can also have:
// - `ability_increases`: added to the class's most important abilities, in order
// - `skill_options`: skills to choose from, as { how_many, choices }
// - `tool_proficiencies`: as for classes
// - `natural_armour`: { base, dexterity, instead }. `instead` is for a race that can't wear armour
// - `natural_weapon`: { name, dice, type }, for unarmed strikes
// - `grows`: { level, size, inches }, for a race that gets bigger
// - `looks`: replaces parts of the appearance, each picked from a list
// A trait can have a `level` when it arrives after level 1.
import { proficiency } from './steps.js';
import { languages as allLanguages } from './choices.js';

const trait = (name, description, more) => ({ name, description, ...more });

const darkvision = trait('Darkvision', "You have superior vision in dark and dim conditions.\nYou can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey.");
const superiorDarkvision = trait('Superior Darkvision', "You can see in dim light within 120 feet of you as if it were bright light, and in darkness as if it were dim light.\nYou can't discern colour in darkness, only shades of grey.");
const amphibious = trait('Amphibious', 'You can breathe air and water.');
const powerfulBuild = trait('Powerful Build', 'You count as one size larger when working out how much you can carry, push, drag or lift.');
const sunlightSensitivity = trait('Sunlight Sensitivity', 'You have disadvantage on attack rolls, and on Wisdom (Perception) checks that rely on sight, when you or what you are looking at is in direct sunlight.');
const flight = trait('Flight', "Your wings give you a flying speed equal to your walking speed. You can't use it while wearing medium or heavy armour.");
const feyKind = trait('Fey', 'Your creature type is fey rather than humanoid, so spells that only affect humanoids don\'t work on you.');
const resistance = (name, type) => trait(name, `You have resistance to ${type} damage.`);

const anyLanguage = (number = 1) => ({ number, languages: allLanguages.filter((language) => language !== 'Common') });

// Spells from a race: a cantrip to begin with, then others once a day each.
const innate = (name, ability, { start, later = [], note }) => trait(name, ({ level }) => {
  const open = later.filter(([from]) => level >= from).map(([, spell]) => spell);
  return [
    start,
    open.length && `Without a slot, you can cast ${open.join(' and ')}${open.length > 1 ? ', once each' : ' once'} between long rests.`,
    note,
    `${ability} is your spellcasting ability for this.`,
  ].filter(Boolean).join('\n');
});

const race = (name, description, { ages, feet, kilos, abilities = [0, 0, 0, 0, 0, 0], ...more }) => ({
  name,
  type: 'exotic',
  description,
  min_age: ages[0],
  max_age: ages[1],
  min_height: feet[0],
  max_height: feet[1],
  min_weight: kilos[0],
  max_weight: kilos[1],
  ability_bonuses: abilities,
  size: 'Medium',
  speed: 30,
  starting_proficiencies: [],
  skill_bonuses: [],
  additional_languages: {},
  subraces: [],
  ...more,
});

const subrace = (name, abilities, traits) => ({
  name, ability_bonuses: abilities, starting_proficiencies: [], languages: [], additional_languages: {}, traits,
});

const saveDc = (level, mod) => `${8 + proficiency(level)} + your ${mod} modifier`;

// What an aasimar's transformation has in common, whichever kind they are.
const revelation = (name, type, effect) => trait(name, ({ level }) => `As an action, you let out the power inside you for 1 minute, or until you end it as a bonus action.\n${effect(level)}\nOnce on each of your turns, you can deal ${level} extra ${type} damage to one target you damage with an attack or a spell.\nYou must finish a long rest before you can do this again.`, { level: 3 });

const noHair = ['None'];

export const exoticRaces = [
  race('Aarakocra', 'Aarakocra are bird people who live on high peaks and think of the ground as somewhere to visit. They are curious, direct and a little baffled by walls, doors and the idea of owning things.', {
    ages: [3, 30], feet: [4, 5], kilos: [36, 45], abilities: [0, 2, 0, 0, 1, 0], speed: 25,
    languages: ['Common', 'Aarakocra', 'Auran'],
    natural_weapon: { name: 'Talons', dice: '1d4', type: 'Slashing' },
    looks: { Hair: noHair, Skin: ['Red feathers', 'Blue feathers', 'Orange feathers', 'Brown feathers', 'Grey feathers', 'White feathers'] },
    traits: [
      trait('Flight', "You have a flying speed of 50 feet. You can't use it while wearing medium or heavy armour."),
      trait('Talons', 'You are proficient with your unarmed strikes, which deal 1d4 slashing damage.'),
    ],
  }),
  race('Aasimar', 'Aasimar carry a spark of the heavens, and most have a celestial guide who visits in dreams with advice they did not ask for. Some live up to it, some run from it, and a few have lost it altogether.', {
    ages: [18, 160], feet: [5, 6], kilos: [55, 100], abilities: [0, 0, 0, 0, 0, 2],
    languages: ['Common', 'Celestial'],
    traits: [
      darkvision,
      resistance('Celestial Resistance', 'necrotic and radiant'),
      trait('Healing Hands', ({ level }) => `As an action, you can touch a creature and restore ${level} hit point${level > 1 ? 's' : ''} to it.\nYou must finish a long rest before you can do this again.`),
      trait('Light Bearer', 'You know the light cantrip.\nCharisma is your spellcasting ability for it.'),
    ],
    subraces: ['Protector Aasimar', 'Scourge Aasimar', 'Fallen Aasimar'],
  }),
  race('Changeling', 'A changeling can be anyone, which makes it hard to say who they really are. Some keep one face for friends and another for work. Others collect them. Their own is pale and easily forgotten.', {
    ages: [15, 90], feet: [5, 5], kilos: [50, 75], abilities: [0, 0, 0, 0, 0, 2], ability_choices: 1,
    skill_options: { how_many: 2, choices: ['Deception', 'Insight', 'Intimidation', 'Persuasion'] },
    languages: ['Common'], additional_languages: anyLanguage(2),
    looks: { Eyes: ['White', 'Pale Grey', 'Silver'], Skin: ['Pale Grey', 'White', 'Pallid'] },
    traits: [
      trait('Shapechanger', "As an action, you can change how you look and sound, including your colouring, height, weight and apparent race. You stay the same size, keep the same arrangement of limbs, and can't copy someone you have never seen.\nYour abilities and equipment don't change. The new form lasts until you use an action to change back, or die."),
      trait('Changeling Instincts', 'You are proficient in two of Deception, Insight, Intimidation and Persuasion. The skills on this sheet already include them.'),
    ],
  }),
  race('Fairy', 'Fairies are small, winged and full of the Feywild\'s magic. Every one is a little different, with wings like an insect, a bird or something nobody can place. They mean well, by their own rules.', {
    ages: [18, 100], feet: [2, 3], kilos: [10, 20], ability_increases: [2, 1], size: 'Small',
    languages: ['Common'], additional_languages: anyLanguage(),
    traits: [
      feyKind, flight,
      innate('Fairy Magic', 'Intelligence, Wisdom or Charisma, as you choose,', { start: 'You know the druidcraft cantrip.', later: [[3, 'faerie fire'], [5, 'enlarge/reduce']] }),
    ],
  }),
  race('Firbolg', 'Firbolgs are gentle giants who look after a stretch of forest and would rather nobody knew. They take only what they need, and find greed puzzling. Visitors tend to get lost and end up safely back at the road.', {
    ages: [30, 500], feet: [7, 7], kilos: [109, 136], abilities: [1, 0, 0, 0, 2, 0],
    languages: ['Common', 'Elvish', 'Giant'],
    looks: { Skin: ['Pale Blue', 'Blue Grey', 'Pink Brown', 'Grey'] },
    traits: [
      trait('Firbolg Magic', 'Without a slot, you can cast detect magic and disguise self, once each between short or long rests. This disguise self can also make you look up to 3 feet shorter.\nWisdom is your spellcasting ability for these.'),
      trait('Hidden Step', 'As a bonus action, you can turn invisible until the start of your next turn, or until you attack, roll damage or force a saving throw.\nYou must finish a short or long rest before you can do this again.'),
      powerfulBuild,
      trait('Speech Of Beast And Leaf', "Beasts and plants can understand what you say, though you can't understand them. You have advantage on Charisma checks to influence them."),
    ],
  }),
  race('Genasi', 'Genasi have a genie somewhere in the family, and an element in their blood. The wind stirs around one, another leaves damp footprints. They tend to be sure of themselves, and hard to ignore.', {
    ages: [18, 120], feet: [5, 6], kilos: [60, 95], abilities: [0, 0, 2, 0, 0, 0],
    languages: ['Common', 'Primordial'],
    traits: [],
    subraces: ['Air Genasi', 'Earth Genasi', 'Fire Genasi', 'Water Genasi'],
  }),
  race('Githyanki', 'Githyanki are raiders from the Astral Plane, where nobody grows old. They broke free of the mind flayers long ago and have been at war ever since. They are proud, well armed and not used to being told no.', {
    ages: [18, 100], feet: [5, 6], kilos: [45, 80], abilities: [2, 0, 0, 1, 0, 0], skill_choices: 1,
    starting_proficiencies: ['Light Armour', 'Medium Armour', 'Shortswords', 'Longswords', 'Greatswords'],
    languages: ['Common', 'Gith'], additional_languages: anyLanguage(),
    looks: { Skin: ['Yellow', 'Yellow Green', 'Pale Yellow'] },
    traits: [
      trait('Decadent Mastery', 'You know an extra language and are proficient in an extra skill. Both are already on this sheet. You could swap the skill for a tool.'),
      trait('Martial Prodigy', 'You are proficient with light and medium armour, shortswords, longswords and greatswords.'),
      innate('Githyanki Psionics', 'Intelligence', { start: 'You know the mage hand cantrip, and your hand is invisible.', later: [[3, 'jump'], [5, 'misty step']], note: "You don't need any components for this." }),
    ],
  }),
  race('Githzerai', 'Githzerai live in monasteries in the chaos of Limbo, held together by willpower alone. They share a history with the githyanki, and little else. They are calm, disciplined and very hard to rattle.', {
    ages: [18, 100], feet: [5, 6], kilos: [45, 80], abilities: [0, 0, 0, 1, 2, 0],
    languages: ['Common', 'Gith'],
    looks: { Skin: ['Yellow', 'Yellow Brown', 'Green Brown'] },
    traits: [
      trait('Mental Discipline', 'You have advantage on saving throws against being charmed or frightened.'),
      innate('Githzerai Psionics', 'Wisdom', { start: 'You know the mage hand cantrip, and your hand is invisible.', later: [[3, 'shield'], [5, 'detect thoughts']], note: "You don't need any components for this." }),
    ],
  }),
  race('Goblin', 'Goblins are small, quick and used to being at the bottom of the pile. They survive by being sneaky, sticking together and knowing where the exits are. Give one a full stomach and a little respect, and you have a friend for life.', {
    ages: [8, 60], feet: [3, 3], kilos: [18, 36], abilities: [0, 2, 1, 0, 0, 0], size: 'Small',
    languages: ['Common', 'Goblin'],
    looks: { Eyes: ['Yellow', 'Orange', 'Red'], Skin: ['Green', 'Yellow Green', 'Orange', 'Rust Red'] },
    traits: [
      darkvision,
      trait('Fury Of The Small', ({ level }) => `When you damage a creature larger than you with an attack or a spell, you can deal ${level} extra damage to it.\nYou must finish a short or long rest before you can do this again.`),
      trait('Nimble Escape', 'You can Disengage or Hide as a bonus action on each of your turns.'),
    ],
  }),
  race('Goliath', 'Goliaths live on mountaintops where the weak do not last, and keep score of everything. They are enormous, fair-minded and competitive, above all with themselves. Yesterday\'s best is only there to be beaten.', {
    ages: [18, 85], feet: [7, 7], kilos: [127, 154], abilities: [2, 0, 1, 0, 0, 0],
    skill_bonuses: ['Athletics'], languages: ['Common', 'Giant'],
    looks: { Skin: ['Grey', 'Grey with dark markings', 'Stone Brown'] },
    traits: [
      trait("Stone's Endurance", 'When you take damage, you can use your reaction to roll a d12, add your Constitution modifier, and reduce the damage by the total.\nYou must finish a short or long rest before you can do this again.'),
      powerfulBuild,
      trait('Mountain Born', 'You have resistance to cold damage. You are also used to high altitude, including heights above 20,000 feet.'),
    ],
  }),
  race('Harengon', 'Harengons are rabbit folk from the Feywild, with quick feet and quicker nerves. They love to travel, always seem to get away with it, and can rarely sit through a whole meeting.', {
    ages: [16, 100], feet: [4, 5], kilos: [35, 65], ability_increases: [2, 1],
    skill_bonuses: ['Perception'], languages: ['Common'], additional_languages: anyLanguage(),
    looks: { Hair: noHair, Skin: ['White fur', 'Brown fur', 'Grey fur', 'Black fur', 'Tan fur', 'Spotted fur'] },
    traits: [
      trait('Hare-Trigger', 'You add your proficiency bonus to your initiative rolls. The initiative on this sheet already includes it.'),
      trait('Lucky Footwork', "When you fail a Dexterity saving throw, you can use your reaction to add a d4 to it, which might turn it into a success. You can't do this while prone or if your speed is 0."),
      trait('Rabbit Hop', ({ level }) => `As a bonus action, you can jump ${5 * proficiency(level)} feet without provoking opportunity attacks, as long as your speed isn't 0.\nYou can do this ${proficiency(level)} times between long rests.`),
    ],
  }),
  race('Kenku', 'Kenku are wingless raven folk who lost their voices to an old curse. They speak in borrowed sounds: a creaking door, a merchant\'s laugh, a line somebody once said to them. They are superb copyists, and better thieves.', {
    ages: [12, 60], feet: [4, 5], kilos: [40, 55], abilities: [0, 2, 0, 0, 1, 0],
    skill_options: { how_many: 2, choices: ['Acrobatics', 'Deception', 'Stealth', 'Sleight Of Hand'] },
    languages: ['Common', 'Auran'],
    looks: { Eyes: ['Black', 'Amber', 'Brown'], Hair: noHair, Skin: ['Black feathers', 'Dark brown feathers', 'Grey feathers'] },
    traits: [
      trait('Expert Forgery', "You can copy other creatures' handwriting and craftwork, and have advantage on checks to make forgeries or duplicates."),
      trait('Kenku Training', 'You are proficient in two of Acrobatics, Deception, Stealth and Sleight Of Hand. The skills on this sheet already include them.'),
      trait('Mimicry', 'You can mimic sounds you have heard, including voices. Telling them from the real thing takes a Wisdom (Insight) check that beats your Charisma (Deception) check.\nYou can read and write your languages, but this is the only way you can speak them.'),
    ],
  }),
  race('Kobold', 'Kobolds are little, scaly and convinced that they are nearly dragons. Alone they are timid. In a group they are ingenious, tireless and alarmingly good at traps. Most will do almost anything for the good of the tribe.', {
    ages: [6, 120], feet: [2, 2], kilos: [11, 16], abilities: [0, 2, 0, 0, 0, 0], size: 'Small',
    languages: ['Common', 'Draconic'],
    looks: { Eyes: ['Red', 'Orange', 'Yellow'], Hair: noHair, Skin: ['Rust red scales', 'Brown scales', 'Black scales', 'Green scales', 'Blue scales', 'White scales'] },
    traits: [
      darkvision,
      trait('Grovel, Cower And Beg', 'As an action, you can cower to distract your enemies. Until the end of your next turn, your allies have advantage on attack rolls against enemies within 10 feet of you that can see you.\nYou must finish a short or long rest before you can do this again.'),
      trait('Pack Tactics', "You have advantage on an attack roll against a creature if one of your allies is within 5 feet of it and isn't incapacitated."),
      sunlightSensitivity,
    ],
  }),
  race('Locathah', 'Locathah are fish folk who have been enslaved more than once, and have outlasted everyone who tried it. They are tough and patient, and generous to anyone else who has been trodden on.', {
    ages: [10, 80], feet: [5, 5], kilos: [60, 75], abilities: [2, 1, 0, 0, 0, 0],
    skill_bonuses: ['Athletics', 'Perception'], languages: ['Common', 'Aquan'],
    natural_armour: { base: 12, dexterity: true },
    looks: { Hair: noHair, Skin: ['Green scales', 'Yellow scales', 'Blue scales', 'Silver scales'] },
    traits: [
      trait('Swim', 'You have a swimming speed of 30 feet.'),
      trait('Natural Armour', 'Your scales give you an armour class of 12 + your Dexterity modifier, if that is better than the armour you are wearing. You can still use a shield.'),
      trait('Leviathan Will', 'You have advantage on saving throws against being charmed, frightened, paralysed, poisoned, stunned or put to sleep.'),
      trait('Limited Amphibiousness', 'You can breathe air and water, but have to be underwater at least once every 4 hours or you begin to suffocate.'),
    ],
  }),
  race('Orc', 'Orcs live hard, short lives and do not waste them on small talk. They are strong, blunt and deeply loyal to their own. Outsiders see the tusks and expect a fight, which suits some orcs and wearies others.', {
    ages: [12, 50], feet: [6, 6], kilos: [104, 127], abilities: [2, 0, 1, 0, 0, 0],
    skill_options: { how_many: 2, choices: ['Animal Handling', 'Insight', 'Intimidation', 'Medicine', 'Nature', 'Perception', 'Survival'] },
    languages: ['Common', 'Orc'],
    looks: { Skin: ['Grey', 'Grey Green', 'Green', 'Dark Brown'] },
    traits: [
      darkvision,
      trait('Aggressive', 'As a bonus action, you can move up to your speed towards an enemy you can see or hear. You must end the move closer to it than you started.'),
      powerfulBuild,
      trait('Primal Intuition', 'You are proficient in two of Animal Handling, Insight, Intimidation, Medicine, Nature, Perception and Survival. The skills on this sheet already include them.'),
    ],
  }),
  race('Owlin', 'Owlin are owl folk with soft feathers and very large eyes. They fly without a sound, and forget that this alarms people. Many are drawn to libraries, where the hours suit them.', {
    ages: [16, 100], feet: [4, 5], kilos: [35, 60], ability_increases: [2, 1],
    skill_bonuses: ['Stealth'], languages: ['Common'], additional_languages: anyLanguage(),
    looks: { Eyes: ['Amber', 'Yellow', 'Orange', 'Black'], Hair: noHair, Skin: ['White feathers', 'Tawny feathers', 'Brown feathers', 'Grey feathers', 'Speckled feathers'] },
    traits: [superiorDarkvision, flight],
  }),
  race('Satyr', 'Satyrs have the legs and horns of a goat, and no patience for a dull evening. They chase music, wine and good stories wherever these lead. Trouble usually comes too, and they regard that as part of the fun.', {
    ages: [18, 90], feet: [5, 5], kilos: [50, 85], abilities: [0, 1, 0, 0, 0, 2], speed: 35,
    skill_bonuses: ['Performance', 'Persuasion'], tool_proficiencies: ['One type of musical instrument'],
    languages: ['Common', 'Sylvan'],
    natural_weapon: { name: 'Ram', dice: '1d4', type: 'Bludgeoning' },
    traits: [
      feyKind,
      trait('Ram', 'You can use your head and horns for unarmed strikes, which deal 1d4 bludgeoning damage plus your Strength modifier.'),
      trait('Magic Resistance', 'You have advantage on saving throws against spells and other magical effects.'),
      trait('Mirthful Leaps', 'When you make a long or high jump, even from standing, you can roll a d8 and go that many feet further. The extra distance uses movement as normal.'),
    ],
  }),
  race('Tabaxi', 'Tabaxi are cat folk who follow their curiosity wherever it goes. One wants a particular story, another a particular relic, and neither will rest until they have it. Then they lose interest completely.', {
    ages: [16, 90], feet: [5, 6], kilos: [50, 90], abilities: [0, 2, 0, 0, 0, 1],
    skill_bonuses: ['Perception', 'Stealth'], languages: ['Common'], additional_languages: anyLanguage(),
    natural_weapon: { name: 'Claws', dice: '1d4', type: 'Slashing' },
    looks: { Eyes: ['Green', 'Yellow', 'Amber', 'Blue'], Hair: noHair, Skin: ['Spotted fur', 'Striped fur', 'Black fur', 'Tawny fur', 'Grey fur', 'White fur'] },
    traits: [
      darkvision,
      trait('Feline Agility', "When you move on your turn in combat, you can double your speed until the end of the turn. You can't do this again until you move 0 feet on one of your turns."),
      trait("Cat's Claws", 'You have a climbing speed of 20 feet. You can use your claws for unarmed strikes, which deal 1d4 slashing damage plus your Strength modifier.'),
    ],
  }),
  race('Tortle', 'Tortles carry their homes on their backs, so they are never in a hurry to get back to one. Many set out to see the world once, properly, before settling down. They like simple food, long walks and new friends.', {
    ages: [15, 50], feet: [5, 5], kilos: [180, 230], abilities: [2, 0, 0, 0, 1, 0],
    skill_bonuses: ['Survival'], languages: ['Common', 'Aquan'],
    natural_armour: { base: 17, dexterity: false, instead: true },
    natural_weapon: { name: 'Claws', dice: '1d4', type: 'Slashing' },
    looks: { Hair: noHair, Skin: ['Olive scales, brown shell', 'Green scales, dark shell', 'Blue green scales, mottled shell', 'Brown scales, pale shell'] },
    traits: [
      trait('Claws', 'You can use your claws for unarmed strikes, which deal 1d4 slashing damage plus your Strength modifier.'),
      trait('Hold Breath', 'You can hold your breath for up to 1 hour.'),
      trait('Natural Armour', "Your shell gives you an armour class of 17, whatever your Dexterity. Wearing armour doesn't help you, so you start without any, but you can still use a shield."),
      trait('Shell Defence', "As an action, you can pull into your shell, and come out again as a bonus action. While inside:\n* You have +4 to your armour class\n* You have advantage on Strength and Constitution saving throws, and disadvantage on Dexterity ones\n* You are prone, and your speed is 0\n* You can't take reactions, or any action except coming out"),
    ],
  }),
  race('Triton', 'Tritons guard the deepest parts of the sea from things most people are happier not knowing about. They expect some gratitude for it. They are noble, brave and sincerely surprised that nobody on land has heard of them.', {
    ages: [15, 200], feet: [4, 5], kilos: [50, 80], abilities: [1, 0, 1, 0, 0, 1],
    languages: ['Common', 'Primordial'],
    looks: { Hair: ['Deep Blue - Long', 'Green Blue - Long', 'Sea Green - Braided', 'Deep Blue - Short'], Skin: ['Pale Blue', 'Silver Blue', 'Deep Blue'] },
    traits: [
      darkvision, amphibious,
      trait('Swim', 'You have a swimming speed of 30 feet.'),
      trait('Control Air And Water', ({ level }) => {
        const open = ['fog cloud', level >= 3 && 'gust of wind', level >= 5 && 'wall of water'].filter(Boolean);
        return `Without a slot, you can cast ${open.length > 1 ? `${open.slice(0, -1).join(', ')} and ${open.at(-1)}, once each` : `${open[0]} once`} between long rests.\nCharisma is your spellcasting ability for this.`;
      }),
      trait('Emissary Of The Sea', "Beasts that can breathe water understand what you say, though you can't understand them."),
      trait('Guardian Of The Depths', 'You have resistance to cold damage, and ignore the drawbacks of being deep underwater.'),
    ],
  }),
  race('Verdan', 'Verdan were goblins until something ancient changed them, and it has not quite finished. They are a new people with no history to speak of, so they are curious about everyone else\'s, and quick to make friends.', {
    ages: [24, 200], feet: [3, 3], kilos: [20, 40], abilities: [0, 0, 1, 0, 0, 2], size: 'Small',
    grows: { level: 5, size: 'Medium', inches: 24, kilos: 25 },
    skill_bonuses: ['Persuasion'], languages: ['Common', 'Goblin'],
    additional_languages: { number: 1, languages: allLanguages.filter((language) => !['Common', 'Goblin'].includes(language)) },
    looks: { Skin: ['Green', 'Pale Green', 'Blue Green', 'Dark Green'] },
    traits: [
      trait('Black Blood Healing', 'When you roll a 1 or 2 on a hit die you spend during a short rest, you can reroll it and must use the new roll.'),
      trait('Limited Telepathy', 'You can send simple ideas by thought to any creature you can see within 30 feet, and hear its replies. It has to understand a language, but not one of yours.'),
      trait('Telepathic Insight', 'You have advantage on all Wisdom and Charisma saving throws.'),
    ],
  }),
];

// Most belong to the races above. One with a `type` of 'exotic' belongs to a standard race, and
// is only offered along with the exotic races. They get the parent's
// traits, and can have a `description`, `looks` and `tool_proficiencies` too.
export const exoticSubraces = [
  {
    ...subrace('Sea Elf', [0, 0, 1, 0, 0, 0], [
      trait('Child Of The Sea', 'You have a swimming speed of 30 feet, and can breathe air and water.'),
      trait('Friend Of The Sea', 'Using gestures and sounds, you can share simple ideas with any beast that has a natural swimming speed.'),
    ]),
    type: 'exotic',
    description: 'Sea elves took to the water long ago and see little reason to come back. They live among reefs and wrecks, and count dolphins as neighbours. On land they are polite, curious and always slightly too dry.',
    starting_proficiencies: ['Spears', 'Tridents', 'Light Crossbows', 'Nets'],
    languages: ['Aquan'],
    looks: { Skin: ['Pale Blue', 'Sea Green', 'Blue Green', 'Silver', 'Deep Blue'] },
  },
  {
    ...subrace('Eladrin', [0, 0, 0, 0, 0, 1], [
      trait('Fey Step', ({ level }) => {
        const step = 'As a bonus action, you can teleport up to 30 feet to an empty space you can see. You must finish a short or long rest before you can do this again.\nYou are in tune with one season, and can change which when you finish a long rest.';
        return level < 3 ? step : `${step}\nIt adds something to the step. Any saving throw is Wisdom, with a DC of ${saveDc(level, 'Charisma')}:\n* Autumn: when you arrive, up to two creatures within 10 feet must save or be charmed by you for 1 minute, or until you or your companions harm them\n* Winter: before you go, one creature within 5 feet must save or be frightened of you until the end of your next turn\n* Spring: a willing creature within 5 feet teleports instead of you\n* Summer: when you arrive, creatures you choose within 5 feet take fire damage equal to your Charisma modifier (minimum of 1)`;
      }),
    ]),
    type: 'exotic',
    description: 'Eladrin are elves of the Feywild, and feel everything a little too strongly. Their mood follows the seasons, and so do their hair and skin: warm in summer, pale in winter, and apt to change overnight.',
    looks: { Skin: ['Autumn gold', 'Winter blue', 'Spring green', 'Summer bronze'] },
  },
  {
    ...subrace('Shadar-Kai', [0, 0, 1, 0, 0, 0], [
      resistance('Necrotic Resistance', 'necrotic'),
      trait('Blessing Of The Raven Queen', ({ level }) => `As a bonus action, you can teleport up to 30 feet to an empty space you can see.${level >= 3 ? ' You then have resistance to all damage until the start of your next turn, and look ghostly.' : ''}\nYou must finish a long rest before you can do this again.`),
    ]),
    type: 'exotic',
    description: 'Shadar-kai are elves sworn to the Raven Queen, who sends them out to gather memories and sorrows. The Shadowfell has worn the colour and most of the feeling out of them. They look younger when they leave it.',
    looks: { Hair: ['Black - Long', 'White - Long', 'Grey - Braided', 'Black - Short', 'White - Short'], Skin: ['Ash Grey', 'Pallid', 'White', 'Grey'] },
  },
  {
    ...subrace('Duergar', [1, 0, 0, 0, 0, 0], [
      trait('Superior Darkvision', 'Your eyes are made for the deep. Your darkvision reaches 120 feet instead of 60.'),
      trait('Duergar Resilience', 'You have advantage on saving throws against illusions and against being charmed or paralysed.'),
      trait('Duergar Magic', ({ level }) => `Without a slot, you can cast these on yourself${level >= 5 ? ', once each' : ' once'} between long rests, unless you are in direct sunlight: enlarge/reduce, only to enlarge${level >= 5 ? '; and invisibility' : ''}.\nIntelligence is your spellcasting ability for this.`, { level: 3 }),
      sunlightSensitivity,
    ]),
    type: 'exotic',
    description: 'Duergar, or grey dwarves, were once slaves of the mind flayers, and have never forgiven anyone for it. They work hard, trust slowly and seldom smile. One who leaves home for the surface usually has a very good reason.',
    tool_proficiencies: ['One type of artisans tools'],
    languages: ['Undercommon'],
    looks: { Skin: ['Grey', 'Ash Grey', 'Slate Grey'] },
  },
  {
    ...subrace('Deep Gnome', [0, 1, 0, 0, 0, 0], [
      trait('Superior Darkvision', 'Your eyes are made for the deep. Your darkvision reaches 120 feet instead of 60.'),
      trait('Stone Camouflage', 'You have advantage on Dexterity (Stealth) checks to hide in rocky terrain.'),
    ]),
    type: 'exotic',
    description: 'Deep gnomes, or svirfneblin, live far below ground where being noticed is a mistake. They are quieter and more serious than their surface cousins, but love a good gemstone just as much as any gnome loves a joke.',
    languages: ['Undercommon'],
    looks: { Skin: ['Grey', 'Slate Grey', 'Brown Grey', 'Charcoal'] },
  },
  subrace('Protector Aasimar', [0, 0, 0, 0, 1, 0], [
    revelation('Radiant Soul', 'radiant', () => 'Your eyes glow and you grow wings of light, which give you a flying speed of 30 feet.'),
  ]),
  subrace('Scourge Aasimar', [0, 0, 1, 0, 0, 0], [
    revelation('Radiant Consumption', 'radiant', (level) => `You shed bright light for 10 feet, and dim light for 10 more. At the end of each of your turns, you and every creature within 10 feet take ${Math.ceil(level / 2)} radiant damage.`),
  ]),
  subrace('Fallen Aasimar', [1, 0, 0, 0, 0, 0], [
    revelation('Necrotic Shroud', 'necrotic', (level) => `Your eyes turn black and you grow skeletal wings that can't fly. Other creatures within 10 feet that can see you must make a Charisma saving throw against a DC of ${saveDc(level, 'Charisma')}, or be frightened of you until the end of your next turn.`),
  ]),
  subrace('Air Genasi', [0, 1, 0, 0, 0, 0], [
    trait('Unending Breath', 'You can hold your breath for as long as you like, unless you are incapacitated.'),
    trait('Mingle With The Wind', 'Without a slot or materials, you can cast levitate once between long rests.\nConstitution is your spellcasting ability for it.'),
  ]),
  subrace('Earth Genasi', [1, 0, 0, 0, 0, 0], [
    trait('Earth Walk', 'Difficult terrain made of earth or stone costs you no extra movement.'),
    trait('Merge With Stone', 'Without a slot or materials, you can cast pass without trace once between long rests.\nConstitution is your spellcasting ability for it.'),
  ]),
  subrace('Fire Genasi', [0, 0, 0, 1, 0, 0], [
    trait('Darkvision', 'You can see in dim light within 60 feet of you as if it were bright light, and in darkness as if it were dim light.\nEverything you see in darkness is a shade of red.'),
    resistance('Fire Resistance', 'fire'),
    innate('Reach To The Blaze', 'Constitution', { start: 'You know the produce flame cantrip.', later: [[3, 'burning hands']] }),
  ]),
  subrace('Water Genasi', [0, 0, 0, 0, 1, 0], [
    resistance('Acid Resistance', 'acid'),
    amphibious,
    trait('Swim', 'You have a swimming speed of 30 feet.'),
    innate('Call To The Wave', 'Constitution', { start: 'You know the shape water cantrip.', later: [[3, 'create or destroy water as a 2nd-level spell']] }),
  ]),
];

// Spells these races give, by trait, as in spellcasting.js.
const gives = (by, ...list) => list.map(([from, spell]) => ({ spell, by, from }));
export const exoticSpells = {
  'Light Bearer': gives('Aasimar (Charisma)', [1, 'Light']),
  'Duergar Magic': gives('Duergar (Intelligence)', [3, 'Enlarge/Reduce'], [5, 'Invisibility']),
  'Fairy Magic': gives('Fairy (your choice of ability)', [1, 'Druidcraft'], [3, 'Faerie Fire'], [5, 'Enlarge/Reduce']),
  'Firbolg Magic': gives('Firbolg (Wisdom)', [1, 'Detect Magic'], [1, 'Disguise Self']),
  'Mingle With The Wind': gives('Air Genasi (Constitution)', [1, 'Levitate']),
  'Merge With Stone': gives('Earth Genasi (Constitution)', [1, 'Pass without Trace']),
  'Reach To The Blaze': gives('Fire Genasi (Constitution)', [1, 'Produce Flame'], [3, 'Burning Hands']),
  'Call To The Wave': gives('Water Genasi (Constitution)', [1, 'Shape Water'], [3, 'Create or Destroy Water']),
  'Githyanki Psionics': gives('Githyanki (Intelligence)', [1, 'Mage Hand'], [3, 'Jump'], [5, 'Misty Step']),
  'Githzerai Psionics': gives('Githzerai (Wisdom)', [1, 'Mage Hand'], [3, 'Shield'], [5, 'Detect Thoughts']),
  'Control Air And Water': gives('Triton (Charisma)', [1, 'Fog Cloud'], [3, 'Gust of Wind'], [5, 'Wall of Water']),
};
