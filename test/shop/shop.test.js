import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byId, find, idOf } from '../../public/kit/items/items.js';
import { generateNpc } from '../../public/npc/npcs/npc.js';
import { parseNpc } from '../../public/npc/npcs/params.js';
import { toMarkdown } from '../../public/shop/markdown.js';
import { effectsOf, factsOf, keeperLines } from '../../public/shop/sheet.js';
import { CHOICES, ParamError, parseShop } from '../../public/shop/shops/params.js';
import { details, generateShop, menu, readToken, REROLLABLE, rollShop, TEXTS, tokenFor, tokenOf, types } from '../../public/shop/shops/shop.js';

const refused = (query) => {
  try {
    parseShop(query);
  } catch (error) {
    assert.ok(error instanceof ParamError, error);
    return Object.keys(error.fields).sort();
  }
  return [];
};
const all = (shop) => [...(shop.menu ?? []).flatMap(({ lines }) => lines), ...shop.stock, ...shop.treasure];
const every = types.flatMap(({ id: type }) => details.sizes.flatMap(({ id: size }) => details.magic.map(({ id: magic }) => ({ type, size, magic }))));

test('the library is consistent, and everything a shop sells is a real item', () => {
  for (const { options } of Object.values(CHOICES)) assert.equal(new Set(options.map(({ id }) => id)).size, options.length);
  for (const type of types) {
    const stock = [...type.always, ...type.stock];
    assert.equal(new Set(stock).size, stock.length, type.id);
    for (const name of stock) assert.equal(find(name)?.name, name, `${type.id}: ${name}`);
    const insides = type.menu ? details.standings.map(({ id }) => type.inside[id]) : [type.inside];
    assert.ok(insides.every((list) => list.length >= 3) && type.signs.length && type.nouns.length && type.jobs.length, type.id);
    assert.ok(stock.length > details.sizes[0].shelves, type.id);
  }
  for (const key of ['front', 'haggle', 'rule', 'guard', 'customer', 'special', 'trouble', 'talk']) assert.equal(new Set(details[key]).size, details[key].length, key);
});

