import { createRng, createSeed, rollStatDice } from './utils.js';
import {
  ABILITIES, SKILLS, LEVEL, PROFICIENCY_BONUS, modifier, skillModifiers, savingThrows,
} from './character.js';
import { chooseEquipment, armourClass, attacks, equip, itemNames } from './equipment.js';
import { spellLimits } from './spellcasting.js';
import { SPELL_CHOICES, createSpellList, freeSpellList, racialSpells } from './spelllist.js';
import { CHOICE_NAMES, OptionError, createChooser, chooseTrait, settleTrait } from './choices.js';
import names from './library/names.js';
import progression from './library/spellcasting.js';
import races from './library/races.js';
import subraces from './library/subraces.js';
import classes from './library/classes.js';
import subclasses from './library/subclasses.js';
import backgrounds from './library/backgrounds.js';
import alignments from './library/alignments.js';
import appearances from './library/appearances.js';

const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
const STAT_METHODS = ['standard_array', 'roll_for_class', 'roll_in_order'];
const OPTION_NAMES = [
  'seed', 'race', 'subrace', 'class', 'subclass', 'background', 'alignment', 'stat_generation', 'no_evil', 'scores',
  'spells',
  ...CHOICE_NAMES,
];
const MAX_OPTION_LENGTH = 64;
// Lists of spell names the player has chosen, separated by commas, or 'none' for an empty list.
const SPELL_PICKS = ['known', 'prepared'];
const MAX_SPELL_PICKS_LENGTH = 600;
const EXTRA_HEALTH_TRAITS = ['Dwarven Toughness', 'Draconic Resilience'];

const byName = (list, name) => list.find((entry) => entry.name === name);
const isEvil = (alignment) => alignment.Alignment.endsWith('Evil');

// Joins lists, dropping repeats.
const unique = (...lists) => [...new Set(lists.flat())];

function choose(rng, list, wanted, label) {
  if (!wanted) return rng.pick(list);
  const found = list.find((entry) => (entry.name || entry.Alignment || entry) === wanted);
  if (!found) throw new OptionError(`Unknown ${label}: ${wanted}`);
  return found;
}

// Every class is equally likely. Classes added after the first twelve are drawn
// separately, so that adding one leaves most old links and saved characters alone.
function chooseClass(stream, wanted) {
  if (wanted) return choose(stream('class'), classes, wanted, 'class');
  const original = stream('class').pick(classes.filter((entry) => !entry.added_later));
  const added = classes.filter((entry) => entry.added_later);
  return added[stream('added class').int(0, classes.length - 1)] || original;
}

// Picks a subrace or subclass by name, or null when the parent has none.
function chooseVariant(rng, parentName, variantNames, library, wanted, label) {
  if (!variantNames.length) {
    if (wanted) throw new OptionError(`${parentName} has no ${label} to choose`);
    return null;
  }
  return byName(library, choose(rng, variantNames, wanted, `${parentName} ${label}`));
}

function chooseLanguages(rng, sources) {
  const known = unique(...sources.map((source) => source.languages || []));
  for (const { additional_languages: extra } of sources) {
    if (extra && extra.number) {
      const options = extra.languages.filter((language) => !known.includes(language));
      known.push(...rng.sample(options, extra.number));
    }
  }
  return known;
}

// A skill granted twice is swapped for a random new one, as the rules allow.
function chooseSkills(rng, race, subrace, charClass, background) {
  const skills = unique(race.skill_bonuses, (subrace && subrace.skill_bonuses) || []);
  const add = (options, howMany) => {
    skills.push(...rng.sample(options.filter((skill) => !skills.includes(skill)), howMany));
  };
  const repeats = background.bonuses.filter((skill) => skills.includes(skill)).length;
  add(background.bonuses, background.bonuses.length);
  add(charClass.proficiency_choices.choices, charClass.proficiency_choices.how_many);
  add(Object.keys(SKILLS), repeats + (race.skill_choices || 0));
  return skills.sort();
}

