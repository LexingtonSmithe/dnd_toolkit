// Subclasses from Xanathar's Guide to Everything, Tasha's Cauldron of Everything and the Sword
// Coast Adventurer's Guide (2014 rules), by class. One that is in more than one of the books
// is listed under the latest.
//
// None of these are in the SRD. The text is original: short summaries, not the full rules.
//
// Each subclass has a `description`, and any of these:
// - `traits`: features gained at level 1, for classes that choose their subclass then
// - `features`: ones gained later, as in advancement.js
// - `proficiencies` and `tools`: gained at level 1. Later ones go on the feature that gives them
// - `spells`: two of each level from 1st to 5th, like those in spellcasting.js
// - `gives`: spells known for free, as [level gained, name]
// - `kinds`: more spells for `spells`, by the kind of patron chosen
// - `lists`: another class whose spells can be learned too
import arcane from './arcane.js';
import divine from './divine.js';
import martial from './martial.js';
import nature from './nature.js';

const byClass = { ...arcane, ...divine, ...martial, ...nature };
const all = Object.entries(byClass).flatMap(([className, subclasses]) => (
  Object.entries(subclasses).map(([name, entry]) => ({ className, name, ...entry }))));

// One part of every subclass that has it, by subclass name.
const partOf = (part) => Object.fromEntries(all.filter((entry) => entry[part]).map((entry) => [entry.name, entry[part]]));

const addedNames = (className) => Object.keys(byClass[className] ?? {});

export { all, partOf, addedNames };
