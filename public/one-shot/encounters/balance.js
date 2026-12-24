// How hard a fight is, and which enemies make one of the right size.
import { BUDGETS, CR_XP } from './library/levels.js';

export const dangers = [
  { id: 'low', name: 'Easy' },
  { id: 'moderate', name: 'Medium' },
  { id: 'high', name: 'Hard' },
  { id: 'deadly', name: 'Deadly' },
];

export const mixes = [
  { id: 'leader', name: 'Leader and followers' },
  { id: 'few', name: 'A few equals' },
  { id: 'horde', name: 'A crowd' },
  { id: 'solo', name: 'One big enemy' },
];

// Wherever there is a `level` below, it is one level for the whole party, or a list with the level of each of them.
const levelsOf = (level, partySize) => (Array.isArray(level) ? level : Array(partySize).fill(level));

/** The most XP that still counts as each danger. "Deadly" is a house rule: 1.3 times a hard fight. */
export function limits(level, partySize) {
  const [low, moderate, high] = [0, 1, 2].map((i) => levelsOf(level, partySize).reduce((sum, one) => sum + BUDGETS[one][i], 0));
  return { low, moderate, high, deadly: Math.round(high * 1.3) };
}

/** The XP a fight of this danger has: more than the danger below allows, and no more than its own limit. */
export function rangeFor(level, partySize, danger) {
  const limit = limits(level, partySize);
  return { over: { low: limit.low / 2, moderate: limit.low, high: limit.moderate, deadly: limit.high }[danger], upTo: limit[danger] };
}

const xpOf = (group) => CR_XP[group.cr] * group.count;
export const totalXp = (groups) => groups.reduce((sum, group) => sum + xpOf(group), 0);
const headcount = (groups) => groups.reduce((sum, group) => sum + group.count, 0);

const TOO_LITTLE = { id: 'trivial', name: 'Too easy' };
const TOO_MUCH = { id: 'overwhelming', name: 'Too deadly' };
/** What a number of XP amounts to for this party. */
export function rate(xp, level, partySize) {
  const limit = limits(level, partySize);
  if (xp <= limit.low / 2) return TOO_LITTLE;
  return dangers.find(({ id }) => xp <= limit[id]) ?? TOO_MUCH;
}

/** The highest challenge rating that can't flatten somebody before they get a turn. */
export const crCap = (level) => (level < 5 ? level : level < 11 ? level + 2 : level + 3);
const crNumber = (cr) => (cr.includes('/') ? 1 / Number(cr.slice(2)) : Number(cr));
export const isTooStrong = (cr, level, extra = 0) => crNumber(cr) > crCap(level) + extra;
/** How far over that one big enemy can go, if it was asked for and nothing weaker is enough. It has to be worth as much as a whole group. */
export const bossExtra = (level) => (level < 3 ? 1 : 3);

export function mixOf(groups) {
  const [top, next] = [...groups].sort((a, b) => CR_XP[b.cr] - CR_XP[a.cr]);
  const count = headcount(groups);
  if (count === 1) return 'solo';
  if (count > 2 && top.count === 1 && CR_XP[top.cr] >= CR_XP[next.cr] * 1.5) return 'leader';
  return 'few';
}
// The same, but a lot of enemies without a leader is a crowd, which depends on the party.
export const mixFor = (groups, partySize) => {
  const mix = mixOf(groups);
  return mix === 'few' && headcount(groups) > Math.max(3, partySize) ? 'horde' : mix;
};

const most = (partySize) => Math.max(3, partySize * 2); // any more than two each is a long wait between turns

/** Every group of up to three kinds that comes to more than `over` XP and no more than `upTo`. */
export function groupsWithin(members, { partySize, over, upTo }) {
  const found = [];
  const slots = most(partySize);
  // Nothing so weak that it is only there to make up the numbers.
  const kinds = members.filter((m) => CR_XP[m.cr] <= upTo && CR_XP[m.cr] >= upTo * 0.025).sort((a, b) => CR_XP[b.cr] - CR_XP[a.cr]);
  const add = (from, groups, xp, count) => {
    if (xp > over) found.push(groups);
    if (groups.length === 3) return;
    for (let i = from; i < kinds.length; i++) {
      const each = CR_XP[kinds[i].cr];
      const top = Math.min(kinds[i].unique ? 1 : slots, slots - count, Math.floor((upTo - xp) / each));
      // Three kinds is only for a leader with two kinds of followers.
      if (groups.length === 2 && groups[0].count > 1) return;
      for (let n = 1; n <= top; n++) add(i + 1, [...groups, { ...kinds[i], count: n }], xp + each * n, count + n);
    }
  };
  add(0, [], 0, 0);
  return found;
}

/** For when nothing fits: whatever comes nearest to `upTo`, going over it only if even the weakest does. */
export function nearest(members, { partySize, upTo }) {
  const slots = most(partySize);
  const options = members.map((m) => ({ ...m, count: m.unique ? 1 : Math.max(1, Math.min(slots, Math.floor(upTo / CR_XP[m.cr]))) }));
  const under = options.filter((m) => xpOf(m) <= upTo);
  return [(under.length ? under : options).reduce((best, m) => (Math.abs(upTo - xpOf(m)) < Math.abs(upTo - xpOf(best)) ? m : best))];
}

/** What adding or taking away the most common enemy would do, as the smallest change that makes a difference each way. */
export function adjustments(groups, level, partySize) {
  const now = totalXp(groups);
  const { id } = rate(now, level, partySize);
  const common = [...groups].filter((g) => !g.unique).sort((a, b) => b.count - a.count || CR_XP[a.cr] - CR_XP[b.cr])[0];
  if (!common) return [];
  const result = [];
  for (const step of [-1, 1]) {
    const furthest = step < 0 ? common.count - (groups.length === 1 ? 1 : 0) : 30;
    for (let n = 1; n <= furthest; n++) {
      const danger = rate(now + step * n * CR_XP[common.cr], level, partySize);
      if (danger.id === id) continue;
      result.push({ change: step * n, name: common.name, danger });
      break;
    }
  }
  return result;
}
