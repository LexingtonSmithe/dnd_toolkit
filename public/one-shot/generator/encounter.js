import { byId, CR_XP, dangers, describe, factions, hazards, inPlace, levels, livesIn, rooms, settings, statblock, suits, threats } from './tables.js';
import { newSeed, pick, pickFit, pickGrouped, stream } from './random.js';
import { render } from './template.js';

/** XP budget for the whole party, only used to size the fight and never shown. "Deadly" is a house rule: 1.3 times the high budget. */
export function partyBudget(level, partySize, danger) {
  const { xp } = levels[level];
  return Math.round((danger === 'deadly' ? xp.high * 1.3 : xp[danger]) * partySize);
}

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

// Things a villain gives orders to, rather than is.
const BEASTS = /beast|dragon|monstrosity|elemental|construct|plant|ooze|aberration/;
const toMember = (entry) => {
  const block = statblock(entry.block ?? entry.name);
  return { ...entry, block, cr: block.cr, beast: entry.beast ?? BEASTS.test(block.type) };
};

/** Whether an enemy could hold a conversation, or a grudge. */
export const talks = ({ beast, block, statblock: shown }) => !beast && (block ?? shown).scores[3] >= 5;
/** Whether a group has anybody who can talk at this level. Without one, it is treated as mindless. */
export const hasTalkers = (faction, level) => !faction.mindless && faction.members.some((m) => m.tier <= Number(level) && talks(toMember(m)));
const DEEP_WATER = ['swamp', 'sewers'];

// With `talker`, whoever leads them has to be able to talk.
function buildGroups({ members, budget, partySize, role, next, talker }) {
  const leads = (m) => !talker || !members.some(talks) || talks(m);
  const cost = (m) => CR_XP[m.cr];
  const sorted = [...members].sort((a, b) => cost(b) - cost(a));
  const leaderCap = budget * (role === 'climax' ? 0.75 : 0.5);
  const affordable = sorted.filter((m) => cost(m) <= budget);
  const leaders = affordable.filter(leads);
  if (!leaders.length) {
    const weakest = sorted.filter(leads).at(-1);
    return { groups: [{ member: weakest, count: 1, leader: true }], spent: cost(weakest) };
  }
  const leader = leaders.find((m) => cost(m) <= leaderCap) ?? leaders.at(-1);
  const counts = new Map([[leader, 1]]);
  let spent = cost(leader);
  let slots = partySize * 2 - 1;
  while (slots > 0) {
    const fits = affordable.filter((m) => {
      const room = m.unique ? (counts.has(m) ? 0 : 1) : slots;
      return room > 0 && cost(m) <= budget - spent && cost(m) <= cost(leader);
    });
    if (!fits.length) break;
    // Prefer minions that make real use of the remaining budget, so high-level fights are not padded with chaff.
    const useful = (m) => Math.min(slots, m.unique ? 1 : Infinity, Math.floor((budget - spent) / cost(m)));
    const best = Math.max(...fits.map((m) => useful(m) * cost(m)));
    const good = fits.filter((m) => useful(m) * cost(m) >= best * 0.6);
    const minion = good[Math.floor(next() * good.length)];
    const count = useful(minion);
    counts.set(minion, (counts.get(minion) ?? 0) + count);
    spent += count * cost(minion);
    slots -= count;
  }
  return { groups: [...counts].map(([member, count]) => ({ member, count, leader: member === leader })), spent };
}

const SAME = /(folk|Drow|Merrow|Sahuagin|Spawn|Oni|Erinyes|Triceratops)$/;
const ODD = { 'Animated Armor': 'Suits of Animated Armor', Efreeti: 'Efreet', 'Violet Fungus': 'Violet Fungi', 'Knife in the Dark': 'Knives in the Dark' };
export function plural(name) {
  if (ODD[name]) return ODD[name];
  const [, first, rest = ''] = name.match(/^(.*?)( of .*)?$/);
  if (SAME.test(first)) return name;
  if (/olf$/.test(first)) return `${first.slice(0, -1)}ves${rest}`;
  if (/[^aeiou]y$/.test(first)) return `${first.slice(0, -1)}ies${rest}`;
  return `${first}${/(s|x|ch|sh)$/.test(first) ? 'es' : 's'}${rest}`;
}

/** How many of each there are, such as "2 Imps and 6 Lemures". */
function groupText(groups) {
  const each = groups.map(({ member, count }) => (member.unique ? member.name : `${count} ${count === 1 ? member.name : plural(member.name)}`));
  return [each.slice(0, -1).join(', '), each.at(-1)].filter(Boolean).join(' and ');
}

/** The same as it would be said out loud, such as "an imp and 6 lemures". */
export function spokenGroup(enemies) {
  const each = enemies.map(({ name, count, unique }) => {
    if (unique) return name;
    if (count > 1) return `${count} ${plural(name).toLowerCase()}`;
    return name === 'Animated Armor' ? 'a suit of animated armor' : `${/^(?!uni)[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`;
  });
  return [each.slice(0, -1).join(', '), each.at(-1)].filter(Boolean).join(' and ').replaceAll('armor', 'armour');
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
  const budget = Math.floor(partyBudget(level, partySize, fightDanger) * lever.enemyShare);
  const members = faction.members.filter((m) => m.tier <= Number(level) && (!m.swims || DEEP_WATER.includes(settingId))).map(toMember);
  const { groups, spent } = buildGroups({ members, budget, partySize, role, next: stream(seed, `encounter:${role}:${turn}`), talker: params.talker });

  const values = {
    dc: diff.dc, extraDamage: diff.extraDamage, factionLower: faction.name.toLowerCase(),
    goal: 'finish their plan', villain: 'the leader', ...params.values,
  };
  const tactics = (role === 'climax' ? rooms.climaxTactics : rooms.guardianTactics).filter((t) => !t.type || t.type === 'fight');
  const tactic = pick(seed, `tactic:${role}`, suits(tactics, { ...faction, mindless: !groups.some(({ member }) => talks(member)) || faction.mindless }, undefined, settingId), turn);
  const notes = [];
  if (spent > budget) notes.push('Tough fight: even one of these is a lot for this party. Halve its hit points.');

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
    enemies: groups.map(({ member, count, leader }) => ({
      name: member.name, description: describe(member.name), count, unique: Boolean(member.unique), cr: member.cr,
      beast: member.beast, leader, statblock: member.block,
    })),
    tactic: { id: tactic.id, name: tactic.name, text: render(inPlace(tactic, byId(settings, settingId), role === 'climax' ? 4 : 1).text, values) },
    hazard: hazard && { id: hazard.id, name: hazard.name, category: hazard.category, effect: hazardText(hazard, diff) },
    specialRule: role === 'climax' ? render(lever.climaxRule, values) : null,
    notes,
  };
}
