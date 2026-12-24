// The Markdown download.
import { TEXTS } from './npcs/npc.js';
import { lineOf, summary, WINDOWS } from './sheet.js';
import { abilities, details, signed, vitals } from './stats.js';

const lead = (label, text) => `**${label}:** ${text}`;

export function toMarkdown(npc, block, attribution, notes) {
  const group = (name, list) => (list ? [`**${name}**`, ...list.map((e) => `***${e.name}.*** ${e.text.replaceAll('\n', '  \n')}`)] : []);
  return `${[
    `# ${npc.name}`,
    `${summary(npc)}. ${npc.pronouns.name}. Grew up ${npc.origin.name.charAt(0).toLowerCase()}${npc.origin.name.slice(1)}.`,
    npc.impression.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n'),
    ...WINDOWS.flatMap(([title, keys]) => [`## ${title}`, ...(keys.includes('voice') ? [lead('Mood', `${npc.mood.name}. ${npc.mood.text}.`), lead('Disposition', `${npc.disposition.name}. ${npc.disposition.text}.`)] : []),
      ...keys.map((key) => lead(TEXTS[key], lineOf(npc, key)))]),
    `## In a fight: ${block.name}`,
    vitals(block).map(([name, value]) => `**${name}** ${value}`).join(' · '),
    abilities(block).map(({ short, bonus }) => `${short} ${signed(bonus)}`).join(' · '),
    details(block).map(([name, value]) => `- ${lead(name, value)}`).join('\n'),
    ...group('Traits', block.traits), ...group('Actions', block.actions), ...group('Reactions', block.reactions),
    ...(notes ? ['## Notes', notes] : []),
    '---', attribution,
  ].join('\n\n')}\n`;
}
