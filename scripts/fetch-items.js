// Writes the items in the open rules to public/kit/items/mundane.js and magic.js.
// Run it with `npm run items`. The text is from the System Reference Document 5.1 (CC BY 4.0). What magic items cost is in prices.js beside them, which is written by hand.
import { writeFile } from 'node:fs/promises';

const API = 'https://www.dnd5eapi.co';
const get = async (path, tries = 4) => {
  const response = await fetch(API + path);
  if (response.ok) return response.json();
  if (tries < 1) throw new Error(`${response.status} for ${path}`);
  await new Promise((done) => { setTimeout(done, 2000); });
  return get(path, tries - 1);
};
async function all(kind) {
  const { results } = await get(`/api/2014/${kind}`);
  const items = [];
  for (let i = 0; i < results.length; i += 6) items.push(...await Promise.all(results.slice(i, i + 6).map(({ url }) => get(url))));
  return items;
}

// Where the source differs from the rules it was copied from.
const CORRECTIONS = {
  'caltrops': { name: 'Caltrops (bag of 20)', cost: { quantity: 1, unit: 'gp' } },
  'spike-iron': { name: 'Iron spikes', quantity: 10, cost: { quantity: 1, unit: 'gp' } },
  'barding-ring-mail': { cost: { quantity: 120, unit: 'gp' } },
  'saddle-exotic': { weight: 40 },
  'staff-of-the-python': { rarity: { name: 'Uncommon' } },
  'staff-of-swarming-insects': { rarity: { name: 'Rare' } },
};
// In the rules, but not in the source.
const MISSING = [1, 2, 3].map((bonus) => ({
  index: `shield-${bonus}`, name: `Shield, +${bonus}`, equipment_category: { name: 'Armor' }, rarity: { name: ['Uncommon', 'Rare', 'Very Rare'][bonus - 1] }, variants: [],
  desc: ['Armor (shield)', `While holding this shield, you have a +${bonus} bonus to AC. This bonus is in addition to the shield's normal bonus to AC.`],
}));

const WORDS = [['armor', 'armour'], ['color', 'colour'], ['favor', 'favour'], ['vapor(?=s?\\b)', 'vapour'], ['gray', 'grey'], ['centered', 'centred'], ['center', 'centre'], ['defense', 'defence'], ['jewelry', 'jewellery'], ['jeweler', 'jeweller'],
  ['traveler', 'traveller'], ['traveling', 'travelling'], ['cancel(?=ed|ing)', 'cancell'], ['marvelous', 'marvellous'], ['paralyze', 'paralyse'], ['(stabil|maxim|symbol|compartmental)ize', '$1ise'], ['draft (?=horse|animal)', 'draught ']];
