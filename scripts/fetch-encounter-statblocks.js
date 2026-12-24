// Writes the stat blocks the enemies use to public/encounter/encounters/library/statblocks.js.
// Run it with `npm run statblocks:encounter` after adding an enemy. The text is from the System Reference Document 5.1 (CC BY 4.0).
import { writeFile } from 'node:fs/promises';
import factions from '../public/encounter/encounters/library/factions.js';
import themes from '../public/encounter/encounters/library/themes.js';

const API = 'https://www.dnd5eapi.co/api/2014/monsters';
const ABILITIES = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
const get = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response.json();
};
const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const CR = { 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' };

function usage(entry) {
  const u = entry.usage;
  if (!u || /\(/.test(entry.name)) return entry.name;
  if (u.type === 'per day') return `${entry.name} (${u.times}/Day)`;
  if (u.type === 'recharge on roll') return `${entry.name} (Recharge ${u.min_value}${u.min_value < 6 ? '–6' : ''})`;
  if (u.type.startsWith('recharge after rest')) return `${entry.name} (Recharges after a ${u.rest_types.join(' or ')} Rest)`;
  return entry.name;
}
const entries = (list) => list?.length
  ? list.map((e) => ({ name: usage(e), text: e.desc.replace(/\r/g, '').replace(/\n{2,}/g, '\n').replace(/ {2,}/g, ' ').trim() })) : undefined;

function armour(classes) {
  return classes.map((c) => {
    const note = c.type === 'natural' ? 'natural armour'
      : [...(c.armor ?? []).map((a) => a.name.toLowerCase()), c.spell?.name && `with ${c.spell.name.toLowerCase()}`, c.condition?.name && `while ${c.condition.name.toLowerCase()}`, c.desc].filter(Boolean).join(', ');
    return note ? `${c.value} (${note})` : `${c.value}`;
  }).join(', ');
}

function condense(m) {
  const proficient = (kind) => m.proficiencies.filter((p) => p.proficiency.index.startsWith(kind))
    .map((p) => `${p.proficiency.name.replace(/^.*?: /, '')} ${signed(p.value)}`).join(', ').replace(/\b[A-Z]{3}\b/g, (a) => a[0] + a.slice(1).toLowerCase()) || undefined;
  const list = (values) => values.join('; ') || undefined;
  return {
    name: m.name,
    kind: `${m.size} ${m.type}${m.subtype ? ` (${m.subtype})` : ''}, ${m.alignment}`,
    type: m.type,
    ac: m.armor_class[0].value, armour: armour(m.armor_class),
    hp: m.hit_points, dice: m.hit_points_roll.replace(/\s*([+-])\s*/, ' $1 ').replace('-', '−'),
    speed: Object.entries(m.speed).map(([how, far]) => (how === 'walk' ? far : how === 'hover' ? 'hover' : `${how} ${far}`)).join(', '),
    scores: ABILITIES.map((a) => m[a]),
    saves: proficient('saving-throw'), skills: proficient('skill'),
    vulnerable: list(m.damage_vulnerabilities), resists: list(m.damage_resistances), immune: list(m.damage_immunities),
    // The source sometimes lists blinded twice, where the rules say blinded and deafened.
    unaffected: m.condition_immunities.map((c) => c.name.toLowerCase()).map((c, i, all) => (c === 'blinded' && all.indexOf(c) < i ? 'deafened' : c)).join(', ') || undefined,
    senses: Object.entries(m.senses).map(([k, v]) => `${k.replaceAll('_', ' ').replace('perception', 'Perception')} ${v}`).join(', '),
    languages: m.languages || 'none',
    cr: CR[m.challenge_rating] ?? String(m.challenge_rating),
    traits: entries(m.special_abilities), actions: entries(m.actions), reactions: entries(m.reactions),
    legendary: entries(m.legendary_actions),
  };
}

const inFactions = factions.flatMap((f) => f.members);
const names = new Set(inFactions.map((m) => m.name));
// Themes mostly use the names of enemies in the factions, and those have their blocks there.
const onlyInThemes = themes.flatMap((t) => t.members).filter((m) => !names.has(m.name));
const blockOf = new Map(onlyInThemes.filter((m) => m.block).map((m) => [m.name, m.block]));
const wanted = [...new Set([...inFactions.map((m) => m.block ?? m.name), ...onlyInThemes.map((m) => blockOf.get(m.name) ?? m.name)])].sort();
const known = new Map((await get(API)).results.map((m) => [m.name, m.index]));
// The rules list a block for each shape. These are the ones that fight.
for (const name of wanted) {
  const shape = [', Vampire Form', ', Hybrid Form'].find((form) => known.has(name + form));
  if (!known.has(name) && shape) known.set(name, known.get(name + shape));
}
const missing = wanted.filter((name) => !known.has(name));
if (missing.length) throw new Error(`Not in the open rules: ${missing.join(', ')}`);

// British spelling throughout, except for the names the enemies are looked up by.
const british = (block) => JSON.parse(JSON.stringify(block)
  .replace(/\b([Aa])rmor\b/g, '$1rmour').replace(/([Mm])ulticolored/g, '$1ulticoloured').replace(/([Pp])aralyz(ed|ing)/g, '$1aralys$2'));

const blocks = [];
for (let i = 0; i < wanted.length; i += 6) {
  blocks.push(...await Promise.all(wanted.slice(i, i + 6).map(async (name) => ({ ...british(condense(await get(`${API}/${known.get(name)}`))), name }))));
}
await writeFile(new URL('../public/encounter/encounters/library/statblocks.js', import.meta.url),
  `// Written by scripts/fetch-encounter-statblocks.js from the System Reference Document 5.1 (CC BY 4.0). Don't edit it by hand.\nexport default [\n${blocks.map((b) => `  ${JSON.stringify(b)},`).join('\n')}\n];\n`);
console.log(`${blocks.length} stat blocks written.`);
