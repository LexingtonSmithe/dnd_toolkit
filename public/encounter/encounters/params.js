import { creatures, dangers, mixes, themes } from './encounter.js';

const choice = (label, list, fallback) => ({ type: 'choice', label, fallback, options: list.map(({ id, name }) => ({ id, name })) });
const integer = (label, min, max, fallback) => ({ type: 'integer', label, min, max, fallback });

export const SCHEMA = {
  level: integer('Level', 1, 20, 3),
  partySize: integer('Players', 1, 8, 4),
  levels: { type: 'levels', label: 'Level of each player' }, // instead of the two above, for a party that isn't all the same
  danger: choice('Danger', dangers, 'moderate'),
  theme: choice('Theme', themes),
  mix: choice('Mix', mixes),
  enemies: { type: 'enemies', label: 'Your own enemies' },
  title: { type: 'text', label: 'Title', max: 64 },
  seed: { type: 'text', label: 'Seed', max: 40, pattern: /^[\w-]+$/ },
};

// What this used to choose as well. Links from then still work, without these.
export const RETIRED = ['place', 'start', 'aim', 'twist', 'hazard', 'rerolls'];

export const MOST_KINDS = 8;
export const MOST_OF_ONE = 30;

export class ParamError extends Error {
  constructor(fields) {
    super('Some options are not valid.');
    this.fields = fields;
  }
}

// "goblin:4,bugbear:1" as [[name, number]], or null if any of it isn't allowed.
function readPairs(raw, allowed, min, max) {
  const pairs = raw.split(',').map((part) => /^([a-z0-9-]+):(\d{1,3})$/.exec(part)).map((match) => match && [match[1], Number(match[2])]);
  const names = pairs.map((pair) => pair?.[0]);
  return pairs.every((pair) => pair && allowed(pair[0]) && pair[1] >= min && pair[1] <= max) && new Set(names).size === names.length ? pairs : null;
}

const READ = {
  choice(rule, value) {
    if (rule.options.some((o) => o.id === value)) return value;
    throw new Error(`Must be one of: ${rule.options.map((o) => o.id).join(', ')}.`);
  },
  integer({ min, max }, value) {
    if (/^\d+$/.test(value) && Number(value) >= min && Number(value) <= max) return Number(value);
    throw new Error(`Must be a whole number from ${min} to ${max}.`);
  },
  levels(_, value) {
    const levels = value.split(',').map((one) => (/^\s*\d{1,2}\s*$/.test(one) ? Number(one) : 0));
    if (levels.length <= SCHEMA.partySize.max && levels.every((one) => one >= SCHEMA.level.min && one <= SCHEMA.level.max)) return levels;
    throw new Error(`Use a level from ${SCHEMA.level.min} to ${SCHEMA.level.max} for each player, such as 3,3,4,5. Up to ${SCHEMA.partySize.max} players.`);
  },
  enemies(_, value) {
    const pairs = readPairs(value, (id) => creatures.has(id), 1, MOST_OF_ONE);
    if (pairs && pairs.length <= MOST_KINDS) return pairs.map(([id, count]) => ({ id, count }));
    throw new Error(`Use enemy:count pairs, such as goblin:4,bugbear:1. Up to ${MOST_KINDS} kinds, and ${MOST_OF_ONE} of each. The ids are in /api/v1/options.`);
  },
  text({ max, pattern }, value) {
    if (value.length <= max && (!pattern || pattern.test(value))) return value;
    throw new Error(`Up to ${max} ${pattern ? 'letters, numbers, dashes or underscores' : 'characters'}.`);
  },
};

/** Checks what was asked for. Anything blank or "random" is rolled. */
export function parseEncounter({ faction, ...input }) {
  // What a theme was called when there were only groups of creatures.
  if (faction && !input.theme) input.theme = faction;
  const fields = {};
  const out = {};
  for (const key of Object.keys(input)) if (!Object.hasOwn(SCHEMA, key) && !RETIRED.includes(key)) fields[key] = 'Unknown option.';
  for (const [key, rule] of Object.entries(SCHEMA)) {
    const raw = Object.hasOwn(input, key) ? input[key] ?? '' : '';
    if (!['string', 'number'].includes(typeof raw)) {
      fields[key] = 'Must be text or a number.';
      continue;
    }
    const value = String(raw).trim();
    if (value === '' || (value === 'random' && rule.type !== 'text')) {
      out[key] = rule.fallback;
      continue;
    }
    try {
      out[key] = READ[rule.type](rule, value);
    } catch (error) {
      fields[key] = error.message;
    }
  }
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}

export const describeEncounter = () => Object.fromEntries(Object.entries(SCHEMA).map(([key, { pattern: _pattern, fallback, ...rule }]) => [key, {
  ...rule, default: fallback ?? null,
  ...(rule.type === 'enemies' && { options: [...creatures.values()].map(({ id, name, cr }) => ({ id, name, cr })) }),
}]));
