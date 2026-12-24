// Makes one fight that is as hard as it says it is. The same seed and options always give the same one.
import factionList from './library/factions.js';
import places from './library/places.js';
import hazards from './library/hazards.js';
import statblocks from './library/statblocks.js';
import descriptions from './library/descriptions.js';
import { aims, starts, twists } from './library/moments.js';
import { CHECKS } from './library/levels.js';
import { adjustments, dangers, groupsWithin, isTooStrong, limits, mixes, mixFor, nearest, rate, totalXp } from './balance.js';
import { newSeed, pick, pickFit } from './random.js';
import { render } from './template.js';

export const factions = factionList;
export { aims, dangers, hazards, mixes, places, starts, twists };

export const ATTRIBUTION = 'This work includes material from the System Reference Document 5.1 and the System Reference Document 5.2.1 by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. Both are licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Some stat blocks have been renamed.';

/** The parts that can be rolled again by themselves. */
export const REROLLABLE = ['faction', 'place', 'mix', 'enemies', 'start', 'aim', 'twist', 'hazard'];

const slug = (name) => name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-');
const byId = (list, id) => list.find((entry) => entry.id === id);
const blocks = new Map(statblocks.map((block) => [block.name, block]));

// Things that can't hold a conversation, whatever they are led by.
const BEASTS = /beast|dragon|monstrosity|elemental|construct|plant|ooze|aberration/;
/** Everything there is to fight, by id. The same creature can be in more than one group. */
export const creatures = new Map();
for (const { members } of factions) {
  for (const { name, block: blockName = name, beast, swims, unique } of members) {
    const block = blocks.get(blockName);
    const talks = !(beast ?? BEASTS.test(block.type)) && block.scores[3] >= 5;
    creatures.set(slug(name), { id: slug(name), name, cr: block.cr, talks, swims: Boolean(swims), unique: Boolean(unique), description: descriptions[name], statblock: block });
  }
}
export const membersOf = (faction) => faction.members.map(({ name }) => creatures.get(slug(name)));

// ---------- Saying how many there are ----------

const SAME = /(folk|Drow|Merrow|Sahuagin|Spawn|Oni|Erinyes|Triceratops|Undead)$/;
const ODD = { 'Animated Armor': 'Suits of Animated Armour', Efreeti: 'Efreet', 'Violet Fungus': 'Violet Fungi', 'Knife in the Dark': 'Knives in the Dark' };
export function plural(name) {
  if (ODD[name]) return ODD[name];
  const [, first, rest = ''] = name.match(/^(.*?)( of .*)?$/);
  if (SAME.test(first)) return name;
  if (/olf$/.test(first)) return `${first.slice(0, -1)}ves${rest}`;
  if (/[^aeiou]y$/.test(first)) return `${first.slice(0, -1)}ies${rest}`;
  return `${first}${/(s|x|ch|sh)$/.test(first) ? 'es' : 's'}${rest}`;
}
const together = (list) => [list.slice(0, -1).join(', '), list.at(-1)].filter(Boolean).join(' and ');
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** As a list, such as "Bugbear and 4 Goblins". */
export const groupText = (enemies) => together(enemies.map(({ name, count }) => (count === 1 ? name : `${count} ${plural(name)}`)));

/** As it would be said out loud, such as "a bugbear and four goblins". */
export function spokenGroup(enemies) {
  return together(enemies.map(({ name, count, unique }) => {
    if (unique) return name;
    if (count > 1) return `${NUMBERS[count] ?? count} ${plural(name).toLowerCase()}`;
    return name === 'Animated Armor' ? 'a suit of animated armour' : `${/^(?!uni)[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`;
  }));
}

/** Who most of them are, for the title. */
function mainly(enemies) {
  const { name, count } = enemies.reduce((most, e) => (e.count > most.count ? e : most));
  return count === 1 ? name.replace('Armor', 'Armour') : plural(name);
}

// ---------- Choosing enemies ----------

const livesIn = (faction, place) => !faction.only || faction.only.includes(place.id);
// Mostly what makes for a good fight, so a leader comes up more often than one big enemy.
const MIX_DECK = ['leader', 'leader', 'horde', 'few', 'leader', 'few', 'solo'];

