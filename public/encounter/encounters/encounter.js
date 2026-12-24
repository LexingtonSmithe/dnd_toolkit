// Makes one fight that is as hard as it says it is. The same seed and options always give the same one.
import factionList from './library/factions.js';
import themeList from './library/themes.js';
import statblocks from './library/statblocks.js';
import descriptions from './library/descriptions.js';
import { adjustments, bossExtra, dangers, groupsWithin, isTooStrong, mixes, mixFor, nearest, rangeFor, rate, totalXp } from './balance.js';
import { newSeed, pick, pickFit } from './random.js';

export const factions = factionList;
/** What a fight can be about: broad themes, and then each group of creatures by itself. */
export const themes = [...themeList, ...factionList];
export { dangers, mixes };

export const ATTRIBUTION = 'This work includes material from the System Reference Document 5.1 and the System Reference Document 5.2.1 by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. Both are licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Some stat blocks have been renamed.';

const slug = (name) => name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-');
const blocks = new Map(statblocks.map((block) => [block.name, block]));

// Things that can't hold a conversation, whatever they are led by.
const BEASTS = /beast|dragon|monstrosity|elemental|construct|plant|ooze|aberration/;
/** Everything there is to fight, by id. The same creature can be in more than one group. */
export const creatures = new Map();
const inFactions = factions.flatMap(({ members }) => members);
const known = new Set(inFactions.map(({ name }) => name));
// A theme mostly names enemies that are already here. Anything new is described the first time that it comes up.
const inThemes = themeList.flatMap(({ members }) => members).filter(({ name }) => !known.has(name) && known.add(name));
for (const { name, block: blockName = name, beast, swims, unique } of [...inFactions, ...inThemes]) {
  const block = blocks.get(blockName);
  const isBeast = beast ?? BEASTS.test(block.type);
  const talks = !isBeast && block.scores[3] >= 5;
  creatures.set(slug(name), { id: slug(name), name, cr: block.cr, beast: isBeast, talks, swims: Boolean(swims), unique: Boolean(unique), description: descriptions[name], statblock: block });
}
export const membersOf = (faction) => faction.members.map(({ name }) => creatures.get(slug(name)));

// ---------- Saying how many there are ----------

const SAME = /(folk|Drow|Duergar|Xorn|Merrow|Sahuagin|Spawn|Oni|Erinyes|Triceratops|Undead)$/;
const ODD = { 'Animated Armor': 'Suits of Animated Armour', Efreeti: 'Efreet', Djinni: 'Djinn', 'Violet Fungus': 'Violet Fungi', 'Knife in the Dark': 'Knives in the Dark' };
export function plural(name) {
  if (ODD[name]) return ODD[name];
  const [, first, rest = ''] = name.match(/^(.*?)( of .*)?$/);
  if (SAME.test(first)) return name;
  if (/olf$/.test(first)) return `${first.slice(0, -1)}ves${rest}`;
  if (/[^aeiou]y$/.test(first)) return `${first.slice(0, -1)}ies${rest}`;
  return `${first}${/(s|x|ch|sh)$/.test(first) ? 'es' : 's'}${rest}`;
}
export const together = (list) => [list.slice(0, -1).join(', '), list.at(-1)].filter(Boolean).join(' and ');
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** As a list, such as "Bugbear and 4 Goblins". */
export const groupText = (enemies) => together(enemies.map(({ name, count }) => (count === 1 ? name : `${count} ${plural(name)}`)));

/** As it would be said out loud, such as "a bugbear and four goblins". For Rapid One-Shot Maker, which has things to read out. */
export function spokenGroup(enemies) {
  return together(enemies.map(({ name, count, unique }) => {
    if (unique) return name;
    if (count > 1) return `${NUMBERS[count] ?? count} ${plural(name).toLowerCase()}`;
    return name === 'Animated Armor' ? 'a suit of animated armour' : `${/^(?!uni)[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`;
  }));
}

/** Who they are without the numbers, for the title, such as "Bugbear and Goblins". */
function titleFor(enemies) {
  const names = enemies.map(({ name, count }) => (count === 1 ? name.replace('Armor', 'Armour') : plural(name)));
  return together(names.length > 3 ? [...names.slice(0, 2), 'others'] : names);
}

// ---------- Choosing enemies ----------

// Mostly what makes for a good fight, so a leader comes up more often than one big enemy.
const MIX_DECK = ['leader', 'leader', 'horde', 'few', 'leader', 'few', 'solo'];

/** Every group of a theme's enemies that is as hard as was asked for, by its mix. */
function choicesFor(faction, { levels, level, danger }, extra = 0) {
  const partySize = levels.length;
  const members = membersOf(faction).filter((m) => !m.swims && !isTooStrong(m.cr, level, extra));
  const { over, upTo } = rangeFor(levels, partySize, danger);
  const byMix = {};
  for (const group of groupsWithin(members, { partySize, over, upTo })) (byMix[mixFor(group, partySize)] ??= []).push(group);
  return { faction, members, upTo, byMix };
}

/** One of these groups. Which leads comes first, so that rare combinations aren't drowned out by common ones. Those close to `upTo` are preferred, so that it isn't only just that hard. */
export function chooseGroup(seed, all, { upTo, turn = 0, key = 'enemies' }) {
  const full = all.filter((group) => totalXp(group) >= upTo * 0.85);
  const groups = full.length ? full : all;
  const leads = [...new Set(groups.map(([first]) => first.id))];
  const lead = pick(seed, `${key}:lead`, leads, turn);
  return pick(seed, `${key}:${lead}`, groups.filter(([first]) => first.id === lead), Math.floor(turn / leads.length) + turn);
}

