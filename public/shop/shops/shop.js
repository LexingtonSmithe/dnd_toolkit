// Makes one shop: its stock from public/kit/items/ and its shopkeeper from the NPC maker. Nothing in this folder needs a page.
import { byId as itemById, coins, find, fullPrice, idOf, magic as treasures, mundane } from '../../kit/items/items.js';
import { newSeed, pick, shuffle, stream } from '../../kit/random.js';
import { people, render, rollNpc } from '../../npc/npcs/npc.js';
import details from './library/details.js';
import menu from './library/menu.js';
import types from './library/types.js';

export { details, menu, types };

/** The parts that are plain text. Each can be given instead of rolled. */
export const TEXTS = {
  name: 'Name', front: 'Outside', inside: 'Inside', buys: 'Buys', purse: 'Can spend', haggle: 'Haggling', rule: 'House rule', guard: 'Guarded by', customer: 'Also here', special: 'Not on show', trouble: 'Trouble', talk: 'Gossip',
};
/** What can be rolled again. `keeper` is the whole shopkeeper. */
export const REROLLABLE = ['type', 'size', 'standing', 'prices', 'magic', 'keeper', 'stock', 'treasure', ...menu.map(({ id }) => id), ...Object.keys(TEXTS)];

const byId = (list, id) => list.find((entry) => entry.id === id);
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');
const label = ({ id, name }) => ({ id, name });

// ---------- Things on the shelves ----------
// Each is a token: the item's id, what it is made from or which piece it is, and how many there are. "weapon-1~dagger.1" is one +1 dagger.

/** What is on a tavern's menu, by id. */
const dishes = new Map(menu.flatMap(({ items }) => items).map((item) => [idOf(item.name), item]));

const WEAPONS = mundane.filter(({ weapon, name }) => weapon && !['Lance', 'Net', 'Blowgun'].includes(name));
const ARMOUR = mundane.filter(({ armour }) => armour?.base);
const named = (list, ...names) => list.filter(({ name }) => names.includes(name));
const SWORDS = named(WEAPONS, 'Greatsword', 'Longsword', 'Rapier', 'Scimitar', 'Shortsword');
const AXES = named(WEAPONS, 'Battleaxe', 'Greataxe', 'Handaxe');
const HEAVY = ARMOUR.filter(({ armour }) => armour.proficiency !== 'Light Armour');
const MADE_FROM = {
  'any': WEAPONS, 'any sword': SWORDS, 'any axe': AXES, 'any axe or sword': [...AXES, ...SWORDS], 'any sword that deals slashing damage': SWORDS.filter(({ weapon }) => weapon.type === 'Slashing'),
  'light, medium, or heavy': ARMOUR, 'medium or heavy': HEAVY, 'medium or heavy, but not hide': HEAVY.filter(({ name }) => name !== 'Hide Armour'),
};

/** The kinds that one item comes in, as ids, or none. */
function kindsOf(item) {
  if (item.prices) return Object.keys(item.prices).map(idOf);
  return item.plusBase && !item.base ? (MADE_FROM[item.madeFrom] ?? []).map(({ name }) => idOf(name)) : [];
}

export function readToken(token) {
  const [, id, kind, count] = /^([a-z0-9-]+)(?:~([a-z0-9-]+))?(?:\.(\d{1,3}))?$/.exec(token) ?? [];
  const item = itemById(id) ?? dishes.get(id);
  if (!item || item.price === null && !item.prices) return null;
  const kinds = kindsOf(item);
  if (kinds.length ? !kinds.includes(kind) : kind) return null;
  return { id, kind, item, count: count ? Number(count) : null, key: kind ? `${id}~${kind}` : id };
}

/** Cheaper things are in bigger piles. Services, food and rooms aren't counted. */
function countOf(key, item, seed) {
  if (item.section || ['Service', 'Food and drink', 'Lodging'].includes(item.kind) || item.name.startsWith('Stabling')) return null;
  const roll = stream(seed, `count:${key}`)();
  const upTo = item.rarity ? (item.list === 'consumable' && item.price <= 200 ? 4 : item.list === 'consumable' && item.price <= 600 ? 2 : 1)
    : item.price < 1 ? 30 : item.price <= 5 ? 12 : item.price <= 30 ? 6 : item.price <= 100 ? 3 : 1;
  return 1 + Math.floor(roll * upTo);
}
const withCount = (key, seed) => {
  const { item } = readToken(key);
  const count = countOf(key, item, seed);
  return count ? `${key}.${count}` : key;
};

