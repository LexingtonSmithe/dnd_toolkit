// The options for one person, and checking them.
import { ancestries, people, REROLLABLE, ROLE_PARTS, TEXTS, trades, villains } from './npc.js';

const choice = (label, entries) => ({ type: 'choice', label, options: entries.map(({ id, name }) => ({ id, name })) });

export const CHOICES = {
  role: choice('Role', people.roles),
  type: choice('Kind of villain', villains.types),
  ancestry: choice('Ancestry', ancestries),
  pronouns: choice('Pronouns', people.pronouns),
  age: choice('Age', people.ages),
  origin: choice('Grew up', people.origins),
  trade: choice('Works in', trades),
  mood: choice('Mood', people.moods),
  power: choice('In a fight', people.powers),
};
export const SCHEMA = {
  ...CHOICES,
  ...Object.fromEntries(Object.entries(TEXTS).map(([key, label]) => [key, { type: 'text', label, max: key === 'name' ? 64 : 200 }])),
  seed: { type: 'text', label: 'Seed', max: 40, pattern: /^[\w-]+$/ },
  rerolls: { type: 'rerolls', label: 'Rerolls' },
  rolledFor: { type: 'rolledFor', label: 'Rolled for' },
};

export class ParamError extends Error {
  constructor(fields) {
    super('Some options are not valid.');
    this.fields = fields;
  }
}

function parseRerolls(raw) {
  const result = {};
  for (const part of raw.split(',')) {
    const match = /^([a-z]+):(\d{1,3})$/.exec(part);
    if (!match || !REROLLABLE.includes(match[1])) return null;
    result[match[1]] = Number(match[2]);
  }
  return result;
}

function parseRolledFor(raw) {
  const pairs = raw.split(',').map((part) => part.split(':')).filter(([part]) => !['occupation', 'reason', 'power'].includes(part)); // in some older links
  const valid = pairs.every((pair) => pair.length === 2 && ROLE_PARTS.includes(pair[0]) && people.roles.some(({ id }) => id === pair[1]));
  return valid ? Object.fromEntries(pairs) : null;
}

/** Validates input. Anything blank, and any choice of "random", is rolled. */
export function parseNpc(input) {
  const fields = {};
  const out = {};
  for (const key of Object.keys(input)) if (!Object.hasOwn(SCHEMA, key)) fields[key] = 'Unknown option.';
  for (const [key, rule] of Object.entries(SCHEMA)) {
    const raw = Object.hasOwn(input, key) ? input[key] : undefined;
    if (raw !== undefined && raw !== null && !['string', 'number'].includes(typeof raw)) {
      fields[key] = 'Must be text or a number.';
      continue;
    }
    const value = String(raw ?? '').trim();
    if (value === '' || (value === 'random' && rule.type === 'choice')) continue;
    if (rule.type === 'choice') {
      if (rule.options.some((option) => option.id === value)) out[key] = value;
      else fields[key] = `Must be one of: ${rule.options.map((o) => o.id).join(', ')}.`;
    } else if (rule.type === 'rerolls') {
      const parsed = parseRerolls(value);
      if (parsed) out[key] = parsed;
      else fields[key] = `Use part:count pairs, e.g. name:1,drive:2. Parts: ${REROLLABLE.join(', ')}.`;
    } else if (rule.type === 'rolledFor') {
      const parsed = parseRolledFor(value);
      if (parsed) out[key] = parsed;
      else fields[key] = `Use part:role pairs, e.g. mood:ally,drive:ally. Parts: ${ROLE_PARTS.join(', ')}.`;
    } else if (value.length > rule.max || (rule.pattern && !rule.pattern.test(value))) {
      fields[key] = rule.pattern ? `Up to ${rule.max} letters, numbers, dashes or underscores.` : `Up to ${rule.max} characters.`;
    } else out[key] = value;
  }
  if (out.type && out.role !== 'villain') fields.type = 'Only for the role "villain".';
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}

export const describeNpc = () => Object.fromEntries(Object.entries(SCHEMA).map(([key, { pattern: _pattern, ...rule }]) => [key, rule]));