/** Which theme, unless it was asked for, and which of its enemies. */
function rollEnemies(seed, party, { mix, theme }) {
  const deck = theme ? themes.filter(({ id }) => id === theme) : themes.map((_, i) => pick(seed, 'theme', themes, i));
  const kinds = ({ byMix }) => Object.keys(byMix).length;
  const isRight = (c) => (mix ? c.byMix[mix] : kinds(c) > 1);
  // Best of all is the right mix, or some choice of one. One big enemy may then be stronger than usual. Failing that, anything of the right size.
  for (const [works, extra] of [[isRight, 0], ...(mix === 'solo' ? [[isRight, bossExtra(party.level)]] : []), [kinds, 0]]) {
    for (const faction of deck) {
      const choice = choicesFor(faction, party, extra);
      if (!works(choice)) continue;
      const { upTo, byMix } = choice;
      const chosen = byMix[mix] ? mix : pickFit(seed, 'mix', MIX_DECK, (m) => byMix[m]);
      return { theme: faction, groups: chooseGroup(seed, byMix[chosen], { upTo }) };
    }
  }
  // Such as one level 20 with a lot of level 1s: nothing that is fair to all of them adds up to enough.
  const { upTo } = rangeFor(party.levels, party.levels.length, party.danger);
  const off = ({ groups }) => Math.abs(upTo - totalXp(groups));
  return deck.map((faction) => choicesFor(faction, party)).filter(({ members }) => members.length)
    .map(({ faction, members }) => ({ theme: faction, groups: nearest(members, { partySize: party.levels.length, upTo }) }))
    .reduce((best, one) => (off(one) < off(best) ? one : best));
}

/** The theme that most of these belong to, so that they fight like themselves. `usual` wins a draw. */
function themeOf(enemies, usual) {
  const score = (t) => enemies.reduce((sum, { id, count }) => sum + (membersOf(t).some((m) => m.id === id) ? count : 0), 0);
  return themes.reduce((best, t) => (score(t) > score(best) ? t : best), usual);
}

// ---------- The fight ----------

function notesFor(enemies, { levels, danger, theme, mix, custom, rating }) {
  const notes = [];
  const about = theme ? `“${themes.find(({ id }) => id === theme).name}” has nothing that` : 'Nothing';
  const partySize = levels.length;
  if (!custom && rating.id !== danger) notes.push(`${about} makes a fight of exactly this size, so this is the nearest there is.`);
  else if (!custom && mix && mixFor(enemies, partySize) !== mix) notes.push(`“${mixes.find(({ id }) => id === mix).name}” can’t make a fight of this size for this party${theme ? ' with this theme' : ''}, so this is another mix.`);
  const count = enemies.reduce((sum, e) => sum + e.count, 0);
  if (count > Math.max(3, partySize * 2)) notes.push('With more than two enemies for each player, turns take longer and this is harder than it looks.');
  if (count === 1 && partySize > 2 && !enemies[0].statblock.legendary) notes.push('One enemy only gets one turn a round. If the party can stun it or hold it, this will be over quickly.');
  return notes;
}

/** Says so if any of them could be too much for the lowest level in the party, however few XP it is worth. */
function riskOf(enemies, levels) {
  const lowest = Math.min(...levels);
  const strong = enemies.find((e) => isTooStrong(e.cr, lowest));
  return strong ? `${strong.name} hits very hard for level ${lowest}, and could drop somebody in one turn.` : null;
}

/** `levels` has the level of each player. Without it, there are `partySize` of them, all at `level`. */
export function generateEncounter({ seed = newSeed(), level, partySize, levels = Array(partySize).fill(level), danger, theme, mix, enemies: asked, title }) {
  const size = levels.length;
  // No enemy is too strong for the party as a whole, except for one big enemy. `risk` says if one is.
  const average = Math.floor(levels.reduce((sum, one) => sum + one, 0) / size);
  const rolled = rollEnemies(seed, { levels, level: average, danger }, { mix, theme });
  const custom = Boolean(asked);
  const about = custom && !theme ? themeOf(asked, rolled.theme) : rolled.theme;
  const groups = custom ? asked.map(({ id, count }) => ({ ...creatures.get(id), count })) : rolled.groups;
  const made = mixFor(groups, size);
  const xp = totalXp(groups);
  const rating = rate(xp, levels, size);
  const leader = made === 'leader' && groups.reduce((a, b) => (totalXp([{ ...b, count: 1 }]) > totalXp([{ ...a, count: 1 }]) ? b : a));

  return {
    seed,
    title: title ?? titleFor(groups),
    party: { partySize: size, levels },
    danger: dangers.find(({ id }) => id === danger),
    mix: mixes.find(({ id }) => id === made),
    theme: { id: about.id, name: about.name, style: about.style },
    enemies: groups.map((group) => {
      const { id, name, description, count, cr, unique, statblock } = group;
      return { id, name, description, count, cr, leader: group === leader, unique, statblock };
    }),
    group: groupText(groups),
    custom,
    balance: { rating, xp, xpEach: Math.floor(xp / size), adjustments: adjustments(groups, levels, size) },
    risk: riskOf(groups, levels),
    notes: notesFor(groups, { levels, danger, theme, mix, custom, rating }),
    attribution: ATTRIBUTION,
  };
}
