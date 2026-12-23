// Chooses starting equipment, then works out armour class and attacks from it.
import { weapons, damageCodes, armours, SHIELD_BONUS, kits } from './library/equipment.js';

const HEAVY_ARMOUR_SPEED_LOSS = 10;

// Proficiencies name weapons in the plural, or a whole category at once.
function canUseWeapon(name, proficiencies) {
  return proficiencies.includes(`${weapons[name].category} Weapons`)
    || proficiencies.some((entry) => entry.toLowerCase() === `${name.toLowerCase()}s`);
}

function canUse(item, proficiencies) {
  const name = Array.isArray(item) ? item[0] : item;
  if (weapons[name]) return canUseWeapon(name, proficiencies);
  if (armours[name]) return proficiencies.includes(armours[name].proficiency);
  return true;
}

const isMelee = (name) => weapons[name].kind === 'melee';
const isOneHanded = (name) => isMelee(name) && !weapons[name].twoHanded;
const isLight = (name) => isMelee(name) && Boolean(weapons[name].light);
const isBow = (name) => !isMelee(name) && Boolean(weapons[name].twoHanded); // or a crossbow

// Every two-handed martial weapon is too heavy for a small character, so they hold a versatile one in both hands.
const needsBothHands = (name, size) => isMelee(name) && Boolean(size === 'Small' ? weapons[name].versatile : weapons[name].twoHanded);

const held = (items) => [...items.keys()].filter((name) => weapons[name]);
const countOf = (items, test) => held(items).filter(test).reduce((total, name) => total + items.get(name), 0);

// What each fighting style needs. `suits` picks out the weapons it is for, `enough` is how many of
// them to carry, and `works` checks the rest. Defence is left out, as it goes with anything.
const STYLES = {
  'Archery': { suits: isBow, enough: 1 },
  // Best with a shield. Rangers aren't given one, so they get a single weapon rather than a pair.
  'Dueling': {
    suits: isOneHanded,
    enough: Infinity,
    works: (items, shieldOffered) => items.has('Shield')
      || (!shieldOffered && held(items).every((name) => !isMelee(name) || (isOneHanded(name) && items.get(name) === 1))),
  },
  'Great Weapon Fighting': { suits: needsBothHands, enough: 1, works: (items) => !items.has('Shield') },
  'Protection': { suits: isOneHanded, enough: 1, works: (items) => items.has('Shield') },
  'Two-weapon Fighting': { suits: isLight, enough: 2, works: (items) => !items.has('Shield') },
};

function suitsStyle(items, style, size, shieldOffered) {
  if (!STYLES[style]) return true;
  const { suits, enough, works = () => true } = STYLES[style];
  const count = countOf(items, (name) => suits(name, size));
  return count >= (enough === Infinity ? 1 : enough) && works(items, shieldOffered);
}

// Whether everything can be used by the same character. Nobody with a shield has a hand free for
// a two-handed weapon, heavy weapons are too big for small characters, and one bow is plenty.
function worksTogether(items, size) {
  const names = held(items);
  return !(items.has('Shield') && names.some((name) => weapons[name].twoHanded))
    && !(size === 'Small' && names.some((name) => weapons[name].heavy))
    && names.filter(isBow).length < 2;
}

// Random weapons suit the fighting style until there are enough that do. After that, anything
// goes that works with the rest.
function pickWeapon(rng, { any, oneHanded }, proficiencies, size, taken, style) {
  const { suits, enough } = STYLES[style] ?? {};
  const wanted = suits && countOf(taken, (name) => suits(name, size)) < enough;
  const options = Object.keys(weapons).filter((name) => {
    const { category, heavy, twoHanded } = weapons[name];
    return category === any && isMelee(name) && canUseWeapon(name, proficiencies)
      && !((oneHanded || taken.has('Shield')) && twoHanded) && !(heavy && size === 'Small');
  });
  const suited = wanted ? options.filter((name) => suits(name, size)) : [];
  const pool = suited.length ? suited : options;
  const fresh = pool.filter((name) => !taken.has(name));
  return rng.pick(fresh.length ? fresh : pool);
}

// Fills in the random weapons. A shield is counted first, since it limits what they can be.
function gather(rng, list, proficiencies, size, style) {
  const items = new Map();
  const add = (name, count) => items.set(name, (items.get(name) || 0) + count);
  const shield = list.includes('Shield');
  for (const item of list) {
    const [name, count] = Array.isArray(item) ? item : [item, 1];
    if (name.any) {
      const taken = shield ? new Map([...items, ['Shield', 1]]) : items;
      add(pickWeapon(rng, name, proficiencies, size, taken, style), count);
    } else add(name === 'Longbow' && size === 'Small' ? 'Shortbow' : name, count);
  }
  return items;
}

