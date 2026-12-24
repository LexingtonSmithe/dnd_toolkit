// Seeded randomness: the same seed and key always give the same result,
// and every key has its own stream, so changing one choice never shifts another.
function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

export function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0');
}

export function stream(seed, key) {
  let a = hash(`${seed}|${key}`);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shuffles the list by seed and takes entry `turn`, so a reroll never repeats until the list runs out. */
export function pick(seed, key, list, turn = 0) {
  const next = stream(seed, key);
  const deck = [...list];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck[turn % deck.length];
}

/** The same deck, without whatever doesn't fit. What does fit keeps its order, so the first pick only changes when it has to. */
export function pickFit(seed, key, list, fits, turn = 0) {
  const deck = list.map((_, i) => pick(seed, key, list, i)).filter(fits);
  return deck[turn % deck.length];
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/**
 * Picks a group, then an entry from it. Pinning the group that would have come up anyway gives the same entry,
 * so locking part of a one-shot never changes it. `first` is the group to start with. Rerolls still work through every entry of every group.
 */
export function pickGrouped(seed, key, groups, { pinned, first, turn = 0 } = {}) {
  const names = Object.keys(groups);
  const deck = names.map((_, i) => pick(seed, `${key}:group`, names, i));
  const order = names.includes(first) ? [first, ...deck.filter((name) => name !== first)] : deck;
  const group = pinned ?? order[turn % order.length];
  const list = groups[group];
  const count = Math.max(1, Object.keys(groups).length);
  const covers = (c) => gcd(count + c, list.length) === 1;
  const steps = Array.from({ length: list.length + 1 }, (_, c) => c);
  const skip = steps.find((c) => covers(c) && (list.length === 1 || (c + 1) % list.length)) ?? steps.find(covers) ?? 0;
  return { group, entry: pick(seed, `${key}:${group}`, list, turn + skip * Math.floor(turn / count)) };
}
