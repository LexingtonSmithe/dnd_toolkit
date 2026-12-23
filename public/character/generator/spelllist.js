import { createRng, createSeed } from './utils.js';
import { OptionError } from './choices.js';
import { spellLimits } from './spellcasting.js';
import { spellText } from './spelltext.js';
import classes from './library/classes.js';
import { druidCantrips } from './library/choices.js';
import progression, { HIGH_ELF_CANTRIP, racialCantrips, subclassSpells } from './library/spellcasting.js';
import spells from './library/spells.js';

const MAX_TEXT_LENGTH = 64;

const highestSlot = (limits) => Math.max(0, ...Object.keys(limits.slots).map(Number));

// Learns spells one character level at a time, so each is of a level the character
// could cast when they learned it. `total` gives how many are known by a level.
function learnSpells(rng, className, level, total, extra = []) {
  const { magical_secrets: secrets = [] } = progression[className];
  const learned = [];
  for (let now = 1; now <= level; now++) {
    const highest = highestSlot(spellLimits(className, now, 0));
    const options = spells.filter((spell) => spell.level >= 1 && spell.level <= highest
      && (secrets.includes(now) || spell.classes.includes(className) || extra.includes(spell.name))
      && !learned.includes(spell));
    learned.push(...rng.sample(options, total(now) - learned.length));
  }
  return learned;
}

// A wizard can cast rituals straight from the book, so other spells are prepared first.
function prepareSpells(rng, available, howMany, ritualsNeedPreparing) {
  if (ritualsNeedPreparing) return rng.sample(available, howMany);
  const picked = rng.sample(available.filter((spell) => !spell.ritual), howMany);
  return [...picked, ...rng.sample(available.filter((spell) => spell.ritual), howMany - picked.length)];
}

// The spells a character's racial traits give them, as { spell, by }.
function racialSpells(traits) {
  return traits.flatMap(({ name }) => {
    if (name.startsWith(HIGH_ELF_CANTRIP)) {
      return [{ spell: name.slice(HIGH_ELF_CANTRIP.length), by: 'High Elf (Intelligence)' }];
    }
    return Object.hasOwn(racialCantrips, name) ? [racialCantrips[name]] : [];
  });
}

// The spell list of a character whose class doesn't cast spells: just the free ones.
function freeSpellList(free, level) {
  return spells.filter((spell) => free.some((entry) => entry.spell === spell.name)).map((spell) => ({
    ...spell,
    description: spellText(spell, level, 0),
    prepared: true,
    ritual_casting: false,
    once_a_day: false,
    from_subclass: false,
    granted_by: free.find((entry) => entry.spell === spell.name).by,
  }));
}

/**
 * Picks the spells a character of this class and level could have.
 *
 * - Cantrips are the ones known, and are always prepared.
 * - Classes that know spells get those, all of them ready to cast.
 * - Wizards get their spellbook, with some of it prepared.
 * - Other classes get every class spell they have slots for, with some prepared.
 *
 * A cleric's domain spells are always prepared, on top of the usual number. A warlock's
 * patron spells join the ones to learn from. `from_subclass` marks both. Nature clerics
 * also know a druid cantrip: `natureCantrip`, or a random one.
 *
 * `free` lists spells from elsewhere, such as a race, as { spell, by }. They are always
 * prepared and extra to the usual number. `granted_by` says where a free spell came
 * from, and is null for the rest.
 *
 * `ritual_casting` marks spells the character can cast as a ritual right now.
 * `once_a_day` marks a warlock's high-level spells, which don't use slots.
 */
function createSpellList({ class: className, subclass, level, modifier, natureCantrip, free = [], seed = createSeed() }) {
  const limits = spellLimits(className, level, modifier);
  if (!limits) throw new OptionError(`${className} doesn't cast spells`);
  const stream = (part) => createRng(`${seed}:${part}`);
  const { rituals } = progression[className];
  const onList = spells.filter((spell) => spell.classes.includes(className));

  const extra = [...(subclassSpells[subclass] || [])];
  if (subclass === 'Nature') extra.push(natureCantrip || stream('nature cantrip').pick(Object.keys(druidCantrips)));
  const givers = new Map(free.map(({ spell, by }) => [spell, by]));
  if (limits.known === null) for (const name of extra) givers.set(name, `${className} (${subclass})`);
  const granted = spells.filter((spell) => givers.has(spell.name) && spell.level <= highestSlot(limits));
  // Nobody spends a choice on something they already get for free.
  const toChoose = (list) => list.filter((spell) => !granted.includes(spell));

  const cantrips = stream('cantrips').sample(toChoose(onList.filter((spell) => spell.level === 0)), limits.cantrips);
  const onceADay = limits.once_a_day.map((spellLevel) => (
    stream(`once a day ${spellLevel}`).pick(onList.filter((spell) => spell.level === spellLevel))));

  let available;
  let ready;
  if (limits.known !== null) {
    available = learnSpells(stream('known'), className, level, (now) => spellLimits(className, now, 0).known, extra);
    ready = available;
  } else {
    available = limits.spellbook !== null
      ? learnSpells(stream('spellbook'), className, level, (now) => spellLimits(className, now, 0).spellbook)
      : onList.filter((spell) => spell.level >= 1 && spell.level <= highestSlot(limits));
    ready = prepareSpells(stream('prepared'), toChoose(available), limits.prepared, rituals !== 'spellbook');
  }

  const prepared = new Set([...cantrips, ...granted, ...ready, ...onceADay]);
  const { slots, slots_return_on } = limits;
  return {
    seed,
    class: className,
    subclass: subclass || 'None',
    level,
    modifier,
    slots,
    slots_return_on,
    // The library is sorted by level then name, and filtering it keeps that order.
    spells: spells
      .filter((spell) => prepared.has(spell) || available.includes(spell))
      .map((spell) => ({
        ...spell,
        description: spellText(spell, level, highestSlot(limits)),
        prepared: prepared.has(spell),
        ritual_casting: spell.ritual && (rituals === 'spellbook' || (rituals === 'prepared' && prepared.has(spell))),
        once_a_day: onceADay.includes(spell),
        from_subclass: extra.includes(spell.name),
        granted_by: granted.includes(spell) ? givers.get(spell.name) : null,
      })),
  };
}

// Checks raw query values and turns them into options for createSpellList.
function readSpellListOptions(query) {
  const read = (key) => {
    const value = query[key];
    if (value === undefined || value === '') return undefined;
    if (typeof value !== 'string' || value.length > MAX_TEXT_LENGTH) {
      throw new OptionError(`${key} must be text of ${MAX_TEXT_LENGTH} characters or fewer`);
    }
    return value;
  };
  const readNumber = (key, min, max) => {
    const value = read(key);
    if (value === undefined || !/^[+-]?\d{1,2}$/.test(value.trim()) || Number(value) < min || Number(value) > max) {
      throw new OptionError(`${key} must be a whole number from ${min} to ${max}`);
    }
    return Number(value) || 0; // so that -0 becomes 0
  };

  const className = read('class');
  if (!className) throw new OptionError('Choose a class');
  const charClass = classes.find((entry) => entry.name === className);
  if (!charClass) throw new OptionError(`Unknown class: ${className}`);
  const subclass = read('subclass');
  if (subclass && !charClass.subclasses.includes(subclass)) throw new OptionError(`Unknown ${className} subclass: ${subclass}`);
  return {
    class: className,
    subclass,
    level: readNumber('level', 1, 20),
    modifier: readNumber('modifier', -5, 10),
    seed: read('seed'),
  };
}

export { createSpellList, freeSpellList, racialSpells, readSpellListOptions };
