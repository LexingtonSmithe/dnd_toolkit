// The Markdown download.
const read = (text) => text.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n');
const lead = (label, text) => `**${label}:** ${text}`;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const person = (title, n) => [
  `### ${title}: ${n.name}`,
  `${n.ancestry} ${n.occupation}, with ${n.look}.`,
  lead('Mood', `${n.mood.name}. ${n.mood.text}.`),
  lead('Why them', `${capital(n.connection)}.`),
  lead('Play them', `${capital(n.mannerism)}. Wants ${n.want}. Fears ${n.fear}.`),
  lead('Secret', `${capital(n.secret)}.`),
];

const encounter = (e) => [
  ['| Enemy | No. | CR | Stat block |', '| --- | --- | --- | --- |', ...e.enemies.map((m) => (
    `| ${m.name}${m.leader ? ' (leads)' : ''} | ${m.count} | ${m.cr} | ${m.statblock}${m.inSrd ? '' : ' (not in SRD)'} |`))].join('\n'),
  lead(e.tactic.name, e.tactic.text),
  ...(e.specialRule ? [lead(e.threat.name, e.specialRule)] : []),
  ...e.notes.map((note) => `*${note}*`),
];

function room(r) {
  const parts = [`## ${r.number}. ${r.name}`];
  if (r.readAloud) parts.push(read(r.readAloud));
  if (r.encounter) parts.push(...encounter(r.encounter));
  for (const text of [r.villainRole, r.clue]) if (text) parts.push(text);
  if (r.challenge) {
    const c = r.challenge;
    parts.push(lead(c.name, c.text));
    if (c.type === 'puzzle') parts.push(lead('Solution', c.solution), lead('Hints', c.hints.join(' ')), lead('If they get stuck', c.skip));
    else parts.push(lead('Win them over', c.approach), lead('If it goes badly', c.fail));
  }
  if (r.setback) parts.push(lead(r.setback.name, r.setback.text), lead('Way out', r.setback.out), lead('Cost', r.setback.cost));
  if (r.reward) parts.push(lead(r.reward.name, r.reward.text), lead('Treasure', r.reward.treasure), lead('Next adventure', r.reward.hook));
  return parts;
}

export function toMarkdown(o) {
  const talker = o.rooms.find((r) => r.challenge)?.challenge.npc;
  return `${[
    `# ${o.title}`,
    `Level ${o.settings.level}, ${o.settings.partySize} players. ${o.setup.setting.name}, ${o.setup.time.name.toLowerCase()}. ${o.setup.faction.name}.`,
    lead('Their goal', `${o.setup.goal.name}. ${o.setup.goal.stakes}`),
    lead(`Hazard, ${o.setup.hazard.name}`, o.setup.hazard.effect),
    '## Intro', read(o.scripts.intro),
    ...o.rooms.flatMap(room),
    '## People',
    ...person('Quest giver', o.setup.patron), ...person('Villain', o.setup.villain), ...(talker ? person('Room 2', talker) : []),
    '## Outro if they win', read(o.scripts.outro.success),
    '## Outro if they lose', read(o.scripts.outro.failure),
  ].join('\n\n')}\n`;
}
