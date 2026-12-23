// The Markdown download.
const read = (text) => text.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n');
const lead = (label, text) => `**${label}${label.endsWith('?') ? '' : ':'}** ${text}`;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const leads = (list) => list.map((entry) => lead(entry.name, entry.text));
const person = (title, n) => [
  `### ${title}: ${n.name}`,
  `${n.ancestry} ${n.occupation}, with ${n.look}.`,
  lead('Mood', `${n.mood.name}. ${n.mood.text}.`),
  lead('Wants', `${capital(n.want)}.`),
  lead('Secret', `${capital(n.secret)}.`),
  ...(n.scene ? [lead(n.scene.name, `This comes up in room ${n.scene.room}.`)] : []),
];

const ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const withModifier = (score) => {
  const bonus = Math.floor((score - 10) / 2);
  return `${score} (${bonus < 0 ? '−' : '+'}${Math.abs(bonus)})`;
};

function statBlock(title, b) {
  const group = (name, list) => (list ? [`**${name}**`, ...list.map((e) => `***${e.name}.*** ${e.text.replaceAll('\n', '  \n')}`)] : []);
  const lines = [
    ['Armour class', b.armour], ['Hit points', `${b.hp} (${b.dice})`], ['Speed', b.speed], ['Saves', b.saves], ['Skills', b.skills],
    ['Weak to', b.vulnerable], ['Resists', b.resists], ['Immune to', b.immune], ['Can’t be', b.unaffected], ['Senses', b.senses], ['Languages', b.languages],
  ].filter(([, value]) => value);
  return [
    `#### ${title}`, `*${b.name} stat block. ${b.kind}. CR ${b.cr}*`,
    lines.map(([name, value]) => `- ${lead(name, value)}`).join('\n'),
    [ABILITIES, ABILITIES.map(() => '---'), b.scores.map(withModifier)].map((row) => `| ${row.join(' | ')} |`).join('\n'),
    ...group('Traits', b.traits), ...group('Actions', b.actions), ...group('Reactions', b.reactions), ...group('Legendary actions, 3 a round', b.legendary),
  ];
}

const fight = ({ encounter: e, villainRole }) => [
  '### Enemies',
  ['| Enemy | No. | AC | HP | CR |', '| --- | --- | --- | --- | --- |', ...e.enemies.map((m) => (
    `| ${m.name}${m.leader ? ' (leads)' : ''} | ${m.count} | ${m.statblock.ac} | ${m.statblock.hp} | ${m.cr} |`))].join('\n'),
  lead('How they fight', e.faction.style),
  ...(villainRole ? [lead('The villain', villainRole)] : []),
  ...e.notes,
  ...e.enemies.flatMap((m) => statBlock(m.name, m.statblock)),
];

// What to say, what happens, then who is there.
const room = (r, ...parts) => [`## ${r.number}. ${r.name}`, `*About ${r.minutes} minutes.*`, ...parts.flat(), ...(r.scene ? [`### ${r.scene.name}`, r.scene.text] : [])];

export function toMarkdown(o) {
  const [entrance, challenge, setback, climax, ending] = o.rooms;
  const { setup, settings, difficulty, scripts } = o;
  const c = challenge.challenge;
  const s = setback.setback;
  const { tactic, specialRule, threat } = climax.encounter;
  return `${[
    `# ${o.title}`,
    `Level ${settings.level}, ${settings.partySize} players. ${setup.setting.name}. ${setup.faction.name}. ${setup.tone.name}. Usual DC ${difficulty.dc}.`,
    '## Script', '### Intro script', read(scripts.intro),
      '### The premise', lead('The plot', setup.premise.plot), lead('How it starts', setup.premise.start), lead('Where', setup.premise.route), lead('The reward', setup.premise.reward), lead('Tone', `${setup.tone.name}. ${setup.tone.advice}`), lead('Hook', entrance.hook.name), lead('Time', entrance.time.name),
      '### Outro if they win', read(scripts.outro.success), '### Outro if they lose', read(scripts.outro.failure),
      ...person('Quest giver', setup.patron),
    ...room(entrance, read(entrance.readAloud), lead(entrance.encounter.tactic.name, entrance.encounter.tactic.text), leads(entrance.checks),
      fight(entrance)),
    ...room(challenge, read(challenge.readAloud), lead(c.name, c.text),
      leads(c.ways), lead('If it goes wrong', c.cost),
      c.npc ? person('Who they meet', c.npc) : []),
    ...room(setback, read(setback.readAloud), lead(s.name, s.text), lead('Way out', s.out), lead('Cost', s.cost),
      `### Hazard: ${setback.hazard.name}`, capital(setback.hazard.effect)),
    ...room(climax, read(climax.readAloud), lead(tactic.name, tactic.text), specialRule ? lead(threat.name, specialRule) : [],
      '### Use the room', leads(climax.features),
      fight(climax), person('Villain', setup.villain)),
    ...room(ending, read(ending.readAloud), lead(ending.reward.name, ending.reward.text), lead('Next adventure', ending.reward.hook),
      '### Treasure', lead('Payment', ending.treasure.payment), ending.treasure.items.map((item) => lead(`${item.name} (${item.rarity.toLowerCase()})`, item.text))),
    '---', o.attribution,
  ].join('\n\n')}\n`;
}
