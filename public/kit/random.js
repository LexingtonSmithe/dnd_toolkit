// Seeded randomness: the same seed and key always give the same result,
// and every key has its own stream, so changing one choice never shifts another.
// Every saved item and shared link relies on this. Changing any of it changes what they all make.

/** Endless numbers from 0 up to 1, always the same for the same text (FNV-1a hash feeding mulberry32). */
export function numbers(text) {
  let a = 2166136261;
  for (const ch of text) a = Math.imul(a ^ ch.codePointAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const stream = (seed, key) => numbers(`${seed}|${key}`);

export function newSeed(bytes = 4) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function shuffle(seed, key, list) {
  const next = stream(seed, key);
  const deck = [...list];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * Shuffles the list by seed, starts at entry `turn` and takes the first that fits, so a reroll never repeats until the list runs out.
 * Narrowing what fits never changes a pick that still fits, so locking one part leaves the rest alone.
 */
export function pick(seed, key, list, turn = 0, fits = () => true) {
  const deck = shuffle(seed, key, list);
  for (let i = 0; i < deck.length; i++) {
    const entry = deck[(turn + i) % deck.length];
    if (fits(entry)) return entry;
  }
  return undefined;
}

/** The same deck, without whatever doesn't fit, so that rerolls count only what does. */
export function pickFit(seed, key, list, fits, turn = 0) {
  const deck = shuffle(seed, key, list).filter(fits);
  return deck[turn % deck.length];
}
