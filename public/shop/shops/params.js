// The options for one shop, and checking them.
import { details, PARTS, readToken, REROLLABLE, TEXTS, types } from './shop.js';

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
  own: { type: 'own', label: 'Your own items' },
  seed: seed('Seed'),
  rerolls: { type: 'rerolls', label: 'Rerolls' },
};
const MOST_ITEMS = 60;
export const OWN = { most: 30, name: 80, per: 20, text: 300, price: 1e7, count: 999 };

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

/** Things the DM made up, as JSON: [{ name, price, per, count, text, part }]. Only the name and the price are needed. */
function parseOwn(raw) {
  let list;
  try {
    list = JSON.parse(raw);
  } catch {
    return null;
  }
  const words = (value, max) => value === undefined || typeof value === 'string' && value.trim() !== '' && value.length <= max;
  const fits = (item) => item && typeof item === 'object' && Object.keys(item).every((key) => ['name', 'price', 'per', 'count', 'text', 'part'].includes(key))
    && item.name !== undefined && words(item.name, OWN.name) && words(item.per, OWN.per) && words(item.text, OWN.text)
    && typeof item.price === 'number' && item.price >= 0 && item.price <= OWN.price
    && (item.count === undefined || Number.isInteger(item.count) && item.count >= 0 && item.count <= OWN.count)
    && (item.part === undefined || PARTS.includes(item.part));
  return Array.isArray(list) && list.length <= OWN.most && list.every(fits) ? list.map((item) => ({ ...item, price: Math.round(item.price * 100) / 100 })) : null;
}

const PARSERS = { items: parseItems, own: parseOwn, rerolls: parseRerolls };
const HELP = {
  items: `Up to ${MOST_ITEMS} different items with a price, by id.`,
  own: `JSON with up to ${OWN.most} items, each with a name and a price in gold.`,
  rerolls: `Use part:count pairs, e.g. name:1,stock:2. Parts: ${REROLLABLE.join(', ')}.`,
};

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
      const parsed = PARSERS[rule.type](value);
      if (parsed) out[key] = parsed;
      else fields[key] = HELP[rule.type];
    }
  }
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}
