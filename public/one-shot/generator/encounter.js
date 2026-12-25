// The fights in a one-shot. How hard they are, and who is in them, comes from the encounter maker, in public/encounter/.
import { byId, dangers, factions, groupBy, hazards, inPlace, levels, livesIn, rooms, settings, suits, threats } from './tables.js';
import { chooseGroup, creatures, generateEncounter as makeEncounter, groupText, membersOf as everybodyIn } from '../../encounter/encounters/encounter.js';
import { groupsWithin, isTooStrong, mixFor, nearest, rangeFor, rate, totalXp } from '../../encounter/encounters/balance.js';
import { newSeed, pick, pickFit } from '../../kit/random.js';
import { pickGrouped } from './groups.js';
import { render } from './template.js';

// The least surprising of each kind, for when somebody asks for a kind that nothing on a setting's own list belongs to.
const ANYWHERE = ['collapsing-floor', 'hail', 'lightning', 'smoke', 'rubble', 'dead-magic'];

export function chooseHazard({ seed, setting, hazard, turn = 0 }) {
  if (hazard === 'none') return null;
  const place = byId(settings, setting);
  // Only what suits the place, unless a hazard that doesn't suit it was asked for.
  const groups = Object.fromEntries(hazards
    .map((h) => [h.id, h.id === 'traps' ? h.variants : h.variants.filter((v) => place.hazards.includes(v.id))])
    .filter(([, variants]) => variants.length));
  if (hazard && !groups[hazard]) groups[hazard] = byId(hazards, hazard).variants.filter((v) => ANYWHERE.includes(v.id));
  const { group, entry } = pickGrouped(seed, 'hazard', groups, { pinned: hazard, turn });
  return { ...entry, category: group };
}

export function difficulty(level, danger, threat) {
  const step = { low: 0, moderate: 1, high: 2, deadly: 2 }[danger];
  const { dc, damage, extraDamage } = levels[level];
  const hazardStep = Math.min(2, step + byId(threats, threat).hazardStep);
  return { dc: dc[step], dcHard: dc[Math.min(2, step + 1)], hazardDc: dc[hazardStep], damage: damage[hazardStep], extraDamage };
}

export const hazardText = (hazard, diff) => render(hazard.effect, { dc: diff.hazardDc, damage: diff.damage });

// These joined their groups later. Rolling them here would change the one-shots that older links make, so they only come from a saved fight.
const SAVED_ONLY = ['dragon-turtle'];
const membersOf = (faction) => everybodyIn(faction).filter(({ id }) => !SAVED_ONLY.includes(id));

/** Whether an enemy could hold a conversation, or a grudge. */
export const talks = ({ beast, statblock }) => !beast && statblock.scores[3] >= 5;
/** Everybody in a group who isn't too much for a party of this level. */
const membersAt = (faction, level) => membersOf(faction).filter((m) => !isTooStrong(m.cr, Number(level)));
/** Whether a group has anybody who can talk at this level. Without one, it is treated as mindless. */
export const hasTalkers = (faction, level) => !faction.mindless && membersAt(faction, level).some(talks);
const DEEP_WATER = ['swamp', 'sewers'];

// The villain needs somebody to lead, so the last fight has followers wherever it can. The others can be any mix but one enemy by itself.
const MIXES = { climax: [['leader'], ['few', 'horde'], ['solo']], other: [['leader', 'few', 'horde'], ['solo']] };

/** Enemies for one room, strongest first. With `talker`, whoever leads them has to be able to talk. */
function chooseEnemies({ seed, faction, setting, level, partySize, danger, share, role, turn, talker }) {
  const range = rangeFor(level, partySize, danger);
  const over = range.over * share;
  const upTo = range.upTo * share;
  const swimming = (m) => !m.swims || DEEP_WATER.includes(setting);
  const nearby = membersAt(faction, level).filter(swimming);
  const members = nearby.length ? nearby : membersOf(faction).filter(swimming);
  const leads = (m) => !talker || !members.some(talks) || talks(m);
  const groups = groupsWithin(members, { partySize, over, upTo }).filter(([first]) => leads(first));
  if (!groups.length) return { groups: nearest(members.filter(leads), { partySize, upTo }), upTo };
  const byMix = groupBy(groups, (group) => mixFor(group, partySize));
  const allowed = (MIXES[role] ?? MIXES.other).map((mixes) => mixes.filter((mix) => byMix[mix])).find((mixes) => mixes.length);
  const mix = pick(seed, `mix:${role}`, allowed, turn);
  return { groups: chooseGroup(seed, byMix[mix], { upTo, turn, key: `encounter:${role}` }), upTo };
}

