import { createRng, createSeed, isOldSeed, rollStatDice } from './utils.js';
import {
  ABILITIES, SKILLS, MAX_LEVEL, proficiencyBonus, modifier, skillModifiers, savingThrows,
} from './character.js';
import { chooseEquipment, removeArmour, armourClass, attacks, equip, itemNames, weaponsCarried, suitsStyle } from './equipment.js';
import { spellLimits } from './spellcasting.js';
import { SPELL_CHOICES, createSpellList, freeSpellList, learnCantrips, racialSpells } from './spelllist.js';
import { CHOICE_NAMES, OptionError, createChooser, chooseTrait, settleTrait, settleFromSpells } from './choices.js';
import { settleImprovement } from './improvements.js';
import { by } from './library/steps.js';
import { improvementsFor, classFeatures, subclassFeatures, grown } from './library/advancement.js';
import names from './library/names.js';
import progression, { subclassGives } from './library/spellcasting.js';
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
  'seed', 'name', 'level', 'race', 'subrace', 'class', 'subclass', 'background', 'alignment', 'stat_generation', 'no_evil', 'exotic', 'scores',
  'spells', 'money',
  ...CHOICE_NAMES,
];
const MAX_OPTION_LENGTH = 64;
const COINS = ['Platinum', 'Gold', 'Silver', 'Copper'];
const MAX_COINS = 999999; // of each kind
// Lists of spell names the player has chosen, separated by commas, or 'none' for an empty list.
const SPELL_PICKS = ['known', 'prepared'];
const MAX_SPELL_PICKS_LENGTH = 1500;
const EXTRA_HEALTH_TRAITS = ['Dwarven Toughness', 'Draconic Resilience']; // 1 hit point a level

// Fighting styles that classes other than the fighter choose from, and when.
const LATER_STYLES = {
  Paladin: { level: 2, styles: ['Defence', 'Dueling', 'Great Weapon Fighting', 'Protection'] },
  Ranger: { level: 2, styles: ['Archery', 'Defence', 'Dueling', 'Two-weapon Fighting'] },
};
const SECOND_STYLE_LEVEL = 10; // for champions
const styleOf = (trait) => trait.name.split(': ')[1];
const allStyles = classes.find((entry) => entry.name === 'Fighter').choose_one;
const laterStyles = (className) => allStyles.filter((style) => LATER_STYLES[className].styles.includes(styleOf(style)));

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

// Exotic races only come up when asked for. They are drawn separately, so that allowing them
// leaves anyone who still gets a standard race as they were. Every race is equally likely.
function chooseRace(stream, wanted, allowExotic) {
  if (wanted) return choose(stream('race'), races, wanted, 'race');
  const standard = stream('race').pick(races.filter((race) => race.type === 'standard'));
  if (!allowExotic) return standard;
  const exotic = races.filter((race) => race.type === 'exotic');
  return exotic[stream('exotic race').int(0, races.length - 1)] || standard;
}

// Picks a subrace or subclass by name, or null when the parent has none. `likely` are the
// ones that can come up at random.
function chooseVariant(rng, parentName, variantNames, library, wanted, label, likely = variantNames) {
  if (!variantNames.length) {
    if (wanted) throw new OptionError(`${parentName} has no ${label} to choose`);
    return null;
  }
  return byName(library, choose(rng, wanted ? variantNames : likely, wanted, `${parentName} ${label}`));
}

const isExoticSubrace = (name) => byName(subraces, name).type === 'exotic';

// Standard races can have exotic subraces, which are drawn in the same way as exotic races.
function chooseSubrace(stream, race, wanted, allowExotic) {
  const exotic = race.subraces.filter(isExoticSubrace);
  const standard = chooseVariant(stream('subrace'), race.name, race.subraces, subraces, wanted, 'subrace', race.subraces.filter((name) => !exotic.includes(name)));
  if (wanted || !allowExotic || !exotic.length) return standard;
  return byName(subraces, exotic[stream('exotic subrace').int(0, race.subraces.length - 1)]) || standard;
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
  if (race.skill_options) add(race.skill_options.choices, race.skill_options.how_many);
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
  // Some races add to any abilities, so these go where the class needs them most.
  (race.ability_increases ?? []).forEach((amount, i) => { scores[charClass.stat_weighting[i]] += amount; });
  return scores;
}