// Every way of taking one option from each choice.
const combinations = (choices) => choices.reduce(
  (sets, options) => sets.flatMap((set) => options.map((option) => [...set, option])), [[]]);

/**
 * Returns a Map of item name to how many. Everything in it can be used together, and suits the
 * fighting style if there is one. A second style is suited too, as long as both can be.
 */
function chooseEquipment(rng, className, proficiencies, size, [style, second] = []) {
  const { always, choices } = kits[className];
  const open = choices.map((options) => options.filter((option) => option.every((item) => canUse(item, proficiencies))));
  const shieldOffered = open.flat(2).includes('Shield');
  // The first is as likely to be any option as another. The rest are only for when it won't do.
  const first = open.map((options) => rng.pick(options));
  const all = combinations(open);
  const kitsToTry = [first, ...rng.sample(all, all.length)].map((chosen) => gather(rng, [always, ...chosen].flat(), proficiencies, size, style));
  const good = kitsToTry.filter((items) => worksTogether(items, size) && suitsStyle(items, style, size, shieldOffered));
  return good.find((items) => suitsStyle(items, second, size, shieldOffered)) ?? good[0];
}

function armourClass(items, mods, scores, { race, naturalArmour, className, subclassName, traits }) {
  const worn = Object.keys(armours).find((name) => items.has(name));
  const hasShield = items.has('Shield');
  const armour = armours[worn];
  let total = 10 + mods.Dexterity;
  let speedLoss = 0;

  if (armour) {
    // Heavy armour ignores Dexterity entirely, even when it is negative.
    total = armour.base + (armour.maxDexterity && Math.min(mods.Dexterity, armour.maxDexterity));
    if (traits.includes('Fighting Style: Defence')) total += 1;
    if (traits.includes('Soul Of The Forge') && armour.proficiency === 'Heavy Armour') total += 1;
    // Dwarves aren't slowed by heavy armour.
    if (armour.strength > scores.Strength && race !== 'Dwarf') speedLoss = HEAVY_ARMOUR_SPEED_LOSS;
  } else if (className === 'Barbarian') {
    total += mods.Constitution;
  } else if (className === 'Monk') {
    total += mods.Wisdom;
  } else if (subclassName === 'Draconic Bloodline') {
    total += 3;
  }

  // Scales or a shell count when they are better than anything else.
  const natural = naturalArmour ? naturalArmour.base + (naturalArmour.dexterity ? mods.Dexterity : 0) : 0;
  const isNatural = natural > total;
  total = Math.max(total, natural);

  return {
    total: total + (hasShield ? SHIELD_BONUS : 0),
    worn: [worn ?? (isNatural && 'Natural armour'), hasShield && 'Shield'].filter(Boolean).join(', ') || 'None',
    noisy: Boolean(armour && armour.noisy),
    speedLoss,
  };
}

function withBonus(dice, bonus) {
  if (!bonus) return dice;
  return `${dice}${bonus > 0 ? '+' : '-'}${Math.abs(bonus)}`;
}

function properties(entry) {
  return [
    entry.finesse && 'Finesse',
    entry.light && 'Light',
    entry.heavy && 'Heavy',
    entry.reach && 'Reach',
    entry.twoHanded && 'Two-handed',
    entry.loading && 'Loading',
    entry.versatile && `Versatile ${entry.versatile}`,
    entry.thrown && `Thrown ${entry.thrown}ft`,
    entry.range && `Range ${entry.range}ft`,
  ].filter(Boolean);
}

// The larger of two single dice, such as 1d6 and 1d8.
const largerDie = (dice, other) => (Number(other.split('d')[1]) > Number(dice.split('d')[1]) ? other : dice);

// A melee weapon that can be thrown has two ranges.
function reachOf(entry) {
  if (entry.kind !== 'melee') return `${entry.range || entry.thrown}ft`;
  return entry.thrown ? `Melee or ${entry.thrown}ft` : 'Melee';
}

function attack(name, entry, count, mods, { proficient, isMonk, traits, bonus, martialDie }) {
  const melee = entry.kind === 'melee';
  // Monks can use Dexterity with shortswords and simple one-handed melee weapons.
  const isMonkWeapon = isMonk && melee && !entry.twoHanded && !entry.heavy
    && (entry.category === 'Simple' || name === 'Shortsword');
  const best = Math.max(mods.Strength, mods.Dexterity);
  const modifier = entry.finesse || isMonkWeapon ? best : mods[melee ? 'Strength' : 'Dexterity'];
  const dice = isMonkWeapon ? largerDie(entry.dice, martialDie) : entry.dice;
  const archery = !melee && traits.includes('Fighting Style: Archery') ? 2 : 0;
  const dueling = melee && !entry.twoHanded && traits.includes('Fighting Style: Dueling') ? 2 : 0;

  return {
    'Name': name,
    'Quantity': count,
    'Range': reachOf(entry),
    'To Hit': modifier + archery + (proficient ? bonus : 0),
    'Dice': dice,
    'Damage': withBonus(dice, modifier + dueling),
    'Damage Type': entry.type,
    'Damage Code': damageCodes[entry.type],
    'Properties': properties(entry),
  };
}