/** The members of a faction that could be in this fight, and every group of them that is as hard as was asked for. */
function choicesFor(faction, { place, level, partySize, danger }) {
  const members = membersOf(faction).filter((m) => (!m.swims || place.deep) && !isTooStrong(m.cr, level));
  const limit = limits(level, partySize);
  const upTo = limit[danger];
  const below = { low: limit.low / 2, moderate: limit.low, high: limit.moderate, deadly: limit.high }[danger];
  return { members, upTo, groups: groupsWithin(members, { partySize, over: below, upTo }) };
}

// One group with this mix. Which leads comes first, so that rare combinations aren't drowned out by common ones.
function chooseGroup(seed, groups, turn) {
  const leads = [...new Set(groups.map(([first]) => first.id))];
  const lead = pick(seed, 'enemies:lead', leads, turn);
  return pick(seed, `enemies:${lead}`, groups.filter(([first]) => first.id === lead), Math.floor(turn / leads.length) + turn);
}

function rollEnemies(seed, params, turns) {
  const { partySize } = params;
  const settle = (place, faction) => {
    const { members, upTo, groups } = choicesFor(faction, { ...params, place });
    const byMix = Object.groupBy(groups, (group) => mixFor(group, partySize));
    return { place, faction, members, upTo, byMix };
  };
  const works = ({ byMix }) => (params.mix ? byMix[params.mix] : Object.keys(byMix).length > 1);

  // Whichever of the two was asked for limits the other. Then the first group of enemies that can make this fight.
  const wanted = params.faction && byId(factions, params.faction);
  const place = params.place ? byId(places, params.place) : pickFit(seed, 'place', places, (p) => !wanted || livesIn(wanted, p), turns.place);
  let choice;
  if (wanted) choice = settle(place, wanted);
  else {
    const here = factions.filter((f) => livesIn(f, place));
    const settled = new Map();
    const at = (f) => settled.get(f) ?? settled.set(f, settle(place, f)).get(f);
    const deck = here.map((_, i) => pick(seed, 'faction', here, i));
    let left = (turns.faction ?? 0) % deck.length;
    choice = at(deck.find((f) => works(at(f)) && left-- === 0) ?? deck.find((f) => works(at(f))) ?? deck.find((f) => Object.keys(at(f).byMix).length) ?? deck[0]);
  }

  const { members, upTo, byMix } = choice;
  if (!Object.keys(byMix).length) {
    // Not even one of them is weak enough, so it has to be from everybody in the faction.
    return { ...choice, groups: nearest(members.length ? members : membersOf(choice.faction).filter((m) => !m.swims || place.deep), { partySize, upTo }) };
  }
  const mix = params.mix && byMix[params.mix] ? params.mix : pickFit(seed, 'mix', MIX_DECK, (m) => byMix[m], turns.mix);
  // Closer to the top of what was asked for, where there is a choice, so that it isn't only just that hard.
  const full = byMix[mix].filter((group) => totalXp(group) >= upTo * 0.85);
  return { ...choice, groups: chooseGroup(seed, full.length ? full : byMix[mix], turns.enemies ?? 0) };
}

/** The group that most of these belong to, so that they fight like themselves. `usual` wins a draw. */
function factionOf(enemies, usual) {
  const score = (f) => enemies.reduce((sum, { id, count }) => sum + (membersOf(f).some((m) => m.id === id) ? count : 0), 0);
  return factions.reduce((best, f) => (score(f) > score(best) ? f : best), usual);
}

// ---------- The fight ----------

function notesFor(enemies, { level, partySize, danger, mix, faction, custom, rating }) {
  const notes = [];
  if (!custom && rating.id !== danger) notes.push(`${faction.name} can’t make a fight of exactly this size, so this is the nearest there is. Another group of enemies would be a better match.`);
  else if (!custom && mix && mixFor(enemies, partySize) !== mix) notes.push(`${faction.name} can’t make ${byId(mixes, mix).name.toLowerCase()} for this party, so this is another mix of the same size.`);
  const strong = enemies.find((e) => isTooStrong(e.cr, level));
  if (strong) notes.push(`${strong.name} hits very hard for level ${level}, and could drop somebody in one turn.`);
  const count = enemies.reduce((sum, e) => sum + e.count, 0);
  if (count > Math.max(3, partySize * 2)) notes.push('With more than two enemies for each player, turns take longer and this is harder than it looks.');
  if (count === 1 && partySize > 2 && !enemies[0].statblock.legendary) notes.push('One enemy only gets one turn a round. If the party can stun it or hold it, this will be over quickly.');
  return notes;
}

