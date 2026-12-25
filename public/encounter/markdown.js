// What the sheet says about a fight, and the Markdown download.
import { plural, together } from './encounters/encounter.js';
import { abilities, details, signed, vitals } from './stats.js';

const number = (n) => n.toLocaleString('en-GB');
export const balanceText = ({ balance }) => balance.rating.name.toLowerCase();
export const xpText = ({ balance: { xp, xpEach }, party }) => `Worth ${number(xp)} XP${party.partySize > 1 ? `, or ${number(xpEach)} each` : ''}.`;

/** Such as "4 at level 3", or "3 at levels 2, 3 and 5". */
export function partyText({ party: { partySize, levels } }) {
  return `${partySize} at ${new Set(levels).size === 1 ? `level ${levels[0]}` : `levels ${together(levels)}`}`;
}

/** How they fight. A fight saved before each enemy had its own tactics has one line for all of them. */
function tacticsLines({ theme, enemies, teamwork }) {
  if (enemies.some(({ tactics }) => tactics)) return [...enemies.map(({ name, tactics }) => [`${name} tactics`, tactics]), ...(teamwork ? [['Together', teamwork]] : [])];
  const isAlone = enemies.length === 1 && enemies[0].count === 1; // that line is for a group
  return isAlone ? [] : [['Tactics', theme.style]];
}

/** Everything for the DM, as [label, text]. */
export function fightLines(fight) {
  const { balance, risk, notes } = fight;
  const adjust = balance.adjustments.map(({ change, name, danger }) => {
    const n = Math.abs(change);
    return `${n} ${change < 0 ? 'fewer' : 'more'} ${n === 1 ? name : plural(name)} makes it ${danger.name.toLowerCase()}`;
  });
  return [...(risk ? [['Risky', risk]] : []), ...tacticsLines(fight), ...(adjust.length ? [['To change it', `${adjust.join('. ')}.`]] : []), ...notes.map((note) => ['', note])];
}

const lead = ([label, text]) => (label ? `**${label}:** ${text}` : text);

function statBlock({ name: title, description, statblock: b }) {
  const group = (name, list) => (list ? [`**${name}**`, ...list.map((e) => `***${e.name}.*** ${e.text.replaceAll('\n', '  \n')}`)] : []);
  return [
    `## ${title}`, description,
    vitals(b).map(([name, value]) => `**${name}** ${value}`).join(' · '),
    abilities(b).map(({ short, bonus }) => `${short} ${signed(bonus)}`).join(' · '),
    details(b).map((entry) => `- ${lead(entry)}`).join('\n'),
    ...group('Traits', b.traits), ...group('Actions', b.actions), ...group('Reactions', b.reactions), ...group('Legendary actions, 3 a round', b.legendary),
  ];
}

export function toMarkdown(fight) {
  return `${[
    `# ${fight.group}`,
    `${fight.balance.rating.name} for ${partyText(fight)}. ${xpText(fight)}`,
    ...fightLines(fight).map(lead),
    ...fight.enemies.flatMap(statBlock),
    '---', fight.attribution,
  ].join('\n\n')}\n`;
}
