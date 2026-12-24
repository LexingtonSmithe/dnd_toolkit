// Settles the features that ask the player to choose something. Each choice is made
// at random unless the caller picked an option, and is listed on the feature so that
// it can be changed.
import { SKILLS, MAX_LEVEL } from './character.js';
import spells from './library/spells.js';
import { suggestFeatAbility } from './improvements.js';
import { pools, boons } from './library/options.js';
import {
  languages, enemies, humanoids, HUMANOIDS, terrains, dragons, knowledgeSkills, natureSkills, druidCantrips,
} from './library/choices.js';

const numbered = (name, count) => Array.from({ length: count }, (_, i) => `${name}_${i + 1}`);
const IMPROVEMENT_LEVELS = [4, 6, 8, 10, 12, 14, 16, 19]; // for any class

// Every choice a caller can make, by the name used in links and the API. A choice
// comes after any other that decides its options.
const CHOICE_NAMES = [
  'fighting_style', 'high_elf_cantrip', 'dragon_ancestor', 'favoured_terrain',
  'favoured_enemy', 'enemy_kind_1', 'enemy_kind_2', 'enemy_language',
  'nature_skill', 'nature_cantrip',
  'genie_kind', ...numbered('subclass_spell', 2), 'subclass_skill',
  'knowledge_skill_1', 'knowledge_skill_2', 'knowledge_language_1', 'knowledge_language_2',
  'favoured_terrain_2', 'favoured_terrain_3', 'favoured_enemy_2', 'enemy_language_2', 'favoured_enemy_3', 'enemy_language_3',
  ...numbered('lore_skill', 3), 'expertise_1', 'expertise_2', 'expertise_3', 'expertise_4',
  'fighting_style_2', 'swords_style', 'storm_aura', ...numbered('arcane_shot', 6), ...numbered('rune', 5), 'circle_land', 'pact_boon',
  ...numbered('metamagic', 4), ...numbered('invocation', 8), ...numbered('infusion', 12),
  'hunters_prey', 'defensive_tactics', 'multiattack', 'hunters_defence',
  ...IMPROVEMENT_LEVELS.flatMap((level) => [
    `improvement_${level}`, ...numbered(`ability_${level}`, 2), ...(level === 4 ? ['practised_ability'] : []), // gained at level 5
  ]),
  ...numbered('mastered_spell', 2), ...numbered('signature_spell', 2),
];

const THIEVES_TOOLS = 'Thieves\' tools';

// Thrown when the caller asks for something that doesn't exist.
class OptionError extends Error {}

/**
 * `picks` holds what the caller asked for. `stream` makes a random stream by name.
 */
function createChooser(picks, stream) {
  const used = new Set();

  // Fills one or more slots from the same options, without repeats. `order` lists the
  // options from most to least wanted, and is random when left out. `reserved` lists what
  // has been taken by a choice made elsewhere.
  function choose(slots, options, { order = stream(slots[0].name).sample(options, options.length), reserved = [] } = {}) {
    const values = slots.map(({ name, label }) => {
      used.add(name);
      if (picks[name] && !options.includes(picks[name])) throw new OptionError(`Unknown ${label.toLowerCase()}: ${picks[name]}`);
      return picks[name];
    });
    const picked = values.filter(Boolean);
    const repeat = picked.find((value, i) => picked.indexOf(value) < i || reserved.includes(value));
    if (repeat) throw new OptionError(`${repeat} can only be chosen once`);
    const isFree = (option) => options.includes(option) && !values.includes(option) && !reserved.includes(option);
    slots.forEach((slot, i) => {
      if (!values[i]) values[i] = isFree(order[i]) ? order[i] : order.find(isFree) ?? options.find(isFree);
    });
    return slots.map(({ name, label }, i) => ({
      name, label, value: values[i], options: options.filter((option) => option === values[i] || isFree(option)),
    }));
  }

  // Fills slots gained at different levels from one list. Each has its own `order`, so
  // gaining another never changes the ones before.
  function chooseInTurn(slots, options) {
    const choices = [];
    slots.forEach((slot, i) => {
      const reserved = [...choices.map((choice) => choice.value), ...slots.slice(i + 1).map((later) => picks[later.name])];
      choices.push(...choose([slot], options, { order: slot.order, reserved }));
    });
    const taken = choices.map((choice) => choice.value);
    return choices.map((choice) => ({
      ...choice, options: options.filter((option) => option === choice.value || !taken.includes(option)),
    }));
  }

  function checkAllUsed() {
    const unused = CHOICE_NAMES.find((name) => picks[name] && !used.has(name));
    if (unused) throw new OptionError(`This character has no ${unused} to choose`);
  }

  return { choose, chooseInTurn, checkAllUsed, picked: (name) => picks[name] };
}

