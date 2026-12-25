import { ABILITIES, SKILLS, modifier } from './generator/character.js';
import { signed, isSet, weaponProperties, spellDetails } from './format.js';
import { classResources } from './resources.js';
import { raceTitle, subclassLabel, subclassName } from './generator/library/titles.js';

const table = (headings, rows) => [headings, headings.map(() => '---'), ...rows]
  .map((cells) => `| ${cells.join(' | ')} |`).join('\n');

const list = (items) => items.map((item) => `- ${item}`).join('\n');

const facts = (entries) => list(entries.filter(([, value]) => isSet(value) || value === 0)
  .map(([term, value]) => `**${term}:** ${value}`));

// Each line of a description is a paragraph, or part of a list if it starts with "* ".
const describe = (description) => description.split('\n')
  .map((line) => (line.startsWith('* ') ? `- ${line.slice(2)}` : line))
  .reduce((text, line) => `${text}${line.startsWith('- ') && text.split('\n').at(-1).startsWith('- ') ? '\n' : '\n\n'}${line}`);

const traits = (entries) => entries.map(({ name, description, choices }) => [
  // The choices already say which one, so "Fighting Style: Archery" loses its ending.
  `### ${choices ? name.split(':')[0] : name}`,
  describe(description),
  ...(choices ? [facts(choices.map(({ label, value }) => [label, value]))] : []),
].join('\n\n'));

function spellMark(spells, spell) {
  if (spell.once_a_day) return 'Once a day';
  if (spell.granted_by) return `${spell.level && 'Prepared' in spells ? 'Always prepared' : 'Always known'}, from ${spell.granted_by}`;
  return spell.level && spell.prepared && 'Prepared' in spells ? 'Prepared' : null;
}

function spellSections(c) {
  const spells = c['Spell Casting'];
  const known = c['Spell List'].filter((spell) => spell.known);
  const sections = [];
  if (spells.Modifier) {
    sections.push('## Spellcasting', facts([
      ['Ability', spells.Modifier],
      ['Attack bonus', signed(spells['Spell attack modifier'])],
      ['Save DC', spells['Spell save DC']],
      ['Can prepare', spells.Prepared],
    ]), table(['Spell level', 'Slots'], Object.entries(spells.Slots)));
  }
  if (known.length) sections.push('## Spells');
  for (const level of new Set(known.map((spell) => spell.level))) {
    sections.push(`### ${level ? `Level ${level}` : 'Cantrips'}`);
    for (const spell of known.filter((entry) => entry.level === level)) {
      const mark = spellMark(spells, spell);
      sections.push(`#### ${spell.name}${mark ? ` (${mark})` : ''}`, facts(spellDetails(spells, spell)), describe(spell.description));
    }
  }
  return sections;
}

/** The whole character sheet as a Markdown document. */
export function toMarkdown(c) {
  const stats = c.Stats;
  const bonuses = (values, proficient, expert = []) => Object.entries(values).map(([name, value]) => [
    name, signed(value), expert.includes(name) ? 'Expertise' : proficient.includes(name) ? 'Yes' : '',
  ]);
  const about = [
    [raceTitle(c.Race), c.Race], [c.Class.Class, c.Class], [c.Background.Name, c.Background], [c.Alignment.Alignment, c.Alignment],
  ].map(([name, { Description: description }]) => ({ name, description }));

  return `${[
    `# ${c.Name}`,
    facts([
      ['Level', c.Level],
      ['Race', raceTitle(c.Race)],
      ['Class', c.Class.Class],
      [subclassLabel(c.Class.Class, c.Class['Sub-Class']), subclassName(c.Class['Sub-Class'])],
      ['Background', c.Background.Name],
      ['Alignment', c.Alignment.Alignment],
    ]),
    '## Ability scores',
    table(['Ability', 'Score', 'Modifier'], ABILITIES.map((name) => [
      name, c['Ability Scores'][name], signed(modifier(c['Ability Scores'][name]))])),
    '## Combat',
    facts([
      ['Armour class', stats['Armour Class']],
      ['Initiative', signed(stats.Initiative)],
      ['Speed', `${stats.Speed}ft`],
      ['Hit points', stats['Max Health']],
      ['Hit dice', `${c.Level}d${stats['Hit Die']}`],
      ...classResources(c).map(({ name, total, note }) => [name, note ? `${total} (${note.toLowerCase()})` : total]),
      ['Proficiency bonus', signed(stats['Proficiency Bonus'])],
      ['Passive Perception', stats['Passive Perception']],
      ['Passive Insight', stats['Passive Insight']],
    ]),
    '## Weapons',
    table(['Weapon', 'Range', 'Hit', 'Damage', 'Type', 'Properties'], c.Weapons.map((weapon) => [
      weapon.Name, weapon.Range, signed(weapon['To Hit']), weapon.Damage, weapon['Damage Type'], weaponProperties(weapon)])),
    '## Saving throws',
    table(['Ability', 'Bonus', 'Proficient'], bonuses(c['Saving Throws'], c['Proficient Saves'])),
    '## Skills',
    table(['Skill', 'Bonus', 'Proficient'], bonuses(c.Skills, c['Proficient Skills'], c['Expert Skills'])
      .map(([name, ...rest]) => [`${name} (${SKILLS[name].slice(0, 3)})`, ...rest])),
    '## Proficiencies',
    facts([
      ['Weapons and armour', c.Proficiencies.join(', ')],
      ['Tools', c['Tool Proficiencies'].join(', ')],
      ['Languages', c.Languages.join(', ')],
    ]),
    '## Equipment',
    facts(c.Equipped.map(({ Slot: slot, Item: item, Attuned: attuned }) => [slot, isSet(item) && attuned ? `${item} (attuned)` : item])),
    '### Money',
    facts(Object.entries(c.Money)),
    '### Backpack',
    list(c.Backpack),
    // Humans have none.
    ...(c['Racial Abilities'].length ? ['## Racial traits', ...traits(c['Racial Abilities'])] : []),
    '## Background feature',
    ...traits([c['Background Feature']]),
    '## Class features',
    ...traits(c['Class Abilities']),
    ...spellSections(c),
    '## Appearance',
    facts(Object.entries(c.Appearance)),
    '## Personality',
    facts([
      ['Trait', c.Personality['Personality Trait']],
      ['Ideal', c.Personality.Ideals],
      ['Bond', c.Personality.Bond],
      ['Flaw', c.Personality.Flaws],
    ]),
    '## About',
    ...traits(about),
  ].filter(Boolean).join('\n\n')}\n`;
}
