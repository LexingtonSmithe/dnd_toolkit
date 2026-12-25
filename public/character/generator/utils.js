import { newSeed, numbers } from '../../kit/random.js';

// Turns a string into a repeatable random number generator, so the same seed always gives the same character.
function createRng(seed) {
  const next = numbers(String(seed));

  // Whole number from min to max, including both ends.
  function int(min, max) {
    return Math.floor(next() * (max - min + 1)) + min;
  }

  function pick(list) {
    return list[int(0, list.length - 1)];
  }

  // Picks several different entries. Never changes the list it is given.
  function sample(list, howMany) {
    const pool = [...list];
    const picked = [];
    while (picked.length < howMany && pool.length) {
      picked.push(pool.splice(int(0, pool.length - 1), 1)[0]);
    }
    return picked;
  }

  return { int, pick, sample };
}

const createSeed = () => newSeed(6);

// Seeds were two characters shorter before there were subclasses from other books. Links and
// saved characters from then keep the subclasses they had.
const isOldSeed = (seed) => /^[0-9a-f]{10}$/.test(seed);

// Rolls 4d6 and drops the lowest. `dropped` is the position of the dropped die.
function rollDropLowest(rng) {
  const dice = Array.from({ length: 4 }, () => rng.int(1, 6));
  const dropped = dice.indexOf(Math.min(...dice));
  return { dice, dropped, total: dice.reduce((a, b) => a + b, 0) - dice[dropped] };
}

// Six scores in the order rolled.
function rollStatDice(rng) {
  return Array.from({ length: 6 }, () => rollDropLowest(rng).total);
}

export { createRng, createSeed, isOldSeed, rollDropLowest, rollStatDice };
