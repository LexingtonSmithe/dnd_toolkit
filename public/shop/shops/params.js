// The options for one shop, and checking them.
import { details, readToken, REROLLABLE, TEXTS, types } from './shop.js';

const choice = (label, entries) => ({ type: 'choice', label, options: entries.map(({ id, name }) => ({ id, name })) });
const seed = (label) => ({ type: 'text', label, max: 40, pattern: /^[\w-]+$/ });

export const CHOICES = {
  type: choice('Sells', types),
  size: choice('Where', details.sizes),
  standing: choice('Standing', details.standings), // only taverns have one
  prices: choice('Prices', details.prices),
  magic: choice('Magic', details.magic),
};
export const SCHEMA = {
  ...CHOICES,
  ...Object.fromEntries(Object.entries(TEXTS).map(([key, label]) => [key, { type: 'text', label, max: key === 'name' ? 64 : 300 }])),
  keeper: seed('Shopkeeper'),
  keep: { type: 'items', label: 'Locked stock' },
  out: { type: 'items', label: 'Swapped stock' },
  seed: seed('Seed'),
  rerolls: { type: 'rerolls', label: 'Rerolls' },
};
const MOST_ITEMS = 60;

export class ParamError extends Error {
  constructor(fields) {
    super('Some options are not valid.');
    this.fields = fields;
  }
}

function parseRerolls(raw) {
  const pairs = raw.split(',').map((part) => /^([a-z]+):(\d{1,3})$/.exec(part));
  return pairs.every((pair) => pair && REROLLABLE.includes(pair[1])) ? Object.fromEntries(pairs.map(([, part, count]) => [part, Number(count)])) : null;
}
function parseItems(raw) {
  const tokens = raw.split(',').slice(0, MOST_ITEMS + 1);
  const keys = tokens.map((token) => readToken(token)?.key);
  return tokens.length <= MOST_ITEMS && keys.every(Boolean) && new Set(keys).size === keys.length ? tokens : null;
}

/** Validates input. Anything blank, and any choice of "random", is rolled. */
export function parseShop(input) {
  const fields = {};
  const out = {};
  for (const [key, raw] of Object.entries(input)) {
    const rule = Object.hasOwn(SCHEMA, key) ? SCHEMA[key] : null;
    const value = ['string', 'number'].includes(typeof raw) ? String(raw).trim() : raw ?? '';
    if (!rule) fields[key] = 'Unknown option.';
    else if (typeof value !== 'string') fields[key] = 'Must be text or a number.';
    else if (value === '' || (value === 'random' && rule.type === 'choice')) continue;
    else if (rule.type === 'choice') {
      if (rule.options.some((option) => option.id === value)) out[key] = value;
      else fields[key] = `Must be one of: ${rule.options.map(({ id }) => id).join(', ')}.`;
    } else if (rule.type === 'text') {
      if (value.length <= rule.max && (!rule.pattern || rule.pattern.test(value))) out[key] = value;
      else fields[key] = rule.pattern ? `Up to ${rule.max} letters, numbers, dashes or underscores.` : `Up to ${rule.max} characters.`;
    } else {
      const parsed = (rule.type === 'items' ? parseItems : parseRerolls)(value);
      if (parsed) out[key] = parsed;
      else fields[key] = rule.type === 'items' ? `Up to ${MOST_ITEMS} different items with a price, by id.` : `Use part:count pairs, e.g. name:1,stock:2. Parts: ${REROLLABLE.join(', ')}.`;
    }
  }
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}
