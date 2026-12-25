import { pick, shuffle } from '../../kit/random.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/**
 * Picks a group, then an entry from it. Pinning the group that would have come up anyway gives the same entry,
 * so locking part of a one-shot never changes it. `first` is the group to start with. Rerolls still work through every entry of every group.
 */
export function pickGrouped(seed, key, groups, { pinned, first, turn = 0 } = {}) {
  const names = Object.keys(groups);
  const deck = shuffle(seed, `${key}:group`, names);
  const order = names.includes(first) ? [first, ...deck.filter((name) => name !== first)] : deck;
  const group = pinned ?? order[turn % order.length];
  const list = groups[group];
  const count = Math.max(1, Object.keys(groups).length);
  const covers = (c) => gcd(count + c, list.length) === 1;
  const steps = Array.from({ length: list.length + 1 }, (_, c) => c);
  const skip = steps.find((c) => covers(c) && (list.length === 1 || (c + 1) % list.length)) ?? steps.find(covers) ?? 0;
  return { group, entry: pick(seed, `${key}:${group}`, list, turn + skip * Math.floor(turn / count)) };
}
