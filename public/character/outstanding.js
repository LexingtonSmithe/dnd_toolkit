// What a character still has to choose, for the Spells tab and the check before printing.

/**
 * How many spells are chosen, and the most there can be. Spells that come free are left out.
 * `learned` is null for classes that know their whole list, and `prepared` for those that don't prepare.
 */
export function spellProgress(character) {
  const spells = character['Spell Casting'];
  if (!spells.Modifier) return null;
  // A warlock's once a day spells are also extra to what can be learned.
  const count = (test) => character['Spell List'].filter((spell) => !spell.granted_by && !spell.once_a_day && test(spell)).length;
  const learns = spells.Known ?? spells.Spellbook;
  return {
    cantrips: { chosen: count((spell) => spell.level === 0 && spell.known), most: spells.Cantrips },
    learned: learns ? { chosen: count((spell) => spell.level > 0 && spell.known), most: learns } : null,
    prepared: 'Prepared' in spells
      ? { chosen: count((spell) => spell.level > 0 && spell.prepared), most: spells.Prepared } : null,
  };
}

/**
 * Lists anything left to do, as `{ tab, text }`. `unrolled` is whether the ability scores are still to
 * be rolled, in which case how many spells can be prepared isn't known yet.
 */
export function outstanding(character, { unrolled = false } = {}) {
  const found = [];
  if (unrolled) found.push({ tab: 'Core', text: 'The ability scores haven’t been rolled.' });
  const progress = spellProgress(character);
  if (!progress) return found;
  const check = (part, one, many, verb) => {
    if (!part || part.chosen >= part.most) return;
    const missing = part.most - part.chosen;
    found.push({ tab: 'Spells', text: `${missing} more ${missing === 1 ? one : many} to ${verb} (${part.chosen} of ${part.most} chosen).` });
  };
  check(progress.cantrips, 'cantrip', 'cantrips', 'choose');
  check(progress.learned, 'spell', 'spells', 'learn');
  if (!unrolled) check(progress.prepared, 'spell', 'spells', 'prepare');
  return found;
}
