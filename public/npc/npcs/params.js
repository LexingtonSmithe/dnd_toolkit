// The options for one person, and checking them.
import { ancestries, people, REROLLABLE, TEXTS, trades } from './npc.js';

const choice = (label, entries) => ({ type: 'choice', label, options: entries.map(({ id, name }) => ({ id, name })) });

export const CHOICES = {
  ancestry: choice('Ancestry', ancestries),
  pronouns: choice('Pronouns', people.pronouns),
  age: choice('Age', people.ages),
  origin: choice('Grew up', people.origins),
  trade: choice('Works in', trades),
  mood: choice('Mood', people.moods),
  disposition: choice('Disposition', people.dispositions),
  power: choice('In a fight', people.powers),
};
export const SCHEMA = {
  ...CHOICES,
  ...Object.fromEntries(Object.entries(TEXTS).map(([key, label]) => [key, { type: 'text', label, max: key === 'name' ? 64 : 200 }])),
  seed: { type: 'text', label: 'Seed', max: 40, pattern: /^[\w-]+$/ },
  rerolls: { type: 'rerolls', label: 'Rerolls' },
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
    } else if (value.length > rule.max || (rule.pattern && !rule.pattern.test(value))) {
      fields[key] = rule.pattern ? `Up to ${rule.max} letters, numbers, dashes or underscores.` : `Up to ${rule.max} characters.`;
    } else out[key] = value;
  }
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}

export const describeNpc = () => Object.fromEntries(Object.entries(SCHEMA).map(([key, { pattern: _pattern, ...rule }]) => [key, rule]));