// Suggests which open ability a rolled total suits, given a class's abilities from
// most to least important. Each ability is worth its place in the standard array,
// and the closest value wins. Ties go to the more important ability.
function suggestAbility(priority, total, open) {
  const distance = (ability) => Math.abs(STANDARD_ARRAY[priority.indexOf(ability)] - total);
  return priority
    .filter((ability) => open.includes(ability))
    .reduce((best, ability) => (distance(ability) < distance(best) ? ability : best));
}

// Scores the player has already rolled are used as they are, Strength first.
function chooseScores(rng, method, given, race, subrace, charClass) {
  let rolled = given || (method === 'standard_array' ? STANDARD_ARRAY : rollStatDice(rng));
  let order = ABILITIES;
  if (!given && method !== 'roll_in_order') {
    rolled = [...rolled].sort((a, b) => b - a);
    order = charClass.stat_weighting;
  }

  const scores = {};
  ABILITIES.forEach((ability, i) => {
    scores[ability] = rolled[order.indexOf(ability)]
      + race.ability_bonuses[i]
      + (subrace ? subrace.ability_bonuses[i] : 0);
  });

  if (race.ability_choices) {
    const options = ABILITIES.filter((ability, i) => !race.ability_bonuses[i]);
    for (const ability of rng.sample(options, race.ability_choices)) scores[ability] += 1;
  }
  return scores;
}

function chooseName(rng, race) {
  const { First_Names: first, Last_Names: last } = names[race.name];
  return `${rng.pick(first)} ${rng.pick(last)}`.trim();
}

function chooseAppearance(rng, race, subrace) {
  const inches = rng.int(race.min_height * 12, race.max_height * 12 + 11);
  const appearance = {
    'Age': `${rng.int(race.min_age, race.max_age)} years old`,
    'Height': `${Math.floor(inches / 12)}ft ${inches % 12}in`,
    'Weight': `${rng.int(race.min_weight, race.max_weight)}kg`,
    'Eyes': rng.pick(appearances.eyes),
    'Hair': `${rng.pick(appearances.hair_colour)} - ${rng.pick(appearances.hair_style)}`,
    'Skin': rng.pick(appearances.skin),
    'Scars': rng.int(1, 5) === 1 ? rng.pick(appearances.scars) : 'None',
    'Distinguishing Marks': rng.int(1, 5) === 1 ? rng.pick(appearances.distinguishing_marks) : 'None',
  };
  if (race.name === 'Dragonborn') {
    appearance.Hair = 'None';
    appearance.Skin = `${subrace.name} scales`;
  }
  return appearance;
}

function choosePersonality(rng, background) {
  const pick = (table) => rng.pick(Object.values(table));
  return {
    'Personality Trait': pick(background.personality_trait),
    'Ideals': pick(background.ideals),
    'Bond': pick(background.bond),
    'Flaws': pick(background.flaws),
  };
}

// Some traits offer a list to pick one from, such as a fighting style.
function chooseTraits(chooser, rng, sources) {
  return sources.flatMap((source) => [
    ...source.traits,
    ...(source.choose_one ? [chooseTrait(chooser, rng, source)] : []),
  ]);
}

function spellCasting(mods, { name, spellcasting }) {
  if (!spellcasting.modifier) return {};
  const attack = PROFICIENCY_BONUS + mods[spellcasting.modifier];
  const limits = spellLimits(name, LEVEL, mods[spellcasting.modifier]);
  return {
    'Modifier': spellcasting.modifier,
    'Spell save DC': 8 + attack,
    'Spell attack modifier': attack,
    'Cantrips': limits.cantrips,
    'First level slots': limits.slots[1],
    ...(limits.known !== null && { 'First level known': limits.known }),
    ...(limits.spellbook !== null && { 'Spellbook': limits.spellbook }),
    ...(limits.prepared !== null && { 'Prepared': limits.prepared }),
    'Ritual Casting': Boolean(progression[name].rituals),
  };
}