// Takes one trait from a list such as "Fighting Style: Archery", offering the part
// after the colon as the options. `suited` lists the traits that can come up at random.
function chooseTrait({ choose }, rng, { choice, choose_one: traits, suited = traits, reserved }) {
  const optionOf = (trait) => trait.name.split(': ')[1];
  const label = traits[0].name.split(': ')[0];
  const choices = choose([{ name: choice, label }], traits.map(optionOf), { order: [optionOf(rng.pick(suited))], reserved });
  return { ...traits.find((trait) => optionOf(trait) === choices[0].value), choices };
}

// Puts the options that would teach the character something new first.
function newFirst(options, known, rng) {
  const order = rng.sample(options, options.length);
  return [...order.filter((option) => !known.includes(option)), ...order.filter((option) => known.includes(option))];
}

// How to settle each feature that asks for a choice. They can add to the character's
// skills, languages and expertise as they go.
const SETTLE = {
  'Dragon Ancestor': ({ choose }, known) => {
    if (!known.languages.includes('Draconic')) known.languages.push('Draconic');
    return { choices: choose([{ name: 'dragon_ancestor', label: 'Dragon' }], dragons) };
  },

  'Natural Explorer': ({ choose, chooseInTurn, picked }, known, stream) => {
    const extra = [6, 10].filter((from) => known.level >= from).map((from, i) => `favoured_terrain_${i + 2}`);
    const first = choose([{ name: 'favoured_terrain', label: 'Terrain' }], terrains, { reserved: extra.map(picked) });
    const rest = terrains.filter((terrain) => terrain !== first[0].value);
    return {
      choices: [...first, ...chooseInTurn(extra.map((name, i) => ({
        name, label: `${['Second', 'Third'][i]} terrain`, order: stream(name).sample(terrains, terrains.length),
      })), rest)],
    };
  },

  'Favoured Enemy': ({ choose, chooseInTurn, picked }, known, stream) => {
    const extra = [6, 14].filter((from) => known.level >= from).map((from, i) => i + 2);
    const names = extra.map((number) => `favoured_enemy_${number}`);
    const choices = choose([{ name: 'favoured_enemy', label: 'Enemy' }], Object.keys(enemies), { reserved: names.map(picked) });
    let taught = enemies[choices[0].value];
    if (choices[0].value === HUMANOIDS) {
      const kinds = choose([
        { name: 'enemy_kind_1', label: 'First kind' }, { name: 'enemy_kind_2', label: 'Second kind' },
      ], Object.keys(humanoids));
      choices.push(...kinds);
      taught = [...new Set(kinds.flatMap((kind) => humanoids[kind.value]))];
    }
    const fresh = taught.filter((language) => !known.languages.includes(language));
    if (fresh.length) {
      const [language] = choose([{ name: 'enemy_language', label: 'Language' }], fresh);
      known.languages.push(language.value);
      choices.push(language);
    }
    // Later enemies leave out humanoids, which would need two kinds each.
    const kinds = Object.keys(enemies).filter((kind) => kind !== HUMANOIDS && kind !== choices[0].value);
    chooseInTurn(names.map((name, i) => ({
      name, label: `${['Second', 'Third'][i]} enemy`, order: stream(name).sample(Object.keys(enemies), Object.keys(enemies).length),
    })), kinds).forEach((enemy, i) => {
      choices.push(enemy);
      const unknown = enemies[enemy.value].filter((language) => !known.languages.includes(language));
      if (!unknown.length) return;
      const [language] = choose([{ name: `enemy_language_${extra[i]}`, label: 'Language' }], unknown);
      known.languages.push(language.value);
      choices.push(language);
    });
    return { choices };
  },

  'Acolyte Of Nature': ({ choose }, known, stream) => {
    const [skill] = choose([{ name: 'nature_skill', label: 'Skill' }], natureSkills, { order: newFirst(natureSkills, known.skills, stream('nature_skill')) });
    const [cantrip] = choose([{ name: 'nature_cantrip', label: 'Cantrip' }], Object.keys(druidCantrips));
    if (!known.skills.includes(skill.value)) known.skills.push(skill.value);
    return { choices: [skill, cantrip], extra: `${cantrip.value}: ${druidCantrips[cantrip.value]}` };
  },

  'Blessings Of Knowledge': ({ choose }, known, stream) => {
    const skills = choose([
      { name: 'knowledge_skill_1', label: 'First skill' }, { name: 'knowledge_skill_2', label: 'Second skill' },
    ], knowledgeSkills, { order: newFirst(knowledgeSkills, known.skills, stream('knowledge_skill_1')) });
    const learned = choose([
      { name: 'knowledge_language_1', label: 'First language' }, { name: 'knowledge_language_2', label: 'Second language' },
    ], languages.filter((language) => !known.languages.includes(language)));
    for (const { value } of skills) {
      if (!known.skills.includes(value)) known.skills.push(value);
      known.expertise.push(value);
    }
    known.languages.push(...learned.map(({ value }) => value));
    return { choices: [...skills, ...learned] };
  },

  // Two to begin with, and two more later. Rogues can pick their tools instead of a skill.
  'Expertise': ({ choose, picked }, known) => {
    const options = known.className === 'Rogue' ? [...known.skills, THIEVES_TOOLS] : [...known.skills];
    const first = [{ name: 'expertise_1', label: 'First' }, { name: 'expertise_2', label: 'Second' }];
    const more = known.level >= (known.className === 'Rogue' ? 6 : 10)
      ? [{ name: 'expertise_3', label: 'Third' }, { name: 'expertise_4', label: 'Fourth' }] : [];
    const choices = choose(first, options, { reserved: more.map(({ name }) => picked(name)) });
    if (more.length) choices.push(...choose(more, options, { reserved: choices.map(({ value }) => value) }));
    const taken = choices.map(({ value }) => value);
    known.expertise.push(...taken.filter((value) => value !== THIEVES_TOOLS));
    return {
      choices: choices.map((choice) => ({
        ...choice, options: choice.options.filter((option) => option === choice.value || !taken.includes(option)),
      })),
    };
  },

  'Bonus Proficiencies': ({ choose }, known) => {
    const choices = choose(numbered('lore_skill', 3).map((name, i) => ({ name, label: ['First', 'Second', 'Third'][i] })),
      Object.keys(SKILLS).filter((skill) => !known.skills.includes(skill)));
    known.skills.push(...choices.map(({ value }) => value));
    return { choices };
  },

  // Chosen before level 3, when the first spells arrive.
  'Circle Spells': ({ choose }, known) => {
    const choices = choose([{ name: 'circle_land', label: 'Land' }], terrains);
    known.land = choices[0].value;
    return { choices };
  },

  'Practised Chef': ({ choose }, known) => {
    const options = ['Constitution', 'Wisdom'].filter((ability) => known.scores[ability] < 20);
    if (!options.length) return {};
    const choices = choose([{ name: 'practised_ability', label: 'Ability' }], options, {
      order: [suggestFeatAbility(known.scores, known.priority, options)],
    });
    known.scores[choices[0].value] += 1;
    return { choices, extra: `+1 ${choices[0].value}. The scores on this sheet already include this.` };
  },

  'Pact Boon': ({ choose }, known, stream) => {
    const choices = choose([{ name: 'pact_boon', label: 'Boon' }], Object.keys(boons));
    known.boon = choices[0].value;
    const by = `Warlock (${known.boon})`;
    if (known.boon === 'Pact Of The Chain') known.free.push({ spell: 'Find Familiar', by, from: 3 });
    if (known.boon === 'Pact Of The Tome') {
      // Anything the character has, or will learn later, would be a waste here.
      const mine = [...known.cantripsAt(MAX_LEVEL), ...known.free.map(({ spell }) => spell)];
      const cantrips = spells.filter((spell) => spell.level === 0).map((spell) => spell.name);
      const fresh = stream('book of shadows').sample(cantrips, cantrips.length).filter((name) => !mine.includes(name));
      known.free.push(...fresh.slice(0, 3).map((spell) => ({ spell, by, from: 3 })));
    }
    return { choices, extra: boons[known.boon] };
  },
};

