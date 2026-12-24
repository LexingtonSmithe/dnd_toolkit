// Moves a character up a level, and says what changed.
import { createCharacter } from './builder.js';
import { subclassTitle } from './library/titles.js';

const names = (spells) => spells.map((spell) => spell.name);
const chosen = (character, test) => character['Spell List'].filter((spell) => !spell.granted_by && !spell.once_a_day && test(spell));
const isCantrip = (spell) => spell.level === 0;

const listOf = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

// The player's own list of spells with new ones added, up to the most allowed.
const topUp = (mine, others, most) => [...mine, ...others.filter((name) => !mine.includes(name))].slice(0, Math.max(most, 0));

/**
 * Spells the player has marked would leave gaps at a higher level, so the new places are
 * filled with what would have been picked for them. `options` are the character's options
 * at the new level. Returns new `known` and `prepared` lists for any the player had set.
 */
function fillSpells(options) {
  const { known, prepared, ...rest } = options;
  if ((!known && !prepared) || options.spells === 'none') return {};
  const automatic = createCharacter(rest);
  const limits = automatic['Spell Casting'];
  if (!limits.Modifier) return {};
  const free = names(automatic['Spell List'].filter((spell) => spell.granted_by));
  const kept = (list) => list.filter((name) => !free.includes(name));
  const result = {};
  if (known) {
    const cantrips = names(chosen(automatic, isCantrip));
    const everyCantrip = names(createCharacter({ ...rest, spells: 'none' })['Spell List'].filter(isCantrip));
    const mine = kept(known);
    result.known = topUp(mine.filter((name) => everyCantrip.includes(name)), cantrips, limits.Cantrips);
    const learns = limits.Known ?? limits.Spellbook;
    if (learns) {
      result.known.push(...topUp(mine.filter((name) => !everyCantrip.includes(name)),
        names(chosen(automatic, (spell) => spell.level > 0 && spell.known)), learns));
    }
  }
  if (prepared) {
    // Only what is known can be prepared, so this comes after the new spells are learned.
    const ready = createCharacter({ ...rest, ...(result.known && { known: result.known }) });
    result.prepared = topUp(kept(prepared), names(chosen(ready, (spell) => spell.level > 0 && spell.prepared)), limits.Prepared);
  }
  return result;
}

const choicesOf = (character) => new Map(character['Class Abilities']
  .flatMap((trait) => (trait.choices ?? []).map((choice) => [choice.name, choice.value])));

// A sentence or two on what a character gained between one level and the next.
function describeLevel(before, after) {
  const had = new Set(before['Class Abilities'].map((trait) => trait.name));
  const picked = choicesOf(before);
  const racial = new Set(before['Racial Abilities'].map((trait) => trait.name));
  const gains = after['Class Abilities'].flatMap((trait) => {
    const [title, detail] = trait.name.split(': ');
    if (title.endsWith(' Improvement') && detail) return had.has(trait.name) ? [] : detail.split(' and ');
    const values = (trait.choices ?? []).filter((choice) => !picked.has(choice.name)).map((choice) => choice.value);
    if (had.has(trait.name) && !values.length) return [];
    return [values.length && !detail ? `${trait.name} (${values.join(', ')})` : trait.name];
  });
  gains.push(...after['Racial Abilities'].map((trait) => trait.name).filter((name) => !racial.has(name)));
  const subclass = after.Class['Sub-Class'];
  if (subclass !== before.Class['Sub-Class']) gains.unshift(subclassTitle(after.Class.Class, subclass));
  const parts = [`${after.Stats['Max Health'] - before.Stats['Max Health']} more hit points`, ...gains];

  // Classes that know their whole list only pick what to prepare.
  const wholeList = 'Prepared' in after['Spell Casting'] && !('Spellbook' in after['Spell Casting']);
  const counts = (spell) => (spell.level && wholeList ? spell.prepared : spell.known);
  const old = new Set(names(before['Spell List'].filter(counts)));
  const fresh = names(after['Spell List'].filter(counts)).filter((name) => !old.has(name));
  const spells = fresh.length ? ` New spells: ${listOf(fresh)}.` : '';
  return `${after.Name} reaches level ${after.Level}: ${listOf(parts)}.${spells}`;
}

export { fillSpells, describeLevel };
