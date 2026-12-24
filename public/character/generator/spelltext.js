// The catalogue says how a spell grows with level. These work out what that comes to for
// one character, so their list only says what the spell does for them now.

const CANTRIPS_GROW_AT = [5, 11, 17];
const NUMBERS = ['no', 'one', 'two', 'three', 'four'];

// Cantrips whose growth isn't just more of the same dice. `dice` is 1 at level 1, up to 4.
const UNUSUAL = {
  'Booming Blade': (text, dice) => text
    .replace('takes 1d8', `takes ${dice}d8`)
    .replace(/ At levels 5.*$/, dice > 1 ? ` The hit itself also deals ${dice - 1}d8 thunder damage.` : ''),
  'Green-Flame Blade': (text, dice) => text
    .replace(/ At levels 5.*$/, dice > 1 ? ` Both targets take a further ${dice - 1}d8 fire damage.` : ''),
  'Eldritch Blast': (text, dice) => text
    .replace(/ You fire two beams.*$/, dice > 1
      ? ` You fire ${NUMBERS[dice]} beams, each with its own attack roll and choice of target.` : ''),
};

const GROWTH = / The damage rises by (one die|1d\d+) at levels 5, 11 and 17\./;
const diceAt = (level) => 1 + CANTRIPS_GROW_AT.filter((from) => level >= from).length;

function cantripText({ name, description }, level) {
  const dice = diceAt(level);
  if (Object.hasOwn(UNUSUAL, name)) return UNUSUAL[name](description, dice);
  const [sentence, die] = description.match(GROWTH) ?? [];
  if (!sentence) return description;
  // The damage comes first, so any later die is for something that doesn't grow.
  return description.replace(sentence, '').replace(die === 'one die' ? /\b1(?=d\d)/g : /\b1(?=d\d)/, dice);
}

// Gives a cantrip's shorthand, such as "1d10 fire on a hit", the right dice for a level.
function cantripShorthand({ name, description }, effect, level) {
  const dice = diceAt(level);
  if (dice === 1) return effect;
  if (name === 'Eldritch Blast') return `${dice} beams of ${effect}`;
  const [sentence, die] = description.match(GROWTH) ?? [];
  if (!sentence && !Object.hasOwn(UNUSUAL, name)) return effect;
  return effect.replace(die === 'one die' ? /\b1(?=d\d)/g : /\b1(?=d\d)/, dice);
}

/**
 * A spell's description for a character of this level. `highestSlot` is the level of
 * their best spell slot: with nothing above the spell's own level, what a higher slot
 * would do is left out. A Chef's recipes word themselves.
 */
function spellText(spell, level, highestSlot) {
  if (typeof spell.description === 'function') return spell.description(level);
  if (spell.level === 0) return cantripText(spell, level);
  if (highestSlot > spell.level) return spell.description;
  return spell.description.split(/(?<=\.) /)
    .filter((sentence) => !/higher slot|-level slot|slots? of \d/i.test(sentence))
    .join(' ');
}

export { spellText, cantripShorthand };
