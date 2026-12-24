import { createRng, createSeed } from './utils.js';
import { MAX_LEVEL } from './character.js';
import { OptionError, spellsOffered } from './choices.js';
import { spellLimits } from './spellcasting.js';
import { spellText } from './spelltext.js';
import classes from './library/classes.js';
import subclasses from './library/subclasses.js';
import coreSpells, { strongSpells } from './library/corespells.js';
import { druidCantrips } from './library/choices.js';
import progression, {
  HIGH_ELF_CANTRIP, landSpells, racialSpells as racialLibrary, subclassExtras, subclassGives, subclassKinds, subclassLists, subclassSpells,
} from './library/spellcasting.js';
import officialSpells from './library/spells.js';
import recipes, { coreRecipes, recipeDuration } from './library/recipes.js';

const MAX_TEXT_LENGTH = 64;
const SPELL_CHOICES = ['random', 'optimal', 'none'];

// Recipes go in among the 1st-level spells. The official ones stay in the order they were,
// since random picks depend on it.
const isRecipe = (spell) => recipes.includes(spell);
const spells = [...officialSpells];
for (const recipe of recipes) {
  spells.splice(spells.findIndex((spell) => spell.level > 1 || (spell.level === 1 && spell.name > recipe.name)), 0, recipe);
}

const highestSlot = (limits) => Math.max(0, ...Object.keys(limits.slots).map(Number));

// Picks spells at random. With `wanted`, its core spells come first, in order, then its
// good ones, then any others.
function pickSpells(rng, options, howMany, wanted) {
  if (!wanted) return rng.sample(options, howMany);
  const picked = wanted.core.map((name) => options.find((spell) => spell.name === name)).filter(Boolean).slice(0, howMany);
  const isGood = (spell) => wanted.good.includes(spell.name);
  for (const group of [options.filter(isGood), options.filter((spell) => !isGood(spell))]) {
    picked.push(...rng.sample(group.filter((spell) => !picked.includes(spell)), howMany - picked.length));
  }
  return picked;
}

// What to pick first when choosing optimally on reaching a level: the class's entry from
// corespells.js to begin with, then strong spells, the highest that can be cast first.
function wantedAt(className, now, highest) {
  if (className === 'Chef') return coreRecipes;
  if (now === 1) return coreSpells[className];
  const strong = spells.filter((spell) => strongSpells.includes(spell.name));
  return {
    core: strong.filter((spell) => spell.level === highest).map((spell) => spell.name),
    good: strong.filter((spell) => spell.level < highest).map((spell) => spell.name),
  };
}

// Whether a class can learn a spell, counting any other list its subclass opens up.
const onListOf = (className, subclass) => (spell) => spell.classes.includes(className) || spell.classes.includes(subclassLists[subclass]);

// Spells a subclass lets the player choose at level 1, picked at random.
function pickGiven(stream, className, subclass) {
  const { choose_spells: given } = subclasses.find((entry) => entry.name === subclass)?.traits.find((trait) => trait.choose_spells) ?? {};
  return given ? stream('subclass_spell_1').sample(Object.values(spellsOffered(given)), given.count)
    .map((spell) => ({ spell, by: `${className} (${subclass})`, from: 1, from_subclass: true })) : [];
}

// How many spells that aren't on the class's own list have been learned from any class.
function secretsBy(className, subclass, level) {
  const { magical_secrets: secrets = [] } = progression[className];
  const extra = subclassExtras[subclass];
  return 2 * secrets.filter((from) => level >= from).length + (extra?.known && level >= extra.from ? extra.known : 0);
}

// Finds the spells a player chose by name, checking that each is allowed.
function findChosen(names, options, howMany, label) {
  if (new Set(names).size < names.length) throw new OptionError(`A spell can only be ${label} once`);
  const chosen = names.map((name) => {
    const found = options.find((spell) => spell.name === name);
    if (!found) throw new OptionError(`${name} can't be chosen as a ${label} spell`);
    return found;
  });
  if (chosen.length > howMany) throw new OptionError(`Only ${howMany} of those spells can be ${label}`);
  return chosen;
}

