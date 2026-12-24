// The fights in a one-shot. How hard they are, and who is in them, comes from Rapid Encounter Maker.
import { byId, dangers, factions, groupBy, hazards, inPlace, levels, livesIn, rooms, settings, suits, threats } from './tables.js';
import { chooseGroup, creatures, generateEncounter as makeEncounter, groupText, membersOf } from '../encounters/encounter.js';
import { groupsWithin, isTooStrong, mixFor, nearest, rangeFor, rate, totalXp } from '../encounters/balance.js';
import { newSeed, pick, pickFit, pickGrouped } from './random.js';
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

/** A fight from Rapid Encounter Maker, for this party. The enemies stay as they were, and the numbers in its aim and twist are for this level. */
export function savedFight(params, { level, partySize }) {
  const { title, enemies, faction, place, start, aim, twist, hazard } = makeEncounter(params);
  const same = makeEncounter({
    ...params, level: Number(level), partySize, enemies, faction: faction.id, place: place.id, start: start.id, aim: aim.id, twist: twist.id, hazard: hazard.id,
  });
  const strength = (e) => totalXp([{ ...e, count: 1 }]);
  const groups = enemies.map(({ id, count }) => ({ ...creatures.get(id), count })).sort((a, b) => strength(b) - strength(a));
  const group = byId(factions, faction.id);
  return {
    title, groups, faction: { ...group, mindless: Boolean(group.mindless) || !groups.some(talks) },
    aim: { name: 'What they want', text: same.aim.text }, twist: twist.id === 'none' ? null : { name: twist.name, text: same.twist.text },
  };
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
    // The villain decides what the last fight is about.
    ...(saved && { extras: [role !== 'climax' && saved.aim, saved.twist].filter(Boolean) }),
  };
}
