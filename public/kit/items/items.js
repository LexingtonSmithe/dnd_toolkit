// Every item, mundane and magic, with what it usually costs. docs/items.md explains each field.
import beyond from './beyond.js';
import hoard from './magic.js';
import mundane from './mundane.js';
import { prices, unpriced } from './prices.js';
import trade from './trade.js';

const priced = new Map(Object.entries(prices).flatMap(([list, items]) => Object.entries(items).map(([name, cost]) => [name, { list, ...(typeof cost === 'number' ? { price: cost } : cost) }])));

function withPrice(item) {
  // Its own entry comes first, then the one for its family.
  for (const name of [item.name, item.family]) {
    if (priced.has(name)) return { ...item, price: null, ...priced.get(name), ...((item.kind === 'Weapon' || item.kind === 'Armour') && { plusBase: true }) };
    if (unpriced[name]) return { ...item, price: null, note: unpriced[name] };
  }
  return { ...item, price: null };
}

export { mundane, trade };
export const magic = [...hoard, ...beyond].map(withPrice).sort((a, b) => (a.name < b.name ? -1 : 1));

const plain = (name) => name.toLowerCase().replace(/[’']/g, '').trim();
const names = new Map();
for (const item of [...mundane, ...magic, ...trade]) {
  const name = plain(item.name);
  if (!names.has(name)) names.set(name, item);
}
// "Rations" is "Rations (1 day)", unless something else has that name.
for (const item of [...mundane, ...magic]) {
  const short = plain(item.name).replace(/ \(.*\)$/, '');
  if (!names.has(short)) names.set(short, item);
}
/** An item by its name, whatever its capitals and apostrophes, or undefined. */
export const find = (name) => names.get(plain(name));

/** The least and the most it costs in gold pieces, or null if it has no price. */
export function priceRange({ price, prices: each }) {
  const all = each ? Object.values(each) : [price];
  return typeof all[0] === 'number' ? [Math.min(...all), Math.max(...all)] : null;
}

/** What a magic item costs along with the weapon or armour it is made from, which the list leaves out. `base` is a name, for items that can be made from several. */
export function fullPrice(item, base = item.base) {
  if (!item.plusBase || typeof item.price !== 'number') return item.price;
  const made = base && find(base);
  if (!made?.weapon && !made?.armour) throw new Error(`${item.name} needs a weapon or armour to be made from`);
  return item.price + made.price;
}

/** 1500 is "1,500 gp", 0.05 is "5 cp" and 12.5 is "12 gp 5 sp". */
export function coins(gold) {
  const copper = Math.round(gold * 100);
  const parts = [[Math.floor(copper / 100), 'gp'], [Math.floor(copper / 10) % 10, 'sp'], [copper % 10, 'cp']];
  return parts.filter(([count]) => count).map(([count, coin]) => `${count.toLocaleString('en-GB')} ${coin}`).join(' ') || '0 gp';
}

const COPPER = { cp: 1, sp: 10, gp: 100, pp: 1000 };
/** The other way: "12 gp 5 sp" is 12.5. A number by itself is gold. Null if it isn't a price, or is over ten million. */
export function gold(text) {
  const typed = text.trim().toLowerCase().replace(/,(?=\d{3})/g, '');
  if (!/^(?:\d{1,9}(?:\.\d+)?|(?:\d{1,9}(?:\.\d+)? ?(?:cp|sp|gp|pp) ?)+)$/.test(typed)) return null;
  const copper = [...typed.matchAll(/(\d+(?:\.\d+)?) ?([csgp]p)?/g)].reduce((sum, [, count, coin = 'gp']) => sum + Number(count) * COPPER[coin], 0);
  return copper <= 1e9 ? Math.round(copper) / 100 : null;
}

/** A short name for a link: "Weapon, +1" is "weapon-1". */
export const idOf = (name) => plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ids = new Map([...mundane, ...magic, ...trade].map((item) => [idOf(item.name), item]));
export const byId = (id) => ids.get(id);
