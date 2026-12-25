// What a class can use so many times between rests, for the Core tab and the Markdown download.
// Worked out from the finished sheet, so that characters saved before this was added have it too.
import { by } from './generator/library/steps.js';
import { modifier } from './generator/character.js';

const charisma = (character) => modifier(character['Ability Scores'].Charisma);

const RESOURCES = {
  Bard: (character) => [
    { name: `Inspiration d${by(character.Level, [[1, 6], [5, 8], [10, 10], [15, 12]])}`, total: Math.max(1, charisma(character)), fromScores: true },
  ],
  Paladin: (character) => [
    { name: 'Lay on hands', total: character.Level * 5 }, // hit points, not uses
    { name: 'Divine sense', total: Math.max(0, 1 + charisma(character)), fromScores: true },
  ],
};

/** Lists them as `{ name, total, fromScores }`. `fromScores` is whether the total depends on the ability scores. */
export const classResources = (character) => RESOURCES[character.Class.Class]?.(character) ?? [];
