// The Markdown download.
import { abilities, details, signed, vitals } from '../encounter/stats.js';

const read = (text) => text.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n');
const lead = (label, text) => `**${label}${label.endsWith('?') ? '' : ':'}** ${text}`;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const leads = (list) => list.map((entry) => lead(entry.name, entry.text));
const person = (title, n) => [
  `### ${title}: ${n.name}`,
  `${n.ancestry} ${n.occupation}, with ${n.look}.`,
  lead('Mood', `${n.mood.name}. ${n.mood.text}.`),
  lead('Voice', `${n.voice}.`),
  lead('Habit', `${n.habit}.`),
  lead('Wants', `${capital(n.want)}.`),
  lead('Secret', `${capital(n.secret)}.`),
  ...(n.own ? [lead('Also wants', `${capital(n.own.want)}.`), lead('Also hides', `${capital(n.own.secret)}.`)] : []),
  ...(n.scene ? [lead(n.scene.name, `This comes up in room ${n.scene.room}.`)] : []),
];

function statBlock({ name: title, description, statblock: b }) {
  const group = (name, list) => (list ? [`**${name}**`, ...list.map((e) => `***${e.name}.*** ${e.text.replaceAll('\n', '  \n')}`)] : []);
  return [
    `#### ${title}`, description,
    vitals(b).map(([name, value]) => `**${name}** ${value}`).join(' · '),
    abilities(b).map(({ short, bonus }) => `${short} ${signed(bonus)}`).join(' · '),
    details(b).map(([name, value]) => `- ${lead(name, value)}`).join('\n'),
    ...group('Traits', b.traits), ...group('Actions', b.actions), ...group('Reactions', b.reactions), ...group('Legendary actions, 3 a round', b.legendary),
  ];
}

const fight = ({ encounter: e, villainRole, lines = [] }) => [
  '### Enemies', `${e.group}.`,
  ...(villainRole ? [lead('The villain', villainRole)] : []),
  ...lines.map(({ name, text }) => lead(name, `“${text}”`)),
  ...e.notes,
  ...e.enemies.flatMap((m) => statBlock(m)),
];

// What to say, what happens, then who is there.
const room = (r, ...parts) => [`## ${r.number}. ${r.name}`, ...parts.flat(), ...(r.hazards ?? []).map((h) => lead(`${h.trap ? 'Trap' : 'Hazard'}, ${h.name}`, capital(h.effect))), ...(r.scene ? [`### ${r.scene.name}`, r.scene.text] : [])];

export function toMarkdown(o) {
  const [entrance, challenge, setback, climax, ending] = o.rooms;
  const { setup, settings, difficulty, scripts } = o;
  const inTheWay = (it) => [lead(it.name, it.text), ...leads(it.ways), lead(it.costLabel, it.cost)];
  const c = challenge.challenge;
  const s = setback.setback;
  const { tactic, specialRule, threat } = climax.encounter;
  return `${[
    `# ${o.title}`,
    `Level ${settings.level}, ${settings.partySize} players. ${setup.setting.name}. ${setup.faction.name}. ${setup.hazard.id === 'none' ? 'No hazard' : setup.hazard.name}. Usual DC ${difficulty.dc}.`,
    '## Setup', '### Intro script', read(scripts.intro),
      '### The premise', lead('The plot', setup.premise.plot), lead('How it starts', setup.premise.start), lead('Where', setup.premise.route), lead('The reward', setup.premise.reward),
      ...person('Quest giver', setup.patron),
    ...room(entrance, read(entrance.readAloud), entrance.encounter ? lead(entrance.encounter.tactic.name, entrance.encounter.tactic.text) : inTheWay(entrance.entrance), entrance.area.text, lead('Search the area', entrance.area.search),
      entrance.encounter ? fight(entrance) : []),
    ...room(challenge, read(challenge.readAloud), inTheWay(c),
      c.npc ? person('Who they meet', c.npc) : []),
    ...room(setback, read(setback.readAloud), lead(s.name, s.text), lead('Way out', s.out), lead('Cost', s.cost), setback.encounter ? fight(setback) : []),
    ...room(climax, read(climax.readAloud), lead(tactic.name, tactic.text), climax.contest ? [leads(climax.contest.ways), lead('If it goes wrong', climax.contest.cost), climax.contest.ifFight ? lead('If it comes to a fight', climax.contest.ifFight) : []].flat() : specialRule ? lead(threat.name, specialRule) : [],
      '### Use the room', leads(climax.features),
      fight(climax), person('Villain', setup.villain)),
    ...room(ending, read(ending.readAloud), lead(ending.reward.name, ending.reward.text), lead('Next adventure', ending.reward.hook),
      '### Treasure', lead('Payment', ending.treasure.payment), ending.treasure.items.map((item) => lead(`${item.name} (${item.rarity.toLowerCase()})`, item.text))),
    '### Outro if they win', read(scripts.outro.success), '### Outro if they lose', read(scripts.outro.failure),
    '---', o.attribution,
  ].join('\n\n')}\n`;
}
