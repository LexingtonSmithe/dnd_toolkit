import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armours, kits, SHIELD_BONUS, weapons } from '../../public/character/generator/library/equipment.js';
import beyond from '../../public/kit/items/beyond.js';
import hoard from '../../public/kit/items/magic.js';
import { byId, coins, find, fullPrice, gold, idOf, magic, mundane, priceRange, trade } from '../../public/kit/items/items.js';
import { LISTS, prices, unpriced } from '../../public/kit/items/prices.js';

test('every item has a name of its own, a kind and what it does or is', () => {
  for (const items of [mundane, magic, trade]) assert.equal(new Set(items.map(({ name }) => name)).size, items.length);
  for (const { name, kind } of [...mundane, ...magic, ...trade]) assert.ok(name && kind, name);
  for (const { name, rarity, text } of magic) {
    assert.match(rarity, /^(Common|Uncommon|Rare|Very rare|Legendary|Artifact)$/, name);
    assert.ok(text, name);
  }
});

test('every price is for an item there is, and every magic item has a price or a reason', () => {
  assert.deepEqual(Object.keys(prices), Object.keys(LISTS));
  const known = new Set([...hoard, ...beyond].flatMap(({ name, family }) => [name, family]));
  const named = [...Object.values(prices).flatMap(Object.keys), ...Object.keys(unpriced)];
  assert.deepEqual(named.filter((name) => !known.has(name)), []);
  assert.equal(new Set(named).size, named.length);
  assert.deepEqual(magic.filter((item) => !priceRange(item) && !item.note).map(({ name }) => name), []);
  for (const { name } of beyond) assert.ok(magic.some((item) => item.name === name && item.list), `${name} is only there for its price`);
});

test('an item has its own price before its family’s', () => {
  assert.equal(find('Ring of Fire Resistance').price, 6000);
  assert.equal(find('Crystal Ball').price, 50000);
  assert.equal(find('Crystal Ball of Telepathy').price, null);
  assert.deepEqual(priceRange(find('Necklace of Fireballs')), [300, 7680]);
  assert.deepEqual(priceRange(find('Potion of Healing')), [50, 50]);
  assert.equal(priceRange(find('Luck Blade')), null);
});

test('a magic weapon or suit of armour costs what it is made from as well', () => {
  assert.equal(fullPrice(find('Sun Blade')), 12015);
  assert.equal(fullPrice(find('Dwarven Plate')), 10500);
  assert.equal(fullPrice(find('Weapon, +1'), 'Dagger'), 1002);
  assert.equal(fullPrice(find('Bag of Holding')), 4000);
  assert.throws(() => fullPrice(find('Weapon, +1')), /made from/);
  for (const { base, name } of magic) if (base) assert.ok(find(base)?.weapon ?? find(base)?.armour, name);
});

test('weapons and armour are the same as the character maker’s', () => {
  for (const [name, { category, ...stats }] of Object.entries(weapons)) {
    if (category === 'Cooking') continue; // a chef's own
    const { weapon } = find(name);
    assert.equal(weapon.category, category, name);
    // The character maker counts a dart as a melee weapon that is thrown.
    for (const [key, value] of Object.entries(stats)) if (name !== 'Dart' || key !== 'kind') assert.equal(weapon[key], value, `${name}: ${key}`);
  }
  for (const [name, stats] of Object.entries(armours)) assert.deepEqual({ maxDexterity: Infinity, ...find(name).armour }, stats, name);
  assert.equal(find('Shield').armour.bonus, SHIELD_BONUS);
});

test('what characters start with can be looked up', () => {
  const things = Object.entries(kits).filter(([name]) => name !== 'Chef').flatMap(([, { always, choices }]) => [always, ...choices.flat()].flat())
    .map((item) => (Array.isArray(item) ? item[0] : item)).filter((item) => typeof item === 'string').map((item) => item.replace('20 bolts', 'Crossbow bolts').replace(/^20 /, ''));
  const kinds = ['Arcane focus', 'Druidic focus', 'A holy symbol']; // any of several
  assert.deepEqual([...new Set(things)].filter((name) => !kinds.includes(name) && !find(name)), []);
  for (const { contents = [], name } of mundane) for (const [thing] of contents) assert.ok(find(thing), `${name}: ${thing}`);
});

test('barding costs four times what the armour does', () => {
  const barding = mundane.filter(({ name }) => name.startsWith('Barding'));
  assert.equal(barding.length, 12);
  for (const { name, price, weight } of barding) {
    const kind = name.slice(9);
    const armour = find(kind)?.armour ? find(kind) : find(`${kind} armour`);
    assert.deepEqual([price, weight], [armour.price * 4, armour.weight * 2], name);
  }
});

test('coins are written as few as they can be', () => {
  assert.deepEqual([1500, 10, 0.5, 0.05, 12.5, 1000.2, 1.25].map(coins), ['1,500 gp', '10 gp', '5 sp', '5 cp', '12 gp 5 sp', '1,000 gp 2 sp', '1 gp 2 sp 5 cp']);
});

test('every item has an id of its own, to go in a link', () => {
  const all = [...mundane, ...magic, ...trade];
  assert.equal(new Set(all.map(({ name }) => idOf(name))).size, all.length);
  for (const item of all) assert.equal(byId(idOf(item.name)), item);
});

test('the text is in British spelling', () => {
  assert.doesNotMatch(JSON.stringify([mundane, magic, trade]), /armor|\bcolor|gray|\bcenter|defense|jeweler|traveler|marvelous|paralyz|canceled/i);
});

test('every row of a table in the rules is whole', () => {
  for (const { name, text } of magic) for (const row of (text ?? '').split('\n').filter((line) => line.startsWith('|'))) assert.match(row, /^\|.*\|$/, name);
});

test('a typed price is read, and anything else is refused', () => {
  const prices = { '5': 5, '2.5': 2.5, '1,500 gp': 1500, '12 GP 5 sp': 12.5, '3sp': 0.3, '1gp2sp': 1.2, '2 pp': 20, '7 cp': 0.07, '0': 0, '1.25 gp': 1.25 };
  for (const [text, price] of Object.entries(prices)) assert.equal(gold(text), price, text);
  for (const text of ['', 'free', '-5', '5 gold', 'gp', '5 6', '1e5', '99999999999', '20000000', '5 gp each']) assert.equal(gold(text), null, text);
  for (const price of [0, 0.01, 1.25, 1000.2, 12345.67]) assert.equal(gold(coins(price)), price);
});