// Normal range, then long range. Weapons that can't leave the hand have neither.
const distances = ({ Range: range }) => (range.match(/\d+/g) ?? [0, 0]).map(Number);

// Shortest range first. At the same distance, one that also works in melee goes ahead.
function byRange(a, b) {
  const [near, far] = distances(a);
  const [otherNear, otherFar] = distances(b);
  return near - otherNear || far - otherFar || b.Range.startsWith('Melee') - a.Range.startsWith('Melee');
}

function attacks(items, mods, proficiencies, { naturalWeapon, className, traits, bonus, martialDie }) {
  const isMonk = className === 'Monk';
  const list = [...items]
    .filter(([name]) => weapons[name])
    .map(([name, count]) => attack(name, weapons[name], count, mods, {
      proficient: canUseWeapon(name, proficiencies), isMonk, traits, bonus, martialDie,
    }));
  if (isMonk) {
    const fist = { category: 'Simple', kind: 'melee', dice: '1d4', type: 'Bludgeoning' };
    list.push(attack('Unarmed Strike', fist, 1, mods, { proficient: true, isMonk, traits, bonus, martialDie }));
  }
  if (naturalWeapon) {
    const { name, dice, type } = naturalWeapon;
    list.push(attack(name, { category: 'Simple', kind: 'melee', dice, type }, 1, mods, { proficient: true, isMonk, traits: [], bonus, martialDie }));
  }
  // A war chef's blade comes with the subclass, so it isn't in their starting equipment.
  if (traits.includes('Butcher\'s Blade')) {
    list.push(attack('Butcher\'s Blade', weapons.Greatsword, 1, mods, { proficient: true, isMonk, traits, bonus, martialDie }));
  }
  return list.sort(byRange);
}

const label = (name, count) => (count > 1 ? `${name} x${count}` : name);

// Plain list for display, such as "Handaxe x2".
function itemNames(items) {
  return [...items].map(([name, count]) => label(name, count));
}

function averageDamage(name) {
  const [dice, sides] = weapons[name].dice.split('d').map(Number);
  return dice * (sides + 1) / 2;
}

// Splits what is carried into things worn or held ready, and the rest.
// The weapons a fighting style is for come first, then the hardest-hitting.
// Only the weapon's own dice count, so rolling ability scores never swaps the slots.
function equip(items, style, size) {
  const { suits, enough } = STYLES[style] ?? {};
  const byDamage = held(items).sort((a, b) => averageDamage(b) - averageDamage(a));
  // A stack to throw, such as five javelins, is only the main weapon if there is nothing else.
  const mainFirst = [...byDamage].sort((a, b) => (items.get(a) > 2) - (items.get(b) > 2));
  const suited = suits ? mainFirst.filter((name) => suits(name, size)) : [];
  const shield = items.has('Shield') ? 'Shield' : undefined;
  const first = suited[0] ?? mainFirst[0];
  // Fighting with two weapons takes a second light one, unless the first is already a pair.
  const pair = enough === 2 && items.get(first) < 2 ? suited[1] : undefined;
  const slots = {
    'Armour': Object.keys(armours).find((name) => items.has(name)),
    'Weapon 1': first,
    'Weapon 2': pair ?? byDamage.find((name) => name !== first),
    'Shield': shield,
    'Magic item 1': undefined,
    'Magic item 2': undefined,
  };
  const used = Object.values(slots);
  return {
    // Starting equipment is all mundane, so nothing is attuned yet.
    equipped: Object.entries(slots).map(([slot, name]) => ({
      'Slot': slot, 'Item': name ? label(name, items.get(name)) : 'None', 'Attuned': false,
    })),
    backpack: itemNames([...items].filter(([name]) => !used.includes(name))),
  };
}

// Takes away any armour, for a race that can't use it. Shields are fine.
function removeArmour(items) {
  for (const name of Object.keys(armours)) items.delete(name);
}

// The details of each kind of weapon carried.
const weaponsCarried = (items) => held(items).map((name) => weapons[name]);

export { removeArmour, weaponsCarried, suitsStyle, chooseEquipment, armourClass, attacks, equip, itemNames };