/** A name that can be typed, such as "Weapon, +1 (Dagger)", as a token. Undefined if there is no such thing, and null if it has no price. */
export function tokenFor(typed, seed) {
  const [, name, kind] = /^(.*?)(?: \(([^()]*)\))?$/.exec(typed.trim());
  const item = find(typed) ?? find(name) ?? dishes.get(idOf(typed));
  if (!item) return undefined;
  if (item.price === null && !item.prices) return null;
  const kinds = kindsOf(item);
  const id = idOf(item.name);
  const which = kinds.length ? (kinds.includes(idOf(kind ?? '')) ? idOf(kind) : pick(seed, `kind:${id}`, kinds)) : null;
  return withCount(which ? `${id}~${which}` : id, seed);
}

/** Prices that aren't the usual ones come out round. */
function charge(price, times) {
  if (times === 1) return price;
  const copper = Math.max(1, Math.round(price * 100 * times));
  const step = copper < 100 ? 1 : copper < 1000 ? 10 : copper < 100000 ? 100 : 1000;
  return Math.round(copper / step) * step / 100;
}

function lineOf(token, times) {
  const { item, kind, count, key } = readToken(token);
  const base = item.plusBase && kind ? itemById(kind).name : undefined;
  const piece = item.prices && Object.keys(item.prices).find((name) => idOf(name) === kind);
  const usual = piece ? item.prices[piece] : fullPrice(item, base);
  const plus = /^(?:Weapon|Armour), (\+\d)$/.exec(item.name);
  const name = plus ? `${base}, ${plus[1]}` : base ?? piece ? `${item.name} (${base ?? piece})` : item.count ? `${item.name} (${item.count})` : item.name;
  const { text, effect } = item.section ? item : {};
  return { token, key, item: item.name, name, count, price: charge(usual, times), usual, per: piece ? undefined : item.per, ...(item.rarity && { rarity: item.rarity }), ...(text && { text }), ...(effect && { effect }) };
}

/** What a shop has of one sort: what is kept, then as many as fit from the deck. What was swapped out only comes back when there is nothing else. */
function shelf(deck, size, kept, out) {
  const left = deck.filter((key) => !out.includes(key));
  const chosen = [...left, ...out.filter((key) => deck.includes(key))].slice(0, size);
  const keptKeys = kept.map((token) => readToken(token).key);
  return [...kept, ...chosen.filter((key) => !keptKeys.includes(key))];
}

// ---------- The shop ----------

