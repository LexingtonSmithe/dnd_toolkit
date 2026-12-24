import { aims, creatures, dangers, factions, hazards, mixes, places, REROLLABLE, starts, twists } from './encounter.js';

const choice = (label, list, fallback) => ({ type: 'choice', label, fallback, options: list.map(({ id, name }) => ({ id, name })) });
const integer = (label, min, max, fallback) => ({ type: 'integer', label, min, max, fallback });

export const SCHEMA = {
  level: integer('Level', 1, 20, 3),
  partySize: integer('Players', 1, 8, 4),
  danger: choice('Danger', dangers, 'moderate'),
  faction: choice('Enemies', factions),
  mix: choice('Mix', mixes),
  place: choice('Place', places),
  start: choice('How it starts', starts),
  aim: choice('What they want', aims),
  twist: choice('Twist', twists),
  hazard: choice('Hazard', hazards),
  enemies: { type: 'enemies', label: 'Your own enemies' },
  title: { type: 'text', label: 'Title', max: 64 },
  seed: { type: 'text', label: 'Seed', max: 40, pattern: /^[\w-]+$/ },
  rerolls: { type: 'rerolls', label: 'Rerolls' },
};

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
  enemies(_, value) {
    const pairs = readPairs(value, (id) => creatures.has(id), 1, MOST_OF_ONE);
    if (pairs && pairs.length <= MOST_KINDS) return pairs.map(([id, count]) => ({ id, count }));
    throw new Error(`Use enemy:count pairs, such as goblin:4,bugbear:1. Up to ${MOST_KINDS} kinds, and ${MOST_OF_ONE} of each. The ids are in /api/v1/options.`);
  },
  rerolls(_, value) {
    const pairs = readPairs(value, (part) => REROLLABLE.includes(part), 0, 999);
    if (pairs) return Object.fromEntries(pairs);
    throw new Error(`Use part:count pairs, such as start:1,twist:2. Parts: ${REROLLABLE.join(', ')}.`);
  },
  text({ max, pattern }, value) {
    if (value.length <= max && (!pattern || pattern.test(value))) return value;
    throw new Error(`Up to ${max} ${pattern ? 'letters, numbers, dashes or underscores' : 'characters'}.`);
  },
};

/** Checks what was asked for. Anything blank or "random" is rolled. */
export function parseEncounter(input) {
  const fields = {};
  const out = {};
  for (const key of Object.keys(input)) if (!Object.hasOwn(SCHEMA, key)) fields[key] = 'Unknown option.';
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