const british = (text) => WORDS.reduce((done, [from, to]) => done.replace(new RegExp(from, 'gi'), (found, ...groups) => {
  const word = to.replace('$1', groups[0]);
  return found[0] === found[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word;
}), text);
const tidy = (lines) => british(lines.join('\n')).replace(/ {2,}/g, ' ').replace(/^(\|.*[^|\s])\s*$/gm, '$1 |').replace(/\bHit Points\b(?!:)/g, 'hit points').trim() || undefined;

const GP = { cp: 0.01, sp: 0.1, gp: 1 };
// What only comes in a pack has no price of its own.
const price = ({ quantity, unit }) => (quantity ? Number((quantity * GP[unit]).toFixed(2)) : null);
const PLURALS = { 'Arrow': 'Arrows', 'Blowgun needle': 'Blowgun needles', 'Crossbow bolt': 'Crossbow bolts', 'Sling bullet': 'Sling bullets' };
const sentence = (text) => text[0].toUpperCase() + text.slice(1).toLowerCase();

/** "Rope, silk (50 feet)" is "Silk rope (50 feet)". Weapons and armour have capitals, as they do in the character maker. */
function plainName(name, titled) {
  const turned = british((PLURALS[name] ?? name).replace(/^([^,(]+), ([^(]+?)( \(.*)?$/, (_, what, which, rest = '') => `${which} ${what.toLowerCase()}${rest}`)).replace('Studded Leather', 'Studded leather');
  if (titled) return turned.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  const [, start, rest] = /^([^:(]+)(.*)$/.exec(turned);
  return sentence(start) + rest;
}

function weapon({ weapon_category: category, weapon_range: range, damage, two_handed_damage: two, range: far, throw_range: thrown, properties, special }) {
  const has = (index) => properties.some((property) => property.index === index) || undefined;
  return {
    category, kind: range.toLowerCase(), dice: damage?.damage_dice, type: damage?.damage_type.name,
    finesse: has('finesse'), light: has('light'), heavy: has('heavy'), reach: has('reach'), loading: has('loading'), twoHanded: has('two-handed'),
    ammunition: has('ammunition'), thrown: thrown ? `${thrown.normal}/${thrown.long}` : undefined, range: has('ammunition') ? `${far.normal}/${far.long}` : undefined,
    versatile: two?.damage_dice, special: tidy(special ?? []),
  };
}
const armour = ({ armor_category: category, armor_class: ac, str_minimum: strength, stealth_disadvantage: noisy }) => (category === 'Shield'
  ? { proficiency: 'Shields', bonus: ac.base }
  : { proficiency: `${category} Armour`, base: ac.base, maxDexterity: ac.dex_bonus ? ac.max_bonus : 0, strength: strength || undefined, noisy: noisy || undefined });

const KINDS = {
  'Standard Gear': 'Adventuring gear', 'Holy Symbols': 'Holy symbol', 'Arcane Foci': 'Arcane focus', 'Druidic Foci': 'Druidic focus', 'Ammunition': 'Ammunition', 'Equipment Packs': 'Equipment pack', 'Kits': 'Kit',
  'Artisan\'s Tools': 'Artisan\'s tools', 'Musical Instrument': 'Musical instrument', 'Gaming Sets': 'Gaming set', 'Other Tools': 'Other tools',
  'Mounts and Other Animals': 'Mount', 'Tack, Harness, and Drawn Vehicles': 'Tack and vehicles', 'Waterborne Vehicles': 'Boat or ship',
};
const HOLDS = {
  'Backpack': '1 cubic foot or 30 pounds', 'Barrel': '40 gallons of liquid, or 4 cubic feet', 'Basket': '2 cubic feet or 40 pounds', 'Glass bottle': '1½ pints', 'Bucket': '3 gallons of liquid, or half a cubic foot',
  'Chest': '12 cubic feet or 300 pounds', 'Flask or tankard': '1 pint', 'Jug or pitcher': '1 gallon', 'Iron pot': '1 gallon', 'Pouch': 'A fifth of a cubic foot or 6 pounds', 'Sack': '1 cubic foot or 30 pounds', 'Vial': '4 ounces', 'Waterskin': '4 pints',
};

function mundane(item) {
  const category = item.equipment_category.name;
  const titled = /Weapon|Armor/.test(category);
  const name = plainName(item.name, titled);
  const kind = titled ? british(category) : KINDS[item.gear_category?.name ?? item.tool_category ?? item.vehicle_category];
  if (!kind) throw new Error(`What kind of thing is ${name}?`);
  return {
    name, kind, price: price(item.cost), count: item.quantity, weight: item.weight || undefined,
    weapon: category === 'Weapon' ? weapon(item) : undefined, armour: category === 'Armor' ? armour(item) : undefined,
    holds: HOLDS[name], speed: item.speed ? `${item.speed.quantity} ${item.speed.unit.replace('ft/round', 'ft.')}` : undefined, carries: item.capacity,
    contents: item.contents?.length ? item.contents.map((part) => [plainName(part.item.name), part.quantity]) : undefined,
    text: tidy(item.desc ?? []),
  };
}

// What a magic weapon or suit of armour is made from, where there is only one answer.
const BASES = { 'chain shirt': 'Chain Shirt', 'plate': 'Plate Armour', 'scale mail': 'Scale Mail', 'shield': 'Shield', 'studded leather': 'Studded Leather Armour' };
function magic(item, families, weapons) {
  const [, made] = /^\w+ \(([^)]*)\)/.exec(item.desc[0]) ?? [];
  const [, attunement, by] = /(requires attunement)(?: by ([^)]*))?/.exec(item.desc[0]) ?? [];
  const kind = british(item.equipment_category.name).replace('Wondrous Items', 'Wondrous item');
  const worn = kind === 'Weapon' || kind === 'Armour';
  return {
    name: british(item.name).replace(/\((\d\w\w)\)/, '($1 level)'), family: families.get(item.index), kind, rarity: sentence(item.rarity.name),
    attunement: attunement && (by ? british(by) : true), madeFrom: worn && made ? british(made) : undefined, base: worn ? BASES[made] ?? weapons.get(made) : undefined,
    text: tidy(item.desc.slice(1)),
  };
}

const corrected = (items) => items.map((item) => ({ ...item, ...CORRECTIONS[item.index] }));
const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
const [equipment, treasure] = [corrected(await all('equipment')), corrected(await all('magic-items'))];
const unused = Object.keys(CORRECTIONS).filter((index) => ![...equipment, ...treasure].some((item) => item.index === index));
if (unused.length) throw new Error(`Nothing to correct: ${unused.join(', ')}`);
for (const extra of MISSING) if (treasure.some(({ index }) => index === extra.index)) throw new Error(`${extra.name} isn't missing any more`);

const gear = equipment.map(mundane).sort(byName);
const weapons = new Map(gear.filter((item) => item.weapon).map(({ name }) => [name.toLowerCase(), name]));
const families = new Map(treasure.flatMap(({ name, variants }) => variants.map(({ index }) => [index, british(name)])));
// An entry that only introduces its varieties is left out. A plain crystal ball is a thing of its own.
const hoard = [...treasure.filter(({ index, variants }) => !variants.length || index === 'crystal-ball'), ...MISSING].map((item) => magic(item, families, weapons)).sort(byName);

for (const [file, items] of [['mundane', gear], ['magic', hoard]]) {
  await writeFile(new URL(`../public/kit/items/${file}.js`, import.meta.url), `// Written by scripts/fetch-items.js from the System Reference Document 5.1 (CC BY 4.0). Don't edit it by hand. docs/items.md explains each field.
export default [
${items.map((item) => `  ${JSON.stringify(item)},`).join('\n')}
];
`);
  console.log(`${items.length} ${file} items written.`);
}
