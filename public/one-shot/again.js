// Rolling the quest, setting, enemies, villain or hazard again, one at a time.

/** What the page shows for each part, from the setup of a one-shot. */
export const PARTS = {
  goal: (setup) => setup.goal, setting: (setup) => setup.setting, faction: (setup) => setup.faction,
  villain: (setup) => setup.villain.type, hazard: (setup) => setup.hazard,
};
// These have to suit the setting, so a new one can change them.
const SUIT_THE_SETTING = ['faction', 'hazard'];

/**
 * Rolls a part until it is something else, as the next in the list can be the one already there. `roll` makes the setup for some rerolls,
 * and `most` is how many there are to choose from. A new setting keeps the enemies and hazard wherever they suit it.
 * Returns the new rerolls, or null if nothing else fits.
 */
export function rollAgain(part, { before, rerolls, roll, most }) {
  const idOf = (key, setup) => PARTS[key](setup).id;
  const search = (key, from, first, found) => {
    for (let i = first; i <= most(key); i++) {
      const next = i ? { ...from, [key]: ((from[key] ?? 0) + i) % 1000 } : from;
      if (found(idOf(key, roll(next)))) return next;
    }
    return null;
  };
  let next = search(part, rerolls, 1, (id) => id !== idOf(part, before));
  if (next && part === 'setting') for (const key of SUIT_THE_SETTING) next = search(key, next, 0, (id) => id === idOf(key, before)) ?? next;
  return next;
}