/** `shop` is the finished shop, and `raw` has each text before {{they}} and {{last}} are filled in, to give back later. */
export function rollShop(params = {}) {
  const seed = params.seed ?? newSeed();
  const { rerolls = {}, keep = [], out = [] } = params;
  const turn = (key) => rerolls[key] ?? 0;
  const choose = (key, list, part = key) => pick(seed, `shop:${key}`, list, turn(part));

  const type = byId(types, params.type) ?? choose('type', types);
  const size = byId(details.sizes, params.size) ?? choose('size', details.sizes);
  const standing = type.menu ? byId(details.standings, params.standing) ?? choose('standing', details.standings) : null;
  const prices = byId(details.prices, params.prices) ?? byId(details.prices, choose('prices', ['fair', 'fair', 'fair', 'bargain', 'dear', 'robbery']));
  const magic = byId(details.magic, params.magic) ?? byId(details.magic, choose('magic', type.magic.usual));

  // The shopkeeper has a seed of their own, which makes the same person in the NPC maker.
  const keeperSeed = params.keeper ?? `${seed.slice(0, 32)}${turn('keeper') ? `-k${turn('keeper')}` : ''}`;
  const query = { seed: keeperSeed, trade: type.trade, occupation: pick(keeperSeed, `job:${type.id}`, type.jobs) };
  const { npc } = rollNpc(query);
  const { words } = byId(people.pronouns, npc.pronouns.id);

  const kept = keep.map((token) => readToken(token)).filter(Boolean).map(({ key, count }) => (count ? `${key}.${count}` : key));
  const isTreasure = (token) => Boolean(readToken(token).item.rarity);
  const wanted = (list) => list.map(idOf).filter((id) => magic.id !== 'none' || !isTreasure(id));
  const deck = [...wanted(type.always), ...shuffle(seed, `shop:stock:${turn('stock')}`, wanted(type.stock))];
  const isDish = (token) => Boolean(readToken(token).item.section);
  const isGoods = (token) => !isDish(token) && (!isTreasure(token) || deck.includes(readToken(token).key));
  const goods = shelf(deck, Math.ceil(size.shelves * (type.shelves ?? 1)), kept.filter(isGoods), out);

  const { kinds: sorts = [], names, more = 1 } = type.magic;
  // Nobody finds these on a shelf by accident. The DM can still add one.
  const suits = (item) => (item.price !== null || item.prices) && size.rarities.includes(item.rarity) && (item.list !== 'gamechanging' || item.kind === 'Armour')
    && (sorts.includes(item.kind) || Boolean(names?.test(item.name)));
  const hoard = treasures.filter((item) => suits(item) && !deck.includes(idOf(item.name))).flatMap((item) => {
    const id = idOf(item.name);
    const kinds = kindsOf(item);
    const keys = kinds.length ? shuffle(seed, `shop:kinds:${id}`, kinds).slice(0, 2).map((kind) => `${id}~${kind}`) : [id];
    return keys.filter((key) => (item.prices ? lineOf(key, 1).usual : item.price) <= size.most);
  });
  const treasure = shelf(shuffle(seed, `shop:treasure:${turn('treasure')}`, hoard), Math.round(size.magic[magic.id] * more), kept.filter((token) => !isGoods(token) && !isDish(token)), out);

  const [low, high] = size.purse.map((gold) => gold * type.wealth);
  const rolled = {
    name: () => {
      const names = [`{{last}}’s ${choose('noun', type.nouns, 'name')}`, `The ${choose('adjective', details.adjectives, 'name')} ${choose('sign', type.signs, 'name')}`];
      return choose('style', [names[0], names[0], names[1], names[1], names[1], `{{last}} and ${choose('family', details.families, 'name')}`], 'name');
    },
    front: () => choose('front', details.front),
    inside: () => choose('inside', standing ? type.inside[standing.id] : type.inside),
    buys: () => type.buys,
    purse: () => `about ${coins(Math.round((low + (high - low) * choose('purse', [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1])) / 5) * 5)}`,
    ...Object.fromEntries(['haggle', 'rule', 'guard', 'customer', 'special', 'trouble', 'talk'].map((key) => [key, () => choose(key, details[key])])),
  };
  const fill = (text) => render(text, { ...words, They: capital(words.they), last: npc.name.split(' ').at(-1) });
  const raw = Object.fromEntries(Object.keys(TEXTS).map((key) => [key, params[key] || rolled[key]()]));
  const text = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, fill(value)]));

  const kind = [npc.build, npc.age.id === 'adult' ? null : npc.age.name.toLowerCase()].filter(Boolean).join(', ');
  const { they, are } = words;
  const lines = (tokens) => tokens.map((token) => lineOf(readToken(token).count ? token : withCount(token, seed), prices.times)).sort((a, b) => a.price - b.price || (a.name < b.name ? -1 : 1));
  const grade = details.standings.indexOf(standing) + 1;
  const board = type.menu && menu.map(({ id, name, sizes, items }) => {
    const served = items.filter(({ from, to }) => grade >= from && grade <= to);
    const order = [...served.filter((item) => item.always), ...shuffle(seed, `shop:menu:${id}:${turn(id)}`, served.filter((item) => !item.always))];
    const mine = kept.filter((token) => readToken(token).item.section === id);
    return { id, name, lines: lines(shelf(order.map((item) => idOf(item.name)), sizes[details.sizes.indexOf(size)], mine, out)) };
  });
  const shop = {
    seed, ...text, type: label(type), size: label(size), ...(standing && { standing: label(standing) }), prices: label(prices), magic: label(magic),
    // Ready to read out.
    impression: [text.front, text.inside, `${type.where} is ${article(kind)} ${kind} ${npc.ancestry.name.toLowerCase()} with ${npc.look}. ${capital(they)} ${are} wearing ${npc.clothes}.`, `“${npc.greeting}”`].join('\n\n'),
    keeper: { ...npc, query },
    ...(board && { menu: board }),
    stock: lines(goods.filter((token) => !isTreasure(token))), treasure: lines([...goods, ...treasure].filter(isTreasure)),
  };
  return { shop, raw };
}

export const generateShop = (params) => rollShop(params).shop;