// Learns spells one character level at a time, so each is of a level the character
// could cast when they learned it. `total` gives how many are known by a level, and
// `isFree` says whether a spell comes free by then, which leaves room for another.
function learnSpells(rng, className, subclass, level, total, { extra = [], optimal, isFree }) {
  const isOwn = onListOf(className, subclass);
  let learned = [];
  for (let now = 1; now <= level; now++) {
    const highest = highestSlot(spellLimits(className, now, 0));
    const wanted = optimal ? wantedAt(className, now, highest) : undefined;
    learned = learned.filter((spell) => !isFree(spell, now));
    const learn = (howMany, anyClass) => {
      const options = spells.filter((spell) => spell.level >= 1 && spell.level <= highest
        && ((anyClass && !isRecipe(spell)) || isOwn(spell) || extra.includes(spell.name))
        && !learned.includes(spell) && !isFree(spell, now));
      learned.push(...pickSpells(rng, options, howMany, wanted));
    };
    const secrets = secretsBy(className, subclass, now) - (now > 1 ? secretsBy(className, subclass, now - 1) : 0);
    learn(total(now) - learned.length - secrets, false);
    if (secrets) learn(secrets, true);
  }
  return learned;
}

// Prepares spells one character level at a time too, so that levelling up adds to them.
// A wizard can cast rituals straight from the book, so other spells are prepared first.
// `options` and `howMany` give what can be prepared at a level, and how many.
function prepareSpells(rng, className, level, options, howMany, { ritualsNeedPreparing, optimal }) {
  let ready = [];
  for (let now = 1; now <= level; now++) {
    const open = options(now);
    const wanted = optimal ? wantedAt(className, now, highestSlot(spellLimits(className, now, 0))) : undefined;
    ready = ready.filter((spell) => open.includes(spell));
    const rituals = ritualsNeedPreparing ? [] : ready.filter((spell) => spell.ritual);
    ready = ready.filter((spell) => !rituals.includes(spell));
    const prepare = (list) => {
      ready.push(...pickSpells(rng, list.filter((spell) => !ready.includes(spell)), Math.max(0, howMany(now) - ready.length), wanted));
    };
    prepare(ritualsNeedPreparing ? open : open.filter((spell) => !spell.ritual));
    prepare(rituals);
    prepare(open);
  }
  return ready;
}

// The spells a character's racial traits give them, as { spell, by, from }.
function racialSpells(traits) {
  return traits.flatMap(({ name }) => {
    if (name.startsWith(HIGH_ELF_CANTRIP)) {
      return [{ spell: name.slice(HIGH_ELF_CANTRIP.length), by: 'High Elf (Intelligence)', from: 1 }];
    }
    return Object.hasOwn(racialLibrary, name) ? racialLibrary[name] : [];
  });
}

// The cantrips a character has learned by a level, before the player changes any.
// `taken` lists ones they had for free from the start, and `gained` ones that came free
// later, which leave room for others.
function learnCantrips({ class: className, subclass, level, taken, gained = [], choice, seed }) {
  const options = spells.filter((spell) => spell.level === 0 && onListOf(className, subclass)(spell) && !taken.includes(spell.name));
  const { cantrips } = spellLimits(className, level, 0, subclass);
  const picked = pickSpells(createRng(`${seed}:cantrips`), options, cantrips + gained.length, choice === 'optimal' ? coreSpells[className] : undefined);
  return picked.filter((spell) => !gained.includes(spell.name)).slice(0, cantrips);
}

