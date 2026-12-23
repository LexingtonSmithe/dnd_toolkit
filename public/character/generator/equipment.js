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

// Small characters are never handed a random heavy weapon, as they'd struggle with it.
function pickWeapon(rng, { any, oneHanded }, proficiencies, size, taken) {
  const options = Object.keys(weapons).filter((name) => {
    const { category, kind, heavy, twoHanded } = weapons[name];
    return category === any && kind === 'melee' && canUseWeapon(name, proficiencies)
      && !(oneHanded && twoHanded) && !(heavy && size === 'Small');
  });
  const fresh = options.filter((name) => !taken.has(name));
  return rng.pick(fresh.length ? fresh : options);
}

// Returns a Map of item name to how many.
function chooseEquipment(rng, className, proficiencies, size) {
  const { always, choices } = kits[className];
  const chosen = choices.map((options) => rng.pick(
    options.filter((option) => option.every((item) => canUse(item, proficiencies))),
  ));
  const items = new Map();
  for (const item of [always, ...chosen].flat()) {
    const [name, count] = Array.isArray(item) ? item : [item, 1];
    const picked = name.any ? pickWeapon(rng, name, proficiencies, size, items) : name;
    items.set(picked, (items.get(picked) || 0) + count);
  }
  return items;
}

function armourClass(items, mods, scores, { race, className, subclassName, traits }) {
  const worn = Object.keys(armours).find((name) => items.has(name));
  const hasShield = items.has('Shield');
  const armour = armours[worn];
  let total = 10 + mods.Dexterity;
  let speedLoss = 0;

  if (armour) {
    // Heavy armour ignores Dexterity entirely, even when it is negative.
    total = armour.base + (armour.maxDexterity && Math.min(mods.Dexterity, armour.maxDexterity));
    if (traits.includes('Fighting Style: Defence')) total += 1;
    // Dwarves aren't slowed by heavy armour.
    if (armour.strength > scores.Strength && race !== 'Dwarf') speedLoss = HEAVY_ARMOUR_SPEED_LOSS;
  } else if (className === 'Barbarian') {
    total += mods.Constitution;
  } else if (className === 'Monk') {
    total += mods.Wisdom;
  } else if (subclassName === 'Draconic Bloodline') {
    total += 3;
  }

  return {
    total: total + (hasShield ? SHIELD_BONUS : 0),
    worn: [worn, hasShield && 'Shield'].filter(Boolean).join(', ') || 'None',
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
  const isMelee = entry.kind === 'melee';
  // Monks can use Dexterity with shortswords and simple one-handed melee weapons.
  const isMonkWeapon = isMonk && isMelee && !entry.twoHanded && !entry.heavy
    && (entry.category === 'Simple' || name === 'Shortsword');
  const best = Math.max(mods.Strength, mods.Dexterity);
  const modifier = entry.finesse || isMonkWeapon ? best : mods[isMelee ? 'Strength' : 'Dexterity'];
  const dice = isMonkWeapon ? largerDie(entry.dice, martialDie) : entry.dice;
  const archery = !isMelee && traits.includes('Fighting Style: Archery') ? 2 : 0;
  const dueling = isMelee && !entry.twoHanded && traits.includes('Fighting Style: Dueling') ? 2 : 0;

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

function attacks(items, mods, proficiencies, { className, traits, bonus, martialDie }) {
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
// The hardest-hitting weapon comes first, though a shield calls for a one-handed one.
// Only the weapon's own dice count, so rolling ability scores never swaps the slots.
function equip(items) {
  const byDamage = [...items.keys()].filter((name) => weapons[name])
    .sort((a, b) => averageDamage(b) - averageDamage(a));
  const shield = items.has('Shield') ? 'Shield' : undefined;
  const first = (shield && byDamage.find((name) => !weapons[name].twoHanded)) || byDamage[0];
  const slots = {
    'Armour': Object.keys(armours).find((name) => items.has(name)),
    'Weapon 1': first,
    'Weapon 2': byDamage.find((name) => name !== first),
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

// The details of each kind of weapon carried.
const weaponsCarried = (items) => [...items.keys()].filter((name) => weapons[name]).map((name) => weapons[name]);

export { weaponsCarried, chooseEquipment, armourClass, attacks, equip, itemNames };