function spellList(seed, options, mods, { name, spellcasting }, subclass, racialAbilities, classAbilities) {
  const free = racialSpells(racialAbilities);
  if (!spellcasting.modifier) {
    if (options.known || options.prepared) throw new OptionError(`A level ${LEVEL} ${name} has no spells to choose`);
    return freeSpellList(free, LEVEL);
  }
  const natureCantrip = classAbilities.flatMap((trait) => trait.choices || []).find((choice) => choice.name === 'nature_cantrip');
  return createSpellList({
    class: name,
    subclass: subclass ? subclass.name : undefined,
    level: LEVEL,
    modifier: mods[spellcasting.modifier],
    natureCantrip: natureCantrip && natureCantrip.value,
    free,
    choice: options.spells,
    chosen: { known: options.known, prepared: options.prepared },
    seed,
  }).spells;
}

// Checks raw query values and turns them into options for createCharacter.
function readOptions(query) {
  const options = {};
  for (const key of [...OPTION_NAMES, ...SPELL_PICKS]) {
    const value = query[key];
    if (value === undefined || value === '') continue;
    const longest = SPELL_PICKS.includes(key) ? MAX_SPELL_PICKS_LENGTH : MAX_OPTION_LENGTH;
    if (typeof value !== 'string' || value.length > longest) {
      throw new OptionError(`${key} must be text of ${longest} characters or fewer`);
    }
    options[key] = value;
  }
  if (options.no_evil !== undefined) {
    if (!['true', 'false'].includes(options.no_evil)) throw new OptionError('no_evil must be true or false');
    options.no_evil = options.no_evil === 'true';
  }
  for (const key of SPELL_PICKS.filter((name) => options[name] !== undefined)) {
    options[key] = options[key] === 'none' ? [] : options[key].split(',');
  }
  if (options.scores !== undefined) {
    if (!/^\d{1,2}(,\d{1,2}){5}$/.test(options.scores)) throw new OptionError('scores must be six numbers separated by commas');
    options.scores = options.scores.split(',').map(Number);
  }
  return options;
}

/**
 * Builds a level 1 character. Anything left out is chosen at random.
 *
 * Each part draws from its own random stream, so fixing one choice (say, the
 * race) leaves unrelated parts of a seeded character as they were.
 */