test('every kind of shop, in every place, is complete', () => {
  for (const [i, options] of every.entries()) {
    const shop = generateShop({ seed: `s${i}`, ...options });
    const about = JSON.stringify([options, shop.name]);
    assert.doesNotMatch(JSON.stringify(shop), /\{\{|undefined|NaN/, about);
    for (const key of Object.keys(TEXTS)) assert.ok(shop[key], `${about}: ${key}`);
    assert.ok(shop.stock.length >= 4, about);
    assert.equal(new Set(all(shop).map(({ key }) => key)).size, all(shop).length, about);
    const { rarities } = details.sizes.find(({ id }) => id === options.size);
    for (const line of all(shop)) {
      assert.ok(line.price > 0 && line.usual > 0 && (line.count === null || line.count > 0), `${about}: ${line.name}`);
      assert.ok(!line.rarity || rarities.includes(line.rarity), `${about}: ${line.name}`);
      assert.equal(readToken(line.token).key, line.key);
      assert.ok(factsOf(line).every((fact) => !/undefined|\[object/.test(fact)), line.name);
    }
    if (options.magic === 'none') assert.equal(shop.treasure.length, 0, about);
  }
});

test('nothing legendary or priceless is on a shelf by accident, and bigger places have more', () => {
  const treasure = (size) => Array.from({ length: 60 }, (_, i) => generateShop({ seed: `m${i}`, type: 'magic', size, magic: 'many' }).treasure);
  const [village, city] = ['village', 'city'].map((size) => treasure(size).flat());
  assert.ok(city.length > village.length);
  assert.ok(village.every(({ item }) => find(item).price <= 600));
  for (const { item } of [...village, ...city]) assert.ok(find(item).list !== 'gamechanging' || find(item).kind === 'Armour', item);
});

test('the same seed is always the same shop, and rolling one part leaves the rest', () => {
  const options = { seed: 'same', type: 'general', size: 'town' };
  assert.deepEqual(rollShop(options), rollShop(options));
  const before = generateShop(options);
  for (const part of REROLLABLE.filter((key) => key !== 'type' && key !== 'size' && key !== 'standing' && !menu.some(({ id }) => id === key))) {
    const changed = Array.from({ length: 12 }, (_, i) => generateShop({ ...options, rerolls: { [part]: i + 1 } }));
    if (!['buys', 'treasure'].includes(part)) assert.ok(changed.some((shop) => JSON.stringify(shop) !== JSON.stringify(before)), part);
    if (!['keeper', 'prices', 'stock', 'magic'].includes(part)) for (const shop of changed) assert.deepEqual([shop.keeper, shop.stock], [before.keeper, before.stock], part);
  }
});

test('locked things stay, swapped things go, and the rest doesn’t move', () => {
  const options = { seed: 'lock', type: 'weapons', size: 'city', magic: 'many' };
  const before = generateShop(options);
  const keys = (shop) => all(shop).map(({ key }) => key).sort();
  const locked = all(before).filter((_, i) => i % 3 === 0).map(({ token }) => token);
  assert.deepEqual(all(generateShop({ ...options, keep: locked })), all(before));
  const later = generateShop({ ...options, seed: 'other', keep: locked });
  for (const token of locked) assert.ok(all(later).some((line) => line.token === token), token);

  const gone = before.stock[2].key;
  const after = generateShop({ ...options, out: [gone] });
  assert.ok(!keys(after).includes(gone));
  assert.equal(after.stock.length, before.stock.length);
  assert.equal(keys(after).filter((key) => !keys(before).includes(key)).length, 1);
  // Swapping everything there is still leaves a full shop.
  const pool = types.find(({ id }) => id === 'armour');
  const out = [...pool.always, ...pool.stock].map((name) => readToken(tokenFor(name, 'x')).key);
  assert.equal(generateShop({ seed: 'x', type: 'armour', size: 'village', out }).stock.length, details.sizes[0].shelves);
  // Something every shop has can be locked as well, without being there twice.
  const potion = generateShop({ seed: 'p', type: 'magic', keep: ['potion-of-healing.3'] });
  assert.deepEqual(potion.treasure.filter(({ item }) => item === 'Potion of Healing').map(({ count }) => count), [3]);
});

test('any item with a price can be added by its name', () => {
  assert.match(tokenFor('rapier', 's'), /^rapier\.\d+$/);
  assert.equal(tokenFor('Weapon, +1 (Dagger)', 's'), 'weapon-1~dagger.1');
  assert.match(tokenFor('Weapon, +1', 's'), /^weapon-1~[a-z-]+\.1$/);
  assert.match(tokenFor('Necklace of Fireballs (3 beads)', 's'), /^necklace-of-fireballs~3-beads/);
  assert.equal(tokenFor('Holy Avenger of Doom', 's'), undefined);
  assert.equal(tokenFor('Luck Blade', 's'), null);
  const lines = all(generateShop({ seed: 's', type: 'food', keep: ['weapon-1~dagger.1', 'necklace-of-fireballs~3-beads.1', 'flame-tongue~longsword.1'] }));
  const line = (item) => { const { name, usual } = lines.find((one) => one.item === item); return [name, usual]; };
  assert.deepEqual(['Weapon, +1', 'Necklace of Fireballs', 'Flame Tongue'].map(line), [['Dagger, +1', 1002], ['Necklace of Fireballs (3 beads)', 960], ['Flame Tongue (Longsword)', 5015]]);
  for (const token of ['nothing', 'luck-blade', 'weapon-1', 'weapon-1~torch', 'torch~dagger', 'torch.x', '']) assert.equal(readToken(token), null, token);
});

test('prices follow how dear the shop is', () => {
  const price = (prices, item) => all(generateShop({ seed: 'd', type: 'weapons', prices, keep: [`${item}.1`] })).find(({ key }) => key === item).price;
  assert.deepEqual(['bargain', 'fair', 'dear', 'robbery'].map((level) => price(level, 'longsword')), [12, 15, 19, 23]);
  assert.equal(price('fair', 'greatclub'), byId('greatclub').price);
  assert.equal(price('bargain', 'whetstone'), 0.01);
});

test('the shopkeeper is somebody the NPC maker makes too', () => {
  for (const { id: type } of types) {
    const { keeper } = generateShop({ seed: 'who', type });
    const { query, ...npc } = keeper;
    assert.deepEqual(generateNpc(parseNpc(query)), npc, type);
  }
  const { keeper } = generateShop({ seed: 'who', type: 'smith', rerolls: { keeper: 2 } });
  const moved = generateShop({ seed: 'elsewhere', type: 'inn', keeper: keeper.seed }).keeper;
  assert.equal(moved.name, keeper.name);
  assert.doesNotThrow(() => parseShop({ seed: 'a'.repeat(40), keeper: generateShop({ seed: 'a'.repeat(40), rerolls: { keeper: 999 } }).keeper.seed }));
});

test('text that is given is used, and follows the shopkeeper', () => {
  const { shop, raw } = rollShop({ seed: 't', name: '{{last}}’s Hole', trouble: 'Rats. {{They}} {{are}} scared of them.' });
  const last = shop.keeper.name.split(' ').at(-1);
  assert.equal(shop.name, `${last}’s Hole`);
  assert.match(shop.trouble, /^Rats\. (She is|He is|They are) scared/);
  assert.equal(raw.name, '{{last}}’s Hole');
});

test('options are checked', () => {
  assert.deepEqual(refused({ type: 'smith', size: 'random', name: ' ', seed: 'ok', keep: 'torch.4,weapon-1~dagger', out: 'rapier', rerolls: 'name:1,keeper:2' }), []);
  assert.deepEqual(refused({ type: 'zoo', seed: 'a b', keep: 'luck-blade', out: 'rapier,rapier.2', rerolls: 'seed:1', name: 'x'.repeat(65), nope: 1, trouble: {} }), ['keep', 'name', 'nope', 'out', 'rerolls', 'seed', 'trouble', 'type']);
  assert.deepEqual(refused({ keep: Array.from({ length: 61 }, () => 'torch').join() }), ['keep']);
  assert.deepEqual(refused({ constructor: 'y' }), ['constructor']);
});

test('the Markdown has everything, with its credits', () => {
  const shop = generateShop({ seed: 'md', type: 'magic', size: 'city', magic: 'many' });
  const text = toMarkdown(shop, ['Credit one.', 'Credit two.'], 'My notes');
  for (const part of [shop.name, shop.trouble, 'My notes', 'Credit one.', 'Credit two.', ...all(shop).map(({ name }) => `| ${name} |`), ...keeperLines(shop).map(([, line]) => line)]) assert.ok(text.includes(part), part);
  assert.doesNotMatch(text, /undefined|\{\{/);
});

const dishes = menu.flatMap(({ items }) => items);
const tavern = (options) => generateShop({ seed: 'inn', type: 'inn', ...options });

test('what is on the menu is complete, and isn’t the name of anything else', () => {
  const ids = dishes.map(({ name }) => idOf(name));
  assert.equal(new Set(ids).size, ids.length);
  for (const [i, { name, price, per, from, to, text }] of dishes.entries()) {
    assert.equal(byId(ids[i]), undefined, name);
    assert.ok(price > 0 && per && text && from >= 1 && from <= to && to <= 4, name);
  }
  for (const { id, sizes, items } of menu) for (const grade of [1, 2, 3, 4]) {
    assert.ok(items.filter(({ from, to }) => grade >= from && grade <= to).length > sizes[2], `${id} ${grade}: New needs something to swap to`);
  }
});

test('a tavern of every size and standing has a full menu that suits it', () => {
  for (const [size, { id }] of details.sizes.entries()) for (const [i, standing] of details.standings.entries()) for (let n = 0; n < 5; n++) {
    const shop = tavern({ seed: `t${n}`, size: id, standing: standing.id });
    assert.equal(shop.standing.id, standing.id);
    assert.deepEqual(shop.menu.map(({ id: part, lines }) => [part, lines.length]), menu.map((part) => [part.id, part.sizes[size]]));
    for (const { lines } of shop.menu) for (const { item } of lines) {
      const { from, to } = dishes.find(({ name }) => name === item);
      assert.ok(i + 1 >= from && i + 1 <= to, `${standing.id}: ${item}`);
    }
  }
  const { menu: board, standing } = generateShop({ seed: 'x', type: 'smith', standing: 'grand' });
  assert.deepEqual([board, standing], [undefined, undefined]);
});

test('each part of a menu can be rolled, swapped and locked without moving the rest', () => {
  const before = tavern({ size: 'town', standing: 'modest' });
  for (const { id } of menu) {
    const rolled = [1, 2, 3, 4].map((turn) => tavern({ size: 'town', standing: 'modest', rerolls: { [id]: turn } }));
    assert.ok(rolled.some((shop) => JSON.stringify(shop.menu) !== JSON.stringify(before.menu)), id);
    for (const shop of rolled) assert.deepEqual([shop.menu.filter((part) => part.id !== id), shop.stock, shop.keeper], [before.menu.filter((part) => part.id !== id), before.stock, before.keeper]);
  }
  const { key } = before.menu[1].lines[0];
  const swapped = tavern({ size: 'town', standing: 'modest', out: [key] });
  assert.ok(!all(swapped).some((line) => line.key === key));
  assert.equal(swapped.menu[1].lines.length, before.menu[1].lines.length);
  const kept = tavern({ seed: 'other', standing: 'rough', keep: ['the-royal-suite'] });
  assert.equal(kept.menu[2].lines.filter(({ name }) => name === 'The royal suite').length, 1);
  assert.equal(tokenFor('the royal suite', 's'), 'the-royal-suite');
  assert.ok(!all(generateShop({ seed: 'x', type: 'smith', keep: ['the-royal-suite'] })).some(({ name }) => name === 'The royal suite'));
});

test('the Markdown has the menu, and what it does apart from it', () => {
  const shop = tavern({ standing: 'rough', keep: ['bottom-of-the-barrel'] });
  const [before, after] = toMarkdown(shop, ['Credit.'], '').split('## What the menu does');
  for (const { lines } of shop.menu) for (const { name, text } of lines) assert.ok(before.includes(`**${name}**`) && before.includes(text), name);
  for (const { effect } of effectsOf(shop)) assert.ok(after.includes(effect) && !before.includes(effect));
});

test('a typed price or count stays with the item, whatever the shop charges', () => {
  const line = (options, key) => all(generateShop({ seed: 'e', type: 'weapons', ...options })).find((one) => one.key === key);
  for (const prices of ['bargain', 'robbery']) {
    const { price, usual, count } = line({ prices, keep: ['longsword.0@1250'] }, 'longsword');
    assert.deepEqual([price, usual, count], [12.5, 15, 0]);
  }
  assert.equal(line({ keep: ['longsword.3@0'] }, 'longsword').price, 0);
  // Without a count, it is the one that was rolled.
  assert.equal(line({ keep: ['longsword@5'] }, 'longsword').count, line({ keep: ['longsword'] }, 'longsword').count);
  assert.ok(factsOf(line({ keep: ['longsword.3@100'] }, 'longsword')).includes('Usually 15 gp.'));
  for (const token of ['longsword', 'longsword.3', 'longsword@5', 'weapon-1~dagger.1@123456']) assert.equal(tokenOf(readToken(token)), token);
  // The rest of the shop stays as it was.
  const [before, after] = [[], ['longsword.3@100']].map((keep) => all(generateShop({ seed: 'e', type: 'weapons', keep })).filter(({ key }) => key !== 'longsword'));
  assert.deepEqual(after, before);
});

test('something without a usual price can be sold once it is given one', () => {
  assert.equal(readToken('luck-blade'), null);
  assert.equal(tokenFor('Luck Blade', 's', 30000), 'luck-blade.1@3000000');
  const shop = generateShop({ seed: 's', type: 'smith', keep: ['luck-blade.1@3000000', 'censer.1@500'] });
  const [blade] = shop.treasure.filter(({ item }) => item === 'Luck Blade');
  assert.deepEqual([blade.price, blade.usual], [30000, null]);
  assert.ok(factsOf(blade).includes('No usual price.'));
  assert.ok(shop.stock.some(({ item, price }) => item === 'Censer' && price === 5));
});

const own = [
  { name: 'Grandfather’s axe', price: 7.5, count: 1, text: 'New head | new handle.', part: 'stock' },
  { name: 'Rat on a stick', price: 0.02, per: 'stick', text: 'Fresh.', part: 'food' },
  { name: 'The Eye of Nobody', price: 900, part: 'treasure' },
];

test('things of the DM’s own go where they belong, and stay when the rest changes', () => {
  const parsed = parseShop({ own: JSON.stringify(own) }).own;
  assert.deepEqual(parsed, own);
  const names = (lines) => lines.filter((line) => line.own !== undefined).map(({ name }) => name);
  for (const seed of ['a', 'b']) {
    const inn = tavern({ seed, own: parsed, magic: 'none' });
    assert.deepEqual([names(inn.stock), names(inn.menu.find(({ id }) => id === 'food').lines), names(inn.treasure)], own.map(({ name }) => [name]));
    // A smith has no menu, so the food goes with the stock.
    const smith = generateShop({ seed, type: 'smith', own: parsed });
    assert.deepEqual(names(smith.stock), ['Rat on a stick', 'Grandfather’s axe']);
    assert.deepEqual(smith.stock.filter((line) => line.own === undefined), generateShop({ seed, type: 'smith' }).stock);
  }
  const text = toMarkdown(tavern({ own: parsed }), ['Credit.'], '');
  for (const part of ['| Grandfather’s axe: New head \\| new handle. | 1 | 7 gp 5 sp |', '- **Rat on a stick**, 2 cp per stick. Fresh.', '| The Eye of Nobody | – | 900 gp |']) assert.ok(text.includes(part), part);
  assert.doesNotMatch(text, /undefined/);
});

test('things of the DM’s own are checked', () => {
  const item = { name: 'x', price: 1 };
  const bad = [
    '{', '{}', 'null', '[null]', '[[]]', '[1]', ...[
      [{ name: 'x' }], [{ price: 1 }], [{ ...item, name: ' ' }], [{ ...item, name: 'x'.repeat(81) }], [{ ...item, name: 5 }], [{ ...item, price: -1 }], [{ ...item, price: '1' }], [{ ...item, price: 1e8 }],
      [{ ...item, count: 1.5 }], [{ ...item, count: 1000 }], [{ ...item, text: 'x'.repeat(301) }], [{ ...item, per: 'x'.repeat(21) }], [{ ...item, part: 'cellar' }], [{ ...item, html: 'x' }], Array(31).fill(item),
    ].map((list) => JSON.stringify(list)),
  ];
  for (const text of bad) assert.deepEqual(refused({ own: text }), ['own'], text.slice(0, 80));
  assert.deepEqual(refused({ own: JSON.stringify(Array(30).fill(item)), keep: 'luck-blade.1@5' }), []);
});