function chooseName(rng, race) {
  const { First_Names: first, Last_Names: last } = names[race.name];
  return `${rng.pick(first)} ${rng.pick(last)}`.trim();
}

// A fresh name to suit a race, for a character who already has one.
const rollName = (raceName) => chooseName(createRng(createSeed()), byName(races, raceName));

function chooseAppearance(rng, race, subrace, growth) {
  const inches = rng.int(race.min_height * 12, race.max_height * 12 + 11) + (growth?.inches ?? 0);
  const appearance = {
    'Age': `${rng.int(race.min_age, race.max_age)} years old`,
    'Height': `${Math.floor(inches / 12)}ft ${inches % 12}in`,
    'Weight': `${rng.int(race.min_weight, race.max_weight) + (growth?.kilos ?? 0)}kg`,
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
  for (const [part, options] of Object.entries({ ...race.looks, ...subrace?.looks })) appearance[part] = rng.pick(options);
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

const castsSpells = ({ name, spellcasting }, level) => Boolean(spellcasting.modifier) && level >= progression[name].starts;

// Words a feature for the character's level, now that some have grown since they gained it.
function describeTrait(trait, level) {
  const grow = grown[trait.name] ?? grown[trait.name.split(': ')[0]];
  const description = typeof trait.description === 'function' ? trait.description({ level }) : trait.description;
  return { ...trait, description: grow && level > 1 && trait.level === undefined ? grow(description, { level }) : description };
}

// Everything the class gives after level 1, in the order it comes. Improvements depend on
// what came before them, so each feature is settled before the next.
function chooseLaterTraits(chooser, stream, known, charClass, subclass, settle) {
  const traits = [];
  const improvements = improvementsFor(charClass.name).filter((from) => from <= known.level);
  const chooseStyle = (choice, options, more) => chooseTrait(chooser, stream(choice), { choice, choose_one: options, ...more });
  const later = LATER_STYLES[charClass.name];
  known.modsAt = { 1: { ...modifiers(known.scores) } };

  for (let now = 2; now <= known.level; now++) {
    if (later?.level === now) {
      traits.push(chooseStyle('fighting_style', laterStyles(charClass.name)));
    }
    const gained = [...classFeatures[charClass.name], ...((subclass && subclassFeatures[subclass.name]) || [])]
      .filter((trait) => trait.level === now);
    for (const trait of gained) {
      const { level, ...rest } = settle(describeTrait(trait, known.level));
      traits.push(rest);
    }
    for (const { skill } of known.laterSkills.filter(({ from }) => from === now)) {
      if (!known.skills.includes(skill)) known.skills.push(skill);
    }
    if (subclass?.name === 'Champion' && now === SECOND_STYLE_LEVEL) {
      const others = allStyles.filter((style) => styleOf(style) !== known.style);
      const suited = others.filter((style) => suitsStyle(known.equipment, styleOf(style), known.size, true));
      const second = chooseStyle('fighting_style_2', allStyles, { suited: suited.length ? suited : others, reserved: [known.style] });
      traits.push({ ...second, name: second.name.replace('Fighting Style', 'Additional Fighting Style') });
    }
    if (improvements.includes(now)) {
      traits.push(settleImprovement(chooser, stream, known, now, improvements.filter((from) => from > now)));
    }
    if (charClass.name === 'Barbarian' && now === 20) {
      for (const ability of ['Strength', 'Constitution']) known.scores[ability] = Math.min(24, known.scores[ability] + 4);
    }
    known.modsAt[now] = modifiers(known.scores);
  }
  return traits;
}

const modifiers = (scores) => Object.fromEntries(ABILITIES.map((ability) => [ability, modifier(scores[ability])]));

function spellCasting(mods, charClass, subclass, level) {
  if (!castsSpells(charClass, level)) return {};
  const { name, spellcasting } = charClass;
  const attack = proficiencyBonus(level) + mods[spellcasting.modifier];
  const limits = spellLimits(name, level, mods[spellcasting.modifier], subclass?.name);
  return {
    'Modifier': spellcasting.modifier,
    'Spell save DC': 8 + attack,
    'Spell attack modifier': attack,
    'Cantrips': limits.cantrips,
    'Slots': limits.slots,
    ...(limits.known !== null && { 'Known': limits.known }),
    ...(limits.spellbook !== null && { 'Spellbook': limits.spellbook }),
    ...(limits.prepared !== null && { 'Prepared': limits.prepared }),
    'Ritual Casting': Boolean(progression[name].rituals),
  };
}

function spellList(seed, options, known, charClass, subclass, classAbilities) {
  const { name, spellcasting } = charClass;
  const { level, free, modsAt } = known;
  if (!castsSpells(charClass, level)) {
    if (options.known || options.prepared) throw new OptionError(`A level ${level} ${name} has no spells to choose`);
    return freeSpellList(free, level);
  }
  const chosen = (choice) => classAbilities.flatMap((trait) => trait.choices || []).find((entry) => entry.name === choice)?.value;
  return createSpellList({
    class: name,
    subclass: subclass ? subclass.name : undefined,
    level,
    modifier: modsAt[level][spellcasting.modifier],
    modifierAt: (now) => modsAt[now][spellcasting.modifier],
    land: known.land,
    natureCantrip: chosen('nature_cantrip'),
    kind: chosen('genie_kind'),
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
  for (const key of ['no_evil', 'exotic'].filter((name) => options[name] !== undefined)) {
    if (!['true', 'false'].includes(options[key])) throw new OptionError(`${key} must be true or false`);
    options[key] = options[key] === 'true';
  }
  if (options.level !== undefined) {
    if (!/^\d{1,2}$/.test(options.level)) throw new OptionError(`level must be a whole number from 1 to ${MAX_LEVEL}`);
    options.level = Number(options.level);
  }
  for (const key of SPELL_PICKS.filter((name) => options[name] !== undefined)) {
    options[key] = options[key] === 'none' ? [] : options[key].split(',');
  }
  if (options.scores !== undefined) {
    if (!/^\d{1,2}(,\d{1,2}){5}$/.test(options.scores)) throw new OptionError('scores must be six numbers separated by commas');
    options.scores = options.scores.split(',').map(Number);
  }
  if (options.money !== undefined) {
    if (!/^\d{1,6}(,\d{1,6}){3}$/.test(options.money)) throw new OptionError(`money must be four whole numbers from 0 to ${MAX_COINS}, separated by commas`);
    options.money = options.money.split(',').map(Number);
  }
  return options;
}

/**
 * Builds a character, at level 1 unless told otherwise. Anything left out is chosen at random.
 *
 * Each part draws from its own random stream, so fixing one choice (say, the
 * race) leaves unrelated parts of a seeded character as they were. In the same way, a
 * higher level adds to what the character had at the one before.
 */
function createCharacter(options = {}) {
  const seed = options.seed || createSeed();
  const stream = (part) => createRng(`${seed}:${part}`);
  const { level = 1 } = options;
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL) {
    throw new OptionError(`level must be a whole number from 1 to ${MAX_LEVEL}`);
  }
  const method = options.stat_generation || 'standard_array';
  if (!STAT_METHODS.includes(method)) throw new OptionError(`Unknown stat_generation: ${method}`);
  if (options.spells && !SPELL_CHOICES.includes(options.spells)) throw new OptionError(`Unknown spells: ${options.spells}`);
  if (options.scores) {
    if (method === 'standard_array') throw new OptionError('scores need a rolled stat_generation');
    if (options.scores.length !== 6 || !options.scores.every((score) => Number.isInteger(score) && score >= 3 && score <= 18)) {
      throw new OptionError('scores must be six whole numbers from 3 to 18');
    }
  }
  if (options.money && (options.money.length !== COINS.length
    || !options.money.every((count) => Number.isInteger(count) && count >= 0 && count <= MAX_COINS))) {
    throw new OptionError(`money must be four whole numbers from 0 to ${MAX_COINS}`);
  }
  if (options.subrace && !options.race) throw new OptionError('Choose a race before a subrace');
  if (options.subclass && !options.class) throw new OptionError('Choose a class before a subclass');

  // Asking for an alignment by name overrides no_evil.
  const allowed = options.alignment || options.no_evil === false
    ? alignments
    : alignments.filter((alignment) => !isEvil(alignment));
  const alignment = choose(stream('alignment'), allowed, options.alignment, 'alignment');

  // In the same way, any race can be asked for by name.
  const race = chooseRace(stream, options.race, options.exotic);
  const subrace = chooseSubrace(stream, race, options.subrace, options.exotic);
  const charClass = chooseClass(stream, options.class);
  const hasSubclass = level >= charClass.subclass_level;
  if (options.subclass && !hasSubclass) {
    throw new OptionError(`${charClass.name}s choose a subclass at level ${charClass.subclass_level}`);
  }
  const likely = charClass.subclasses.filter((name) => !isOldSeed(seed) || !charClass.added_subclasses.includes(name));
  const subclass = hasSubclass
    ? chooseVariant(stream('subclass'), charClass.name, charClass.subclasses, subclasses, options.subclass, 'subclass', likely) : null;
  const background = choose(stream('background'), backgrounds, options.background, 'background');

  const raceParts = [race, subrace].filter(Boolean);
  const classParts = [charClass, subclass].filter(Boolean);
  const growth = race.grows && level >= race.grows.level ? race.grows : undefined;

  const scores = chooseScores(stream('scores'), method, options.scores, race, subrace, charClass);
  const startingSkills = chooseSkills(stream('skills'), race, subrace, charClass, background);
  const languages = chooseLanguages(stream('languages'), raceParts);

  const chooser = createChooser(options, stream);
  const proficiencies = unique(...[...raceParts, ...classParts].map((part) => part.starting_proficiencies || []));

  // What the character has so far. Settling a feature can add to it, or depend on it.
  const known = {
    level,
    className: charClass.name,
    subclassName: subclass?.name,
    priority: charClass.stat_weighting,
    casts: castsSpells(charClass, level),
    size: race.size,
    scores,
    skills: startingSkills,
    laterSkills: [],
    languages,
    expertise: [],
    saves: [...charClass.saving_throws],
    tools: [...raceParts.flatMap((part) => part.tool_proficiencies ?? []), ...(subclass?.tool_proficiencies ?? [])],
    proficiencies: [], // gained after level 1, too late to affect the starting equipment
    feats: [],
    free: [],
  };
  const settle = (trait) => settleTrait(chooser, known, stream, trait);
  const grow = (trait) => describeTrait(trait, level);
  const racialAbilities = chooseTraits(chooser, stream('racial traits'), raceParts)
    .filter((trait) => level >= (trait.level ?? 1)).map(grow).map(settle).map(({ level: from, ...trait }) => trait);
  known.free.push(...racialSpells(racialAbilities));
  known.cantripsAt = (now) => {
    if (options.known || options.spells === 'none') return options.known ?? [];
    const given = subclassGives[subclass?.name] ?? [];
    const taken = [...known.free.filter(({ from }) => from === 1).map(({ spell }) => spell), ...given.map(([, spell]) => spell)];
    return learnCantrips({ class: charClass.name, level: now, taken, choice: options.spells, seed }).map((spell) => spell.name);
  };
  const styled = subclass?.name === 'Champion' && level >= SECOND_STYLE_LEVEL
    ? { ...charClass, reserved: [chooser.picked('fighting_style_2')] } : charClass;
  const firstAbilities = chooseTraits(chooser, stream('class traits'), [styled, ...classParts.slice(1)]).map(grow).map(settle);
  known.style = firstAbilities.find((trait) => trait.name.startsWith('Fighting Style: '))?.name.split(': ')[1];
  // Paladins and rangers learn a style at level 2, but start with what suits the one they are heading for.
  const style = known.style ?? (LATER_STYLES[charClass.name]
    && (options.fighting_style || styleOf(stream('fighting_style').pick(laterStyles(charClass.name)))));
  const equipment = chooseEquipment(stream('equipment'), charClass.name, proficiencies, race.size, [style, options.fighting_style_2]);
  if (race.natural_armour?.instead) removeArmour(equipment);
  known.equipment = equipment;
  known.weapons = weaponsCarried(equipment);
  const settled = [...firstAbilities, ...chooseLaterTraits(chooser, stream, known, charClass, subclass, settle)];
  const mods = known.modsAt[level];
  const list = spellList(seed, options, known, charClass, subclass, settled);
  // Spells the player marked are listed in the order they were learned.
  const bookAt = (now) => {
    const whole = list.filter((spell) => spell.known && !spell.granted_by && spell.level > 0);
    if (now === level) return whole;
    const { Spellbook: size } = spellCasting(known.modsAt[now], charClass, subclass, now);
    if (options.known) return options.known.map((name) => byName(whole, name)).filter(Boolean).slice(0, size);
    return spellList(seed, { spells: options.spells }, { ...known, level: now }, charClass, subclass, settled)
      .filter((spell) => spell.known && !spell.granted_by && spell.level > 0);
  };
  const classAbilities = settled.map((trait) => settleFromSpells(chooser, stream, known, bookAt, trait));
  chooser.checkAllUsed();
  const proficientSkills = known.skills.sort();
  const allProficiencies = unique(proficiencies, known.proficiencies);

  const has = (name) => classAbilities.some((trait) => trait.name === name);
  const bonus = proficiencyBonus(level);
  const untrained = (ability) => {
    if (has('Jack Of All Trades')) return Math.floor(bonus / 2);
    return has('Remarkable Athlete') && ABILITIES.indexOf(ability) < 3 ? Math.ceil(bonus / 2) : 0;
  };
  const skills = skillModifiers(scores, proficientSkills, known.expertise, bonus, untrained);
  if (has('Elegant Courtier')) skills.Persuasion += mods.Wisdom;
  if (has('Otherworldly Glamour')) {
    for (const skill of Object.keys(SKILLS).filter((name) => SKILLS[name] === 'Charisma')) skills[skill] += Math.max(1, mods.Wisdom);
  }
  if (has('Slippery Mind')) known.saves = unique(known.saves, ['Wisdom']);
  if (has('Diamond Soul')) known.saves = [...ABILITIES];
  const saveBonus = has('Aura Of Protection') ? Math.max(1, mods.Charisma) : 0;
  const perLevel = mods.Constitution + (known.feats.includes('Tough') ? 2 : 0)
    + [...racialAbilities, ...classAbilities].filter((trait) => EXTRA_HEALTH_TRAITS.includes(trait.name)).length;
  // The average roll of the hit die, rounded up, for each level after the first.
  const health = Math.max(1, charClass.hit_die + perLevel) + (level - 1) * Math.max(1, charClass.hit_die / 2 + 1 + perLevel);
  const extraSpeed = (has('Fast Movement') ? 10 : 0) + (known.feats.includes('Mobile') ? 10 : 0)
    + (has('Aura Of Alacrity') ? 10 : 0) + (has('Superior Mobility') ? 10 : 0)
    + (has('Unarmoured Movement') ? by(level, [[2, 10], [6, 15], [10, 20], [14, 25], [18, 30]]) : 0);
  const initiative = mods.Dexterity + untrained('Dexterity') + (known.feats.includes('Alert') ? 5 : 0)
    + (racialAbilities.some((trait) => trait.name === 'Hare-Trigger') ? bonus : 0)
    + (has('Aura Of The Sentinel') ? bonus : 0) + (has('Rakish Audacity') ? mods.Charisma : 0)
    + (has('Dread Ambusher') ? mods.Wisdom : 0) + (has('Tactical Wit') ? mods.Intelligence : 0);
  const observant = known.feats.includes('Observant') ? 5 : 0;
  const money = stream('money');
  const coins = options.money ?? [0, money.int(60, 120), money.int(0, 9), money.int(0, 9)];

  const swordsStyle = classAbilities.flatMap((trait) => trait.choices ?? []).find((choice) => choice.name === 'swords_style');
  const wearer = {
    race: race.name,
    naturalArmour: race.natural_armour,
    naturalWeapon: race.natural_weapon,
    className: charClass.name,
    subclassName: subclass ? subclass.name : 'None',
    traits: [
      ...classAbilities.map((trait) => trait.name.replace('Additional Fighting Style', 'Fighting Style')),
      ...(swordsStyle ? [`Fighting Style: ${swordsStyle.value}`] : []),
    ],
    bonus,
    martialDie: `1d${by(level, [[1, 4], [5, 6], [11, 8], [17, 10]])}`,
  };
  const armour = armourClass(equipment, mods, scores, wearer);
  const { equipped, backpack } = equip(equipment, style, race.size);

  return {
    'Seed': seed,
    'Name': options.name?.trim() || chooseName(stream('name'), race),
    'Level': level,
    'Race': {
      'Race': race.name,
      'Sub-Race': subrace ? subrace.name : 'None',
      'Description': raceParts.map((part) => part.description).filter(Boolean).join('\n'),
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
      'Proficiency Bonus': bonus,
      'Hit Die': charClass.hit_die,
      'Max Health': health,
      'Speed': race.speed - armour.speedLoss + extraSpeed,
      'Size': growth?.size ?? race.size,
      'Armour Class': armour.total,
      'Armour': armour.worn,
      'Stealth Disadvantage': armour.noisy,
      'Initiative': initiative,
      'Passive Perception': 10 + skills.Perception + observant,
      'Passive Insight': 10 + skills.Insight,
    },
    'Skills': skills,
    'Proficient Skills': proficientSkills,
    'Expert Skills': known.expertise,
    'Saving Throws': savingThrows(scores, known.saves, bonus, saveBonus),
    'Proficient Saves': known.saves,
    'Appearance': chooseAppearance(stream('appearance'), race, subrace, growth),
    'Racial Abilities': racialAbilities,
    'Background Feature': background.feature,
    'Class Abilities': classAbilities,
    'Spell Casting': spellCasting(mods, charClass, subclass, level),
    'Spell List': list,
    'Weapons': attacks(equipment, mods, allProficiencies, wearer),
    'Proficiencies': allProficiencies,
    'Tool Proficiencies': unique(charClass.tool_proficiencies || [], background.tool_proficiencies, known.tools),
    'Languages': languages,
    'Starting Equipment': unique(itemNames(equipment), background.starting_equipment),
    'Equipped': equipped,
    'Backpack': unique(backpack, background.starting_equipment),
    'Money': Object.fromEntries(COINS.map((coin, i) => [coin, coins[i]])),
  };
}

// Everything a caller can ask for by name.
function listOptions() {
  return {
    races: races.map((race) => ({ name: race.name, type: race.type, subraces: race.subraces, exotic_subraces: race.subraces.filter(isExoticSubrace) })),
    classes: classes.map((entry) => ({
      name: entry.name,
      subclasses: entry.subclasses,
      subclass_level: entry.subclass_level,
      ability_priority: entry.stat_weighting,
    })),
    backgrounds: backgrounds.map((background) => background.name),
    alignments: alignments.map((alignment) => alignment.Alignment),
    stat_generation: STAT_METHODS,
    spells: SPELL_CHOICES,
  };
}

export { readOptions, createCharacter, rollName, listOptions, suggestAbility, CHOICE_NAMES, SPELL_PICKS, MAX_OPTION_LENGTH, COINS, MAX_COINS, OptionError };