function createCharacter(options = {}) {
  const seed = options.seed || createSeed();
  const stream = (part) => createRng(`${seed}:${part}`);
  const method = options.stat_generation || 'standard_array';
  if (!STAT_METHODS.includes(method)) throw new OptionError(`Unknown stat_generation: ${method}`);
  if (options.spells && !SPELL_CHOICES.includes(options.spells)) throw new OptionError(`Unknown spells: ${options.spells}`);
  if (options.scores) {
    if (method === 'standard_array') throw new OptionError('scores need a rolled stat_generation');
    if (options.scores.length !== 6 || !options.scores.every((score) => Number.isInteger(score) && score >= 3 && score <= 18)) {
      throw new OptionError('scores must be six whole numbers from 3 to 18');
    }
  }
  if (options.subrace && !options.race) throw new OptionError('Choose a race before a subrace');
  if (options.subclass && !options.class) throw new OptionError('Choose a class before a subclass');

  // Asking for an alignment by name overrides no_evil.
  const allowed = options.alignment || options.no_evil === false
    ? alignments
    : alignments.filter((alignment) => !isEvil(alignment));
  const alignment = choose(stream('alignment'), allowed, options.alignment, 'alignment');

  const race = choose(stream('race'), races, options.race, 'race');
  const subrace = chooseVariant(stream('subrace'), race.name, race.subraces, subraces, options.subrace, 'subrace');
  const charClass = chooseClass(stream, options.class);
  const subclass = chooseVariant(stream('subclass'), charClass.name, charClass.subclasses, subclasses, options.subclass, 'subclass');
  const background = choose(stream('background'), backgrounds, options.background, 'background');

  const raceParts = [race, subrace].filter(Boolean);
  const classParts = [charClass, subclass].filter(Boolean);

  const scores = chooseScores(stream('scores'), method, options.scores, race, subrace, charClass);
  const mods = Object.fromEntries(ABILITIES.map((ability) => [ability, modifier(scores[ability])]));
  const proficientSkills = chooseSkills(stream('skills'), race, subrace, charClass, background);
  const languages = chooseLanguages(stream('languages'), raceParts);

  const chooser = createChooser(options, stream);
  const known = { skills: proficientSkills, languages, expertise: [] };
  const settle = (trait) => settleTrait(chooser, known, stream, trait);
  const racialAbilities = chooseTraits(chooser, stream('racial traits'), raceParts).map(settle);
  const classAbilities = chooseTraits(chooser, stream('class traits'), classParts).map(settle);
  chooser.checkAllUsed();
  proficientSkills.sort();
  const skills = skillModifiers(scores, proficientSkills, known.expertise);
  const extraHealth = [...racialAbilities, ...classAbilities]
    .filter((trait) => EXTRA_HEALTH_TRAITS.includes(trait.name)).length;
  const money = stream('money');

  const proficiencies = unique(...[...raceParts, ...classParts].map((part) => part.starting_proficiencies || []));
  const equipment = chooseEquipment(stream('equipment'), charClass.name, proficiencies, race.size);
  const wearer = {
    race: race.name,
    className: charClass.name,
    subclassName: subclass ? subclass.name : 'None',
    traits: classAbilities.map((trait) => trait.name),
  };
  const armour = armourClass(equipment, mods, scores, wearer);
  const { equipped, backpack } = equip(equipment);

  return {
    'Seed': seed,
    'Name': chooseName(stream('name'), race),
    'Level': LEVEL,
    'Race': {
      'Race': race.name,
      'Sub-Race': subrace ? subrace.name : 'None',
      'Description': race.description,
    },
    'Class': {
      'Class': charClass.name,
      'Sub-Class': subclass ? subclass.name : 'None',
      'Description': classParts.map((part) => part.description).join('\n'),
      'Primary Ability': charClass.primary_ability,
    },
    'Alignment': { ...alignment },
    'Background': { 'Name': background.name, 'Description': background.description },
    'Personality': choosePersonality(stream('personality'), background),
    'Ability Scores': scores,
    'Stats': {
      'Proficiency Bonus': PROFICIENCY_BONUS,
      'Hit Die': charClass.hit_die,
      'Max Health': Math.max(1, charClass.hit_die + mods.Constitution + extraHealth),
      'Speed': race.speed - armour.speedLoss,
      'Size': race.size,
      'Armour Class': armour.total,
      'Armour': armour.worn,
      'Stealth Disadvantage': armour.noisy,
      'Initiative': mods.Dexterity,
      'Passive Perception': 10 + skills.Perception,
      'Passive Insight': 10 + skills.Insight,
    },
    'Skills': skills,
    'Proficient Skills': proficientSkills,
    'Expert Skills': known.expertise,
    'Saving Throws': savingThrows(scores, charClass.saving_throws),
    'Proficient Saves': [...charClass.saving_throws],
    'Appearance': chooseAppearance(stream('appearance'), race, subrace),
    'Racial Abilities': racialAbilities,
    'Background Feature': background.feature,
    'Class Abilities': classAbilities,
    'Spell Casting': spellCasting(mods, charClass),
    'Spell List': spellList(seed, options, mods, charClass, subclass, racialAbilities, classAbilities),
    'Weapons': attacks(equipment, mods, proficiencies, wearer),
    'Proficiencies': proficiencies,
    'Tool Proficiencies': unique(charClass.tool_proficiencies || [], background.tool_proficiencies),
    'Languages': languages,
    'Starting Equipment': unique(itemNames(equipment), background.starting_equipment),
    'Equipped': equipped,
    'Backpack': unique(backpack, background.starting_equipment),
    'Money': {
      'Platinum': 0,
      'Gold': money.int(60, 120),
      'Silver': money.int(0, 9),
      'Copper': money.int(0, 9),
    },
  };
}

// Everything a caller can ask for by name.
function listOptions() {
  return {
    races: races.map((race) => ({ name: race.name, subraces: race.subraces })),
    classes: classes.map((entry) => ({
      name: entry.name,
      subclasses: entry.subclasses,
      ability_priority: entry.stat_weighting,
    })),
    backgrounds: backgrounds.map((background) => background.name),
    alignments: alignments.map((alignment) => alignment.Alignment),
    stat_generation: STAT_METHODS,
    spells: SPELL_CHOICES,
  };
}

export { readOptions, createCharacter, listOptions, suggestAbility, CHOICE_NAMES, SPELL_PICKS, OptionError };
