// What a class can use so many times between rests, for the Core tab and the Markdown download.
// Worked out from the finished sheet, so that characters saved before this was added have it too.
// Subclass features aren't covered, and rangers have nothing to count but spell slots.
import { by } from './generator/library/steps.js';
import { modifier } from './generator/character.js';

// An ability modifier, for a total that depends on one.
const from = (ability, total) => ({ level, scores }) => total(modifier(scores[ability]), level);
const atLeastOne = (bonus) => Math.max(1, bonus);
const steps = (...pairs) => ({ level }) => by(level, pairs);

// Each has the level it starts at, its name and how many there are. `scored` ones depend on an ability score.
const RESOURCES = {
  Artificer: [
    { from: 2, name: 'Infused items', total: steps([2, 2], [6, 3], [10, 4], [14, 5], [18, 6]) },
    { from: 7, name: 'Flash of genius', total: from('Intelligence', atLeastOne), scored: true },
    { from: 11, name: 'Stored spell', total: from('Intelligence', (bonus) => 2 * atLeastOne(bonus)), scored: true },
  ],
  Barbarian: [{ from: 1, name: 'Rage', total: steps([1, 2], [3, 3], [6, 4], [12, 5], [17, 6], [20, '∞']) }],
  Bard: [{
    from: 1, name: ({ level }) => `Inspiration d${by(level, [[1, 6], [5, 8], [10, 10], [15, 12]])}`, total: from('Charisma', atLeastOne), scored: true,
  }],
  Chef: [
    { from: 3, name: 'Healing dish', total: ({ level }) => Math.floor(level / 2) },
    { from: 10, name: 'Fast food', total: from('Wisdom', (bonus) => atLeastOne(Math.floor(bonus / 2))), scored: true },
    { from: 16, name: 'Entrées', total: () => 3 },
    { from: 20, name: 'Master chef', total: () => 1 },
  ],
  Cleric: [
    { from: 2, name: 'Channel divinity', total: steps([2, 1], [6, 2], [18, 3]) },
    { from: 10, name: 'Intervention', total: () => 1 },
  ],
  Druid: [{ from: 2, name: 'Wild shape', total: steps([2, 2], [20, '∞']) }],
  Fighter: [
    { from: 1, name: 'Second wind', total: () => 1 },
    { from: 2, name: 'Action surge', total: steps([2, 1], [17, 2]) },
    { from: 9, name: 'Indomitable', total: steps([9, 1], [13, 2], [17, 3]) },
  ],
  Monk: [{ from: 2, name: 'Ki points', total: ({ level }) => level }],
  Paladin: [
    { from: 1, name: 'Lay on hands', total: ({ level }) => level * 5 }, // hit points, not uses
    { from: 1, name: 'Divine sense', total: from('Charisma', (bonus) => Math.max(0, 1 + bonus)), scored: true },
    { from: 3, name: 'Channel divinity', total: () => 1 },
    { from: 14, name: 'Cleansing touch', total: from('Charisma', atLeastOne), scored: true },
  ],
  Rogue: [
    { from: 1, name: 'Sneak attack', total: ({ level }) => `${Math.ceil(level / 2)}d6`, note: 'Once a turn' },
    { from: 20, name: 'Stroke of luck', total: () => 1 },
  ],
  Sorcerer: [{ from: 2, name: 'Sorcery points', total: ({ level }) => level }],
  Warlock: [
    { from: 11, name: 'Mystic arcanum', total: steps([11, 1], [13, 2], [15, 3], [17, 4]) },
    { from: 20, name: 'Eldritch master', total: () => 1 },
  ],
  Wizard: [
    { from: 1, name: 'Arcane recovery', total: () => 1 },
    { from: 20, name: 'Signature spells', total: () => 2 },
  ],
};

/**
 * Lists them as `{ name, total, fromScores, note }`. `total` is ∞ where there is no limit. `fromScores` is whether it
 * depends on the ability scores. One with a `note` isn't used up, and the note says when it applies.
 */
export function classResources(character) {
  const given = { level: character.Level, scores: character['Ability Scores'] };
  return (RESOURCES[character.Class.Class] ?? []).filter((entry) => given.level >= entry.from)
    .map(({ name, total, scored = false, note = null }) => (
      { name: typeof name === 'function' ? name(given) : name, total: total(given), fromScores: scored, note }));
}
