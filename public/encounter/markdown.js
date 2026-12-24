// What the sheet says about a fight, and the Markdown download.
import { plural } from './encounters/encounter.js';
import { abilities, details, signed, vitals } from './stats.js';

const number = (n) => n.toLocaleString('en-GB');
export const balanceText = ({ balance }) => balance.rating.name.toLowerCase();
export const xpText = ({ balance: { xp, xpEach }, party }) => `Worth ${number(xp)} XP${party.partySize > 1 ? `, or ${number(xpEach)} each` : ''}.`;

/** Everything for the DM, as [label, text]. */
export function fightLines({ faction, start, aim, twist, hazard, place, balance, notes }) {
  const adjust = balance.adjustments.map(({ change, name, danger }) => {
    const n = Math.abs(change);
    return `${n} ${change < 0 ? 'fewer' : 'more'} ${n === 1 ? name : plural(name)} makes it ${danger.name.toLowerCase()}`;
  });
  return {
    balance: [...(adjust.length ? [['To change it', `${adjust.join('. ')}.`]] : []), ...notes.map((note) => ['', note])],
    running: [[start.name, start.text], ['Tactics', faction.style], ['What they want', aim.text], ...(twist.text ? [[`Twist, ${twist.name.toLowerCase()}`, twist.text]] : [])],
    place: [...place.features.map(({ name, text }) => [name, text]), ...(hazard.text ? [[`Hazard, ${hazard.name.toLowerCase()}`, hazard.text]] : [])],
  };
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
  const { balance, running, place } = fightLines(fight);
  return `${[
    `# ${fight.title}`,
    `${fight.balance.rating.name} for ${fight.party.partySize} at level ${fight.party.level}. ${xpText(fight)}`,
    '## Read aloud', fight.readAloud.split('\n').map((text) => `> ${text}`.trimEnd()).join('\n'),
    '## Enemies', `${fight.group}.`, ...balance.map(lead),
    '## Running the fight', ...running.map(lead),
    '## Use the place', ...place.map(lead),
    ...fight.enemies.flatMap(statBlock),
    '---', fight.attribution,
  ].join('\n\n')}\n`;
}