/**
 * The enemies in a fight from Rapid Encounter Maker, strongest first. The room decides everything else about it.
 * They count as the group that most of them belong to. Some are only in themes, so without a group of their own they join `usual`.
 */
export function savedFight(params, usual) {
  const { group: title, enemies } = makeEncounter(params);
  const strength = (e) => totalXp([{ ...e, count: 1 }]);
  const groups = enemies.map(({ id, count }) => ({ ...creatures.get(id), count })).sort((a, b) => strength(b) - strength(a));
  const belong = (f) => groups.reduce((sum, { id, count }) => sum + (everybodyIn(f).some((m) => m.id === id) ? count : 0), 0);
  const most = Math.max(...factions.map(belong));
  const group = most ? pickFit(params.seed, 'faction', factions, (f) => belong(f) === most) : usual;
  return { title, groups, faction: { ...group, mindless: Boolean(group.mindless) || !groups.some(talks) } };
}

export function generateEncounter(params) {
  const seed = params.seed ?? newSeed();
  const { level, partySize, danger, threat, role = 'climax', turn = 0 } = params;
  const settingId = params.setting ?? pick(seed, 'setting', settings).id;
  const faction = byId(factions, params.faction ?? pickFit(seed, 'faction', factions, (f) => livesIn(f, settingId)).id);
  const lever = byId(threats, threat);
  const hazard = params.hazardVariant !== undefined ? params.hazardVariant : chooseHazard({ seed, setting: settingId, hazard: params.hazard });
  const diff = difficulty(level, danger, threat);

  // Fights before the climax are a warm-up, so they are one danger step below the one-shot itself.
  const order = dangers.map((d) => d.id);
  const fightDanger = role !== 'climax' ? order[Math.max(0, order.indexOf(danger) - 1)] : danger;
  const { saved } = params;
  // Whoever leads them has to be able to talk, if there is something to say.
  const inOrder = (groups) => (params.talker ? [...groups.filter(talks), ...groups.filter((e) => !talks(e))] : groups);
  const { groups, upTo } = saved ? { groups: inOrder(saved.groups), upTo: Infinity } : chooseEnemies({
    seed, faction, setting: settingId, level, partySize, danger: fightDanger, share: lever.enemyShare, role, turn, talker: params.talker,
  });

  const values = {
    dc: diff.dc, extraDamage: diff.extraDamage, factionLower: faction.name.toLowerCase(),
    goal: 'finish their plan', villain: 'the leader', ...params.values,
  };
  const tactics = (role === 'climax' ? rooms.climaxTactics : rooms.guardianTactics).filter((t) => !t.type || t.type === 'fight');
  const tactic = pick(seed, `tactic:${role}`, suits(tactics, { ...faction, mindless: !groups.some(talks) || faction.mindless }, undefined, settingId), turn);
  const notes = [];
  if (totalXp(groups) > upTo) notes.push('Tough fight: even one of these is a lot for this party. Halve its hit points.');
  if (saved) notes.push(`From your encounter, ${saved.title}. For this party it’s ${rate(totalXp(groups), Number(level), partySize).name.toLowerCase()}.`);

  return {
    seed,
    role,
    level: Number(level),
    partySize,
    danger: fightDanger,
    threat: { id: lever.id, name: lever.name, summary: lever.summary },
    setting: { id: settingId, name: byId(settings, settingId).name, arena: byId(settings, settingId).arena },
    faction: { id: faction.id, name: faction.name, style: faction.style },
    group: groupText(groups),
    enemies: groups.map(({ name, description, count, unique, cr, beast, statblock }, i) => ({
      name, description, count, unique, cr, beast, leader: i === 0, statblock,
    })),
    tactic: { id: tactic.id, name: tactic.name, text: render(inPlace(tactic, byId(settings, settingId), role === 'climax' ? 4 : 1).text, values) },
    hazard: hazard && { id: hazard.id, name: hazard.name, category: hazard.category, effect: hazardText(hazard, diff) },
    specialRule: role === 'climax' ? render(lever.climaxRule, values) : null,
    notes,
  };
}
