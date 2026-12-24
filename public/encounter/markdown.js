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

/** Everything for the DM, as [label, text]. */
export function fightLines({ theme, enemies, balance, risk, notes }) {
  const isAlone = enemies.length === 1 && enemies[0].count === 1; // the tactics are for a group
  const adjust = balance.adjustments.map(({ change, name, danger }) => {
    const n = Math.abs(change);
    return `${n} ${change < 0 ? 'fewer' : 'more'} ${n === 1 ? name : plural(name)} makes it ${danger.name.toLowerCase()}`;
  });
  return [...(risk ? [['Risky', risk]] : []), ...(isAlone ? [] : [['Tactics', theme.style]]), ...(adjust.length ? [['To change it', `${adjust.join('. ')}.`]] : []), ...notes.map((note) => ['', note])];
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
    `# ${fight.title}`,
    `${fight.balance.rating.name} for ${partyText(fight)}. ${xpText(fight)}`,
    '## Enemies', `${fight.group}.`, ...fightLines(fight).map(lead),
    ...fight.enemies.flatMap(statBlock),
    '---', fight.attribution,
  ].join('\n\n')}\n`;
}