// The spell list of a character whose class doesn't cast spells: just the free ones.
function freeSpellList(allFree, level) {
  const free = allFree.filter((entry) => entry.from <= level);
  return spells.filter((spell) => free.some((entry) => entry.spell === spell.name)).map((spell) => ({
    ...spell,
    description: spellText(spell, level, 0),
    known: true,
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
 * Spells learned or prepared at one level are kept at the next. `modifierAt` gives the
 * ability modifier at each level up to this one, if it has changed.
 *
 * A cleric's domain spells are always prepared, on top of the usual number, and so are
 * those of a druid's circle, a paladin's oath and an artificer's subclass. A warlock's
 * patron spells join the ones to learn from. `from_subclass` marks both. Nature clerics
 * also know a druid cantrip: `natureCantrip`, or a random one. Land druids get the spells
 * of their `land`, or a random one, and genie warlocks those of their `kind`. Some
 * subclasses also give spells for free, or let them be learned from another class's list.
 *
 * `free` lists spells from elsewhere, such as a race, as { spell, by, from }, where `from`
 * is the level they arrive. They are always prepared and extra to the usual number.
 * `from_subclass` on one says that it came from the subclass. `granted_by` says where a free spell came from, and is null for the rest.
 *
 * `choice` is how spells are picked: 'random', 'optimal' (the class's best first) or
 * 'none', which leaves them all for the player. `chosen` holds what the player has picked,
 * as { known, prepared }, two lists of names that each replace what would be generated.
 * Free spells don't go in either. Neither do levelled spells in `known` for a class that
 * can prepare anything on its list.
 *
 * While there are spells left to choose, the ones on offer are listed too, with `known`
 * false. With 'none' they are always listed.
 *
 * `ritual_casting` marks spells the character can cast as a ritual right now.
 * `once_a_day` marks a warlock's high-level spells, which don't use slots.
 */
function createSpellList({
  class: className, subclass, level, modifier, modifierAt = () => modifier, natureCantrip, land, kind, free: given = [], choice = 'random', chosen = {}, seed = createSeed(),
}) {
  const limitsAt = (now) => spellLimits(className, now, modifierAt(now), subclass);
  const limits = spellLimits(className, level, modifier, subclass);
  if (!limits) throw new OptionError(`${className} doesn't cast spells`);
  const stream = (part) => createRng(`${seed}:${part}`);
  const { rituals, gives = [] } = progression[className];
  const free = [
    ...given,
    ...gives,
    ...(subclassGives[subclass] ?? []).map(([from, spell]) => ({ spell, by: `${className} (${subclass})`, from, from_subclass: true })),
    ...(given.some((entry) => entry.from_subclass) ? [] : pickGiven(stream, className, subclass)),
  ];
  const onList = spells.filter(onListOf(className, subclass));

  const extra = [...(subclassSpells[subclass] || [])];
  if (subclass === 'Nature') extra.push(natureCantrip || stream('nature cantrip').pick(Object.keys(druidCantrips)));
  if (subclass === 'Land') extra.push(...landSpells[land || stream('circle_land').pick(Object.keys(landSpells))]);
  const kinds = subclassKinds[subclass];
  if (kinds) extra.push(...kinds[kind || stream('genie_kind').pick(Object.keys(kinds))]);
  const givers = new Map(free.filter(({ from }) => from <= level).map(({ spell, by }) => [spell, by]));
  if (limits.known === null) for (const name of extra) givers.set(name, `${className} (${subclass})`);
  // Whether a spell has come free by a level.
  const { subclass_level: subclassLevel } = classes.find((entry) => entry.name === className);
  const isFree = (spell, now) => free.some((entry) => entry.spell === spell.name && entry.from <= now)
    || (limits.known === null && now >= subclassLevel && extra.includes(spell.name) && spell.level <= highestSlot(limitsAt(now)));
  const granted = spells.filter((spell) => isFree(spell, level));
  // Nobody spends a choice on something they already get for free.
  const toChoose = (list) => list.filter((spell) => !granted.includes(spell));

  const optimal = choice === 'optimal';
  const nothing = choice === 'none';
  const highest = highestSlot(limits);
  const learns = limits.known ?? limits.spellbook; // null for classes that know their whole list
  const isOwn = (spell) => onList.includes(spell) || (limits.known !== null && extra.includes(spell.name));
  const secrets = secretsBy(className, subclass, level);
  const canLearn = learns === null ? [] : toChoose(spells.filter((spell) => spell.level >= 1 && spell.level <= highest
    && ((secrets > 0 && !isRecipe(spell)) || isOwn(spell))));
  const cantripOptions = toChoose(onList.filter((spell) => spell.level === 0));

  const isCantrip = (name) => cantripOptions.some((spell) => spell.name === name);
  const chosenCantrips = chosen.known?.filter(isCantrip) ?? (nothing ? [] : null);
  const chosenSpells = chosen.known?.filter((name) => !isCantrip(name)) ?? (nothing ? [] : null);
  const cantrips = chosenCantrips
    ? findChosen(chosenCantrips, cantripOptions, limits.cantrips, 'known')
    : learnCantrips({
      class: className,
      subclass,
      level,
      choice,
      seed,
      taken: [...extra, ...free.filter(({ from }) => from === 1).map(({ spell }) => spell)],
      gained: free.filter(({ from }) => from > 1 && from <= level).map(({ spell }) => spell),
    });
  const learned = chosenSpells && findChosen(chosenSpells, canLearn, learns ?? 0, 'known');
  if (learned && learned.filter((spell) => !isOwn(spell)).length > secrets) {
    throw new OptionError(`Only ${secrets} of those spells can come from other classes`);
  }
  const onceADay = limits.once_a_day.map((spellLevel) => (
    stream(`once a day ${spellLevel}`).pick(onList.filter((spell) => spell.level === spellLevel))));

  let available;
  let ready;
  if (limits.known !== null) {
    if (chosen.prepared) throw new OptionError(`A ${className} doesn't prepare spells`);
    available = learned
      ?? learnSpells(stream('known'), className, subclass, level, (now) => limitsAt(now).known, { extra, optimal, isFree });
    ready = available;
  } else {
    available = limits.spellbook !== null
      ? learned ?? learnSpells(stream('spellbook'), className, subclass, level, (now) => limitsAt(now).spellbook, { optimal, isFree })
      : onList.filter((spell) => spell.level >= 1 && spell.level <= highest);
    const chosenReady = chosen.prepared ?? (nothing ? [] : null);
    ready = chosenReady
      ? findChosen(chosenReady, toChoose(available), limits.prepared, 'prepared')
      : prepareSpells(stream('prepared'), className, level, (now) => {
        const known = limits.spellbook !== null ? available.slice(0, limitsAt(now).spellbook) : available;
        return known.filter((spell) => spell.level <= highestSlot(limitsAt(now)) && !isFree(spell, now));
      }, (now) => limitsAt(now).prepared, { ritualsNeedPreparing: rituals !== 'spellbook', optimal });
  }

  const onOffer = [
    ...(nothing || cantrips.length < limits.cantrips ? cantripOptions : []),
    ...(nothing || available.length < learns
      ? canLearn.filter((spell) => isOwn(spell) || available.filter((other) => !isOwn(other)).length < secrets) : []),
  ];

  const known = new Set([...cantrips, ...granted, ...available, ...onceADay]);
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
      .filter((spell) => known.has(spell) || onOffer.includes(spell))
      .map((spell) => ({
        ...spell,
        ...(isRecipe(spell) && { duration: recipeDuration(spell, level) }),
        description: spellText(spell, level, highest),
        known: known.has(spell),
        prepared: prepared.has(spell),
        ritual_casting: spell.ritual && ((rituals === 'spellbook' && known.has(spell)) || (rituals === 'prepared' && prepared.has(spell))),
        once_a_day: onceADay.includes(spell),
        from_subclass: extra.includes(spell.name) || free.some((entry) => entry.from_subclass && entry.spell === spell.name && entry.from <= level),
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
  const level = readNumber('level', 1, MAX_LEVEL);
  if (subclass && level < charClass.subclass_level) {
    throw new OptionError(`${className}s choose a subclass at level ${charClass.subclass_level}`);
  }
  return {
    class: className,
    subclass,
    level,
    modifier: readNumber('modifier', -5, 10),
    seed: read('seed'),
  };
}

export { SPELL_CHOICES, createSpellList, freeSpellList, learnCantrips, racialSpells, readSpellListOptions };