/** Splits text into [{ text, fact }], where `fact` is what was in [[double brackets]] or is the enemies. */
const partsOf = (text) => text.split(/(\[\[.*?\]\])/).filter(Boolean)
  .map((piece) => (piece.startsWith('[[') ? { text: piece.slice(2, -2), fact: true } : { text: piece, fact: false }));

export function generateEncounter(params) {
  const seed = params.seed ?? newSeed();
  const turns = params.rerolls ?? {};
  const { level, partySize, danger } = params;
  const rolled = rollEnemies(seed, params, turns);
  const { place } = rolled;
  const custom = Boolean(params.enemies);
  const faction = custom && !params.faction ? factionOf(params.enemies, rolled.faction) : rolled.faction;
  const groups = (custom ? params.enemies.map(({ id, count }) => ({ ...creatures.get(id), count })) : rolled.groups);
  const mix = mixFor(groups, partySize);
  const xp = totalXp(groups);
  const rating = rate(xp, level, partySize);
  const enemies = groups.map((group) => ({ ...group, leader: mix === 'leader' && group === groups.reduce((a, b) => (totalXp([{ ...b, count: 1 }]) > totalXp([{ ...a, count: 1 }]) ? b : a)) }));
  const count = enemies.reduce((sum, e) => sum + e.count, 0);

  // Only what makes sense with who is there and where, unless it was asked for.
  const talks = !faction.mindless && enemies.some((e) => e.talks);
  const suits = (e) => !((e.wits && !talks) || (e.group && count < 3) || (e.drop && !place.drop) || (e.indoors && place.outdoors) || e.notFor?.includes(faction.id));
  const choose = (key, list) => (params[key] ? byId(list, params[key]) : pickFit(seed, key, list, suits, turns[key]));
  // Half of the time there is nothing in the way of the fight itself.
  const chooseExtra = (key, list) => {
    if (params[key]) return byId(list, params[key]);
    const turn = turns[key] ?? 0;
    const real = list.filter((e) => e.id !== 'none');
    const none = byId(list, 'none');
    // The first one may be none. Rolling again always gives something.
    if (turn === 0 && pick(seed, `${key}:any`, [true, false])) return none;
    return pickFit(seed, key, real, key === 'hazard' ? (h) => place.hazards.includes(h.id) && (!h.outdoors || place.outdoors) : suits, turn);
  };

  const step = { low: 0, moderate: 1, high: 2, deadly: 2 }[danger];
  const checks = CHECKS.find(({ from }) => level >= from);
  const values = {
    dc: checks.dc[step], dcHard: checks.dc[Math.min(2, step + 1)], damage: checks.damage[step],
    enemies: `[[${spokenGroup(enemies)}]]`, are: count === 1 ? 'is' : 'are',
    leader: mix === 'leader' ? 'the leader' : count === 1 ? 'the enemy' : 'the strongest of them',
  };
  const text = ({ id, name, text: words }) => ({ id, name, text: words ? render(words, values) : null });

  const start = choose('start', starts);
  const aim = choose('aim', aims);
  const twist = chooseExtra('twist', twists);
  const hazard = chooseExtra('hazard', hazards);
  const readAloudParts = [[place.scene, hazard.sign].filter(Boolean).join(' '), render(start.say, values)].map(partsOf);

  return {
    seed,
    title: params.title ?? `${mainly(enemies)} ${place.at}`,
    party: { level, partySize },
    danger: byId(dangers, danger),
    dc: values.dc,
    faction: { id: faction.id, name: faction.name, style: faction.style },
    place: { id: place.id, name: place.name, features: place.features.map((f) => ({ name: f.name, text: render(f.text, values) })) },
    mix: byId(mixes, mix),
    enemies: enemies.map(({ id, name, description, count: howMany, cr, leader, unique, statblock }) => ({ id, name, description, count: howMany, cr, leader, unique, statblock })),
    group: groupText(enemies),
    custom,
    balance: { rating, xp, xpEach: Math.floor(xp / partySize), adjustments: adjustments(groups, level, partySize) },
    readAloud: readAloudParts.map((parts) => parts.map((part) => part.text).join('')).join('\n\n'),
    readAloudParts,
    start: text(start),
    aim: text(aim),
    twist: text(twist),
    hazard: text(hazard),
    notes: notesFor(enemies, { level, partySize, danger, mix: params.mix, faction, custom, rating }),
    attribution: ATTRIBUTION,
  };
}