// Features that choose from the wizard's spellbook, so they have to wait for it. `slots`
// says what level of spell each choice takes.
const FROM_SPELLBOOK = {
  'Spell Mastery': {
    from: 18,
    slots: [1, 2].map((level) => ({ name: `mastered_spell_${level}`, label: `Level ${level} spell`, level })),
  },
  'Signature Spells': {
    from: 20,
    slots: [{ name: 'signature_spell_1', label: 'First', level: 3 }, { name: 'signature_spell_2', label: 'Second', level: 3 }],
  },
};

// `bookAt` gives the spells in the book at a level. Each choice is made from the book as it
// was when the feature arrived, though the player can change it to anything learned since.
function settleFromSpells({ choose, picked }, stream, known, bookAt, trait) {
  if (!Object.hasOwn(FROM_SPELLBOOK, trait.name)) return trait;
  const { from, slots } = FROM_SPELLBOOK[trait.name];
  const namesOf = (book, level) => book.filter((spell) => spell.level === level).map((spell) => spell.name);
  const choices = [];
  slots.forEach(({ level, ...slot }, i) => {
    const options = namesOf(bookAt(known.level), level);
    const then = namesOf(bookAt(from), level);
    const reserved = [...choices.map(({ value }) => value), ...slots.slice(i + 1).map(({ name }) => picked(name))];
    if (!options.some((option) => !reserved.includes(option))) return;
    choices.push(...choose([slot], options, { order: stream(slot.name).sample(then, then.length), reserved }));
  });
  const taken = choices.map(({ value }) => value);
  return choices.length ? {
    ...trait,
    choices: choices.map((choice) => ({ ...choice, options: choice.options.filter((option) => option === choice.value || !taken.includes(option)) })),
  } : trait;
}

