// Settles the features that ask the player to choose something. Each choice is made
// at random unless the caller picked an option, and is listed on the feature so that
// it can be changed.
import {
  languages, enemies, humanoids, HUMANOIDS, terrains, dragons, knowledgeSkills, natureSkills, druidCantrips,
} from './library/choices.js';

// Every choice a caller can make, by the name used in links and the API. A choice
// comes after any other that decides its options.
const CHOICE_NAMES = [
  'fighting_style', 'high_elf_cantrip', 'dragon_ancestor', 'favoured_terrain',
  'favoured_enemy', 'enemy_kind_1', 'enemy_kind_2', 'enemy_language',
  'nature_skill', 'nature_cantrip',
  'knowledge_skill_1', 'knowledge_skill_2', 'knowledge_language_1', 'knowledge_language_2',
  'expertise_1', 'expertise_2',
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
  // options from most to least wanted, and is random when left out.
  function choose(slots, options, order = stream(slots[0].name).sample(options, options.length)) {
    const values = slots.map(({ name, label }) => {
      used.add(name);
      if (picks[name] && !options.includes(picks[name])) throw new OptionError(`Unknown ${label.toLowerCase()}: ${picks[name]}`);
      return picks[name];
    });
    const picked = values.filter(Boolean);
    if (new Set(picked).size < picked.length) throw new OptionError(`${picked[0]} can only be chosen once`);
    const isFree = (option) => !values.includes(option);
    slots.forEach((slot, i) => {
      if (!values[i]) values[i] = isFree(order[i]) ? order[i] : order.find(isFree);
    });
    return slots.map(({ name, label }, i) => ({
      name, label, value: values[i], options: options.filter((option) => option === values[i] || isFree(option)),
    }));
  }

  function checkAllUsed() {
    const unused = CHOICE_NAMES.find((name) => picks[name] && !used.has(name));
    if (unused) throw new OptionError(`This character has no ${unused} to choose`);
  }

  return { choose, checkAllUsed };
}

// Takes one trait from a list such as "Fighting Style: Archery", offering the part
// after the colon as the options.
function chooseTrait({ choose }, rng, { choice, choose_one: traits }) {
  const optionOf = (trait) => trait.name.split(': ')[1];
  const label = traits[0].name.split(': ')[0];
  const choices = choose([{ name: choice, label }], traits.map(optionOf), [optionOf(rng.pick(traits))]);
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

  'Natural Explorer': ({ choose }) => ({
    choices: choose([{ name: 'favoured_terrain', label: 'Terrain' }], terrains),
  }),

  'Favoured Enemy': ({ choose }, known) => {
    const choices = choose([{ name: 'favoured_enemy', label: 'Enemy' }], Object.keys(enemies));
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
    return { choices };
  },

  'Acolyte Of Nature': ({ choose }, known, stream) => {
    const [skill] = choose([{ name: 'nature_skill', label: 'Skill' }], natureSkills, newFirst(natureSkills, known.skills, stream('nature_skill')));
    const [cantrip] = choose([{ name: 'nature_cantrip', label: 'Cantrip' }], Object.keys(druidCantrips));
    if (!known.skills.includes(skill.value)) known.skills.push(skill.value);
    return { choices: [skill, cantrip], extra: `${cantrip.value}: ${druidCantrips[cantrip.value]}` };
  },

  'Blessings Of Knowledge': ({ choose }, known, stream) => {
    const skills = choose([
      { name: 'knowledge_skill_1', label: 'First skill' }, { name: 'knowledge_skill_2', label: 'Second skill' },
    ], knowledgeSkills, newFirst(knowledgeSkills, known.skills, stream('knowledge_skill_1')));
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

  'Expertise': ({ choose }, known) => {
    const choices = choose([
      { name: 'expertise_1', label: 'First' }, { name: 'expertise_2', label: 'Second' },
    ], [...known.skills, THIEVES_TOOLS]);
    known.expertise.push(...choices.map(({ value }) => value).filter((value) => value !== THIEVES_TOOLS));
    return { choices };
  },
};

function settleTrait(chooser, known, stream, trait) {
  if (!Object.hasOwn(SETTLE, trait.name)) return trait;
  const { choices, extra } = SETTLE[trait.name](chooser, known, stream);
  return { ...trait, description: [trait.description, extra].filter(Boolean).join('\n'), choices };
}

export { CHOICE_NAMES, OptionError, createChooser, chooseTrait, settleTrait };
