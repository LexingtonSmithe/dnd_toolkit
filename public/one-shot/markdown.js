// The Markdown download.
import { conditionsIn } from './generator/tables.js';

const read = (text) => text.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n');
const lead = (label, text) => `**${label}${label.endsWith('?') ? '' : ':'}** ${text}`;
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const leads = (list) => list.map((entry) => lead(entry.name, entry.text));
const reminders = (text) => conditionsIn(text).map(([name, reminder]) => lead(capital(name), reminder));

const person = (title, n) => [
  `### ${title}: ${n.name}`,
  `${n.ancestry} ${n.occupation}, with ${n.look}.`,
  lead('Mood', `${n.mood.name}. ${n.mood.text}.`),
  lead('Sounds like', `"${n.mood.say}"`),
  lead('Why them', `${capital(n.connection)}.`),
  lead('Play them', `${capital(n.mannerism)}. Wants ${n.want}. Fears ${n.fear}.`),
  lead('Secret', `${capital(n.secret)}.`),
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
  lead('If it’s too easy', e.adjust.harder), lead('If it’s too hard', e.adjust.easier),
  ...e.notes,
  ...e.enemies.flatMap((m) => statBlock(m.name, m.statblock)),
];

// What to say, what happens, then who is there.
const room = (r, ...parts) => [`## ${r.number}. ${r.name}`, `*About ${r.minutes} minutes. ${r.light}.*`, ...parts.flat()];

export function toMarkdown(o) {
  const [entrance, challenge, setback, climax, ending] = o.rooms;
  const { setup, settings, difficulty, scripts } = o;
  const c = challenge.challenge;
  const s = setback.setback;
  const { tactic, specialRule, threat } = climax.encounter;
  return `${[
    `# ${o.title}`,
    `Level ${settings.level}, ${settings.partySize} players. ${setup.setting.name}. ${setup.faction.name}. ${setup.tone.name}. Usual DC ${difficulty.dc}.`,
    ...room(entrance, '### Intro script', read(scripts.intro),
      '### The premise', lead('Hook', entrance.hook.name), lead('Time', entrance.time.name), lead('Their goal', `${setup.goal.name}. ${setup.goal.stakes}`), lead('How to play it', setup.tone.advice),
      '### At the entrance', read(entrance.readAloud), lead(entrance.encounter.tactic.name, entrance.encounter.tactic.text), leads(entrance.checks),
      fight(entrance), person('Quest giver', setup.patron), leads(setup.patron.answers)),
    ...room(challenge, read(challenge.readAloud), lead(c.name, c.text),
      c.type === 'puzzle'
        ? [lead('Solution', c.solution), ...c.hints.map((hint, i) => lead(`Hint ${i + 1}`, hint)), lead('If they get stuck', c.skip)]
        : [lead('Win them over', c.approach), lead('If it goes badly', c.fail)],
      lead('What they gain', c.gain),
      c.npc ? [...person('Who they meet', c.npc), ...statBlock(`If it comes to a fight: ${c.npc.name}`, c.npc.statblock)] : []),
    ...room(setback, read(setback.readAloud), lead(s.name, s.text), lead('Way out', s.out), lead('Cost', s.cost),
      `### Hazard: ${setback.hazard.name}`, capital(setback.hazard.effect), reminders(setback.hazard.effect)),
    ...room(climax, read(climax.readAloud), lead(tactic.name, tactic.text), specialRule ? lead(threat.name, specialRule) : [],
      '### Use the room', leads(climax.features), lead('What they learned', climax.leverage),
      fight(climax), person('Villain', setup.villain),
      lead('At half health', `"${climax.speech.bloodied}"`), lead('When they fall', `"${climax.speech.end}"`), lead('If the party loses', climax.defeat)),
    ...room(ending, read(ending.readAloud), lead(ending.reward.name, ending.reward.text), lead('Next adventure', ending.reward.hook),
      '### Treasure', lead('Payment', ending.treasure.payment), ending.treasure.items.map((item) => lead(`${item.name} (${item.rarity.toLowerCase()})`, item.text)),
      '### Outro if they win', read(scripts.outro.success), '### Outro if they lose', read(scripts.outro.failure)),
    '---', o.attribution,
  ].join('\n\n')}\n`;
}