// Fills a feature's choices from one of the lists in options.js. What each choice was
// decided from is fixed by the level it was made at, so levelling up only ever adds more.
function settlePool({ chooseInTurn }, known, stream, { pool, at, ...trait }) {
  const { choice, label, options } = pools[pool];
  const open = (level) => options
    .filter((option) => level >= (option.level ?? 1) && (!option.needs || option.needs(known, level)))
    .map((option) => option.name);
  const slots = at.filter((from) => known.level >= from).map((from, i) => {
    const name = at.length > 1 ? `${choice}_${i + 1}` : choice;
    const then = open(from);
    return { name, label: at.length > 1 ? `${label} ${i + 1}` : label, order: stream(name).sample(then, then.length) };
  });
  const choices = chooseInTurn(slots, open(known.level));
  const chosen = choices.map(({ value }) => options.find((option) => option.name === value));
  // Kept until the level they arrive, so they can't affect a choice made before then.
  chosen.forEach(({ skills = [] }, i) => known.laterSkills.push(...skills.map((skill) => ({ skill, from: at[i] }))));
  const worded = (description) => (typeof description === 'function' ? description({ level: known.level }) : description);
  const lines = chosen.map(({ name, description }) => `${name}: ${worded(description)}`);
  return {
    ...trait,
    description: `${trait.description}\n${lines.length > 1 ? ['You have:', ...lines.map((line) => `* ${line}`)].join('\n') : `${lines[0]}.`}`,
    choices,
  };
}

// The spells offered by a feature's `choose_spells`, by the name of the option: either
// `options` itself, or every cantrip of the class in `cantrips_of`.
function spellsOffered({ options, cantrips_of: className }) {
  return options ?? Object.fromEntries(spells
    .filter((spell) => spell.level === 0 && spell.classes.includes(className)).map((spell) => [spell.name, spell.name]));
}

// Settles any skill or spells that a subclass's feature lets the player choose.
function settleGiven({ choose }, known, stream, { choose_skills: skills, choose_spells: given, ...trait }) {
  const choices = [];
  if (skills) {
    const [skill] = choose([{ name: 'subclass_skill', label: 'Skill' }], skills, { order: newFirst(skills, known.skills, stream('subclass_skill')) });
    known.skills = [...new Set([...known.skills, skill.value])];
    choices.push(skill);
  }
  if (given) {
    const offered = spellsOffered(given);
    const mine = known.free.map(({ spell }) => spell);
    const options = Object.keys(offered).filter((option) => !mine.includes(offered[option]));
    const slots = numbered('subclass_spell', given.count).map((name, i) => ({
      name, label: given.count > 1 ? `${given.label} ${i + 1}` : given.label,
    }));
    const picked = choose(slots, options);
    const by = `${known.className} (${known.subclassName})`;
    known.free.push(...picked.map(({ value }) => ({ spell: offered[value], by, from: trait.level ?? 1, from_subclass: true })));
    choices.push(...picked);
  }
  return choices.length ? { ...trait, choices } : trait;
}

// Things a feature can make the character proficient in, or double their proficiency with.
const GAINS = ['skills', 'expertise', 'saves', 'tools', 'proficiencies'];

function settleTrait(chooser, known, stream, trait) {
  const settled = { ...settleGiven(chooser, known, stream, settleChoice(chooser, known, stream, trait)) };
  for (const key of GAINS.filter((name) => settled[name])) {
    known[key] = [...new Set([...known[key], ...settled[key]])];
    delete settled[key];
  }
  return settled;
}

function settleChoice(chooser, known, stream, trait) {
  if (trait.pool) return settlePool(chooser, known, stream, trait);
  if (!Object.hasOwn(SETTLE, trait.name)) return trait;
  const { choices, extra } = SETTLE[trait.name](chooser, known, stream);
  return { ...trait, description: [trait.description, extra].filter(Boolean).join('\n'), ...(choices && { choices }) };
}

export { CHOICE_NAMES, OptionError, createChooser, chooseTrait, settleTrait, spellsOffered, settleFromSpells };
