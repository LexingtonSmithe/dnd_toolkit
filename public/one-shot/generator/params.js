import { challenges, dangers, entrances, factions, goals, hazards, hooks, levels, rooms, settings, threats, times, villains } from './tables.js';
import { parseNpc } from '../../npc/npcs/params.js';
import { parseEncounter } from '../../encounter/encounters/params.js';
import { describeMap, MAP_SCHEMA, ParamError, parseMap } from '../../map/maps/params.js';

const choice = (label, entries, fallback) => ({
  type: 'choice', label, fallback,
  options: entries.map((e) => (typeof e === 'string' ? { id: e.toLowerCase(), name: e } : { id: e.id, name: e.name })),
});

export const REROLLABLE = ['title', 'setting', 'faction', 'goal', 'hook', 'time', 'hazard', 'patron', 'villain', 'person', 'guardian', 'challenge', 'setback', 'climax', 'reward', 'treasure'];

const level = choice('Party level', Object.keys(levels).map((l) => ({ id: l, name: `Level ${l}` })), '3');
const partySize = { type: 'integer', label: 'Players', min: 1, max: 8, fallback: 4 };
const danger = choice('Danger', dangers, 'moderate');
const threat = choice('Threat comes from', threats, 'balanced');
const setting = choice('Setting', settings);
const faction = choice('Enemies', factions);
const seed = { type: 'text', label: 'Seed', max: 40, pattern: /^[\w-]+$/ };
const hazard = choice('Hazard', hazards);
// Something made in another tool, as the end of its address there. It is made again from that, so a link works for anybody.
const LINKED = { npc: parseNpc, fight: parseEncounter };
const linked = (type, label) => ({ type, label, max: 8000, hint: `What comes after the ? in a link from Rapid ${type === 'npc' ? 'NPC' : 'Encounter'} Maker, such as seed=abc123.` });

export const SCHEMAS = {
  oneshots: {
    level, partySize, danger, threat, setting, faction,
    goal: choice('Quest', goals),
    villain: choice('Villain', villains.types),
    hook: choice('Hook', hooks),
    time: choice('Time of day', times),
    hazard,
    guardian: choice('Room 1', [{ id: 'fight', name: 'Fight' }, { id: 'roleplay', name: 'Social' }, { id: 'puzzle', name: 'Puzzle' }, { id: 'obstacle', name: 'Obstacle' }]),
    challenge: choice('Room 2', [{ id: 'obstacle', name: 'Obstacle' }, { id: 'roleplay', name: 'Social' }, { id: 'puzzle', name: 'Puzzle' }, { id: 'choice', name: 'Hard choice' }]),
    setback: choice('Room 3', [{ id: 'trap', name: 'Trap' }, { id: 'trick', name: 'Trick' }, { id: 'setback', name: 'Setback' }, { id: 'choice', name: 'Hard choice' }, { id: 'fight', name: 'Surprise fight' }]),
    climax: choice('Room 4', [{ id: 'fight', name: 'Fight' }, { id: 'race', name: 'Against the clock' }, { id: 'talk', name: 'Confrontation' }, { id: 'disaster', name: 'Disaster' }]),
    reward: choice('Room 5', [{ id: 'treasure', name: 'Reward' }, { id: 'revelation', name: 'Revelation' }, { id: 'twist', name: 'Plot twist' }]),
    // Swap in one particular entry for a room, instead of the one that was rolled.
    guardianPick: choice('Room 1 entrance', entrances),
    challengePick: choice('Room 2 challenge', challenges),
    setbackPick: choice('Room 3 setback', rooms.setbacks),
    climaxPick: choice('Room 4 climax', rooms.climaxTactics),
    rewardPick: choice('Room 5 ending', rooms.rewards),
    // People and fights made in the other tools.
    patronNpc: linked('npc', 'Quest giver'),
    villainNpc: linked('npc', 'Villain'),
    personNpc: linked('npc', 'Who they meet in room 2'),
    guardianFight: linked('fight', 'Room 1 enemies'),
    setbackFight: linked('fight', 'Room 3 enemies'),
    climaxFight: linked('fight', 'Room 4 enemies'),
    title: { type: 'text', label: 'Title', max: 64 },
    seed,
    rerolls: { type: 'rerolls', label: 'Rerolls' },
    introTemplate: { type: 'text', label: 'Intro script', max: 5000 },
    outroTemplate: { type: 'text', label: 'Outro script', max: 5000 },
  },
  encounters: {
    level, partySize, danger, threat, setting, faction, hazard,
    role: choice('Fight type', [{ id: 'guardian', name: 'Guardian' }, { id: 'climax', name: 'Climax' }], 'climax'),
    seed,
  },
  maps: MAP_SCHEMA,
};

export { ParamError };

function parseRerolls(raw) {
  const result = {};
  for (const part of raw.split(',')) {
    const match = /^([a-z]+):(\d{1,3})$/.exec(part);
    if (!match || !REROLLABLE.includes(match[1])) return null;
    result[match[1]] = Number(match[2]);
  }
  return result;
}

function parseLinked(type, value) {
  const query = Object.fromEntries(new URLSearchParams(value));
  if (!query.seed) return null; // it would be a different one every time
  try {
    return LINKED[type](query);
  } catch {
    return null;
  }
}

/** Validates input. Blank or "random" means the generator picks. */
export function parse(kind, input) {
  if (kind === 'maps') return parseMap(input);
  const schema = SCHEMAS[kind];
  const fields = {};
  const out = {};
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(schema, key)) fields[key] = 'Unknown option.';
  }
  for (const [key, rule] of Object.entries(schema)) {
    const raw = Object.hasOwn(input, key) ? input[key] : undefined;
    if (raw !== undefined && raw !== null && !['string', 'number'].includes(typeof raw)) {
      fields[key] = 'Must be text or a number.';
      continue;
    }
    const value = raw === undefined || raw === null ? '' : String(raw).trim();
    if (value === '' || (value === 'random' && rule.type !== 'text')) {
      out[key] = rule.type === 'rerolls' ? {} : rule.fallback;
    } else if (rule.type === 'choice') {
      if (rule.options.some((o) => o.id === value)) out[key] = value;
      else fields[key] = `Must be one of: ${rule.options.map((o) => o.id).join(', ')}.`;
    } else if (rule.type === 'integer') {
      const n = Number(value);
      if (Number.isInteger(n) && n >= rule.min && n <= rule.max) out[key] = n;
      else fields[key] = `Must be a whole number from ${rule.min} to ${rule.max}.`;
    } else if (rule.type === 'rerolls') {
      const parsed = parseRerolls(value);
      if (parsed) out[key] = parsed;
      else fields[key] = `Use section:count pairs, e.g. guardian:1,reward:2. Sections: ${REROLLABLE.join(', ')}.`;
    } else if (LINKED[rule.type]) {
      const parsed = value.length <= rule.max && parseLinked(rule.type, value);
      if (parsed) out[key] = parsed;
      else fields[key] = `Must be the end of a working link from Rapid ${rule.type === 'npc' ? 'NPC' : 'Encounter'} Maker, with a seed.`;
    } else if (value.length > rule.max || (rule.pattern && !rule.pattern.test(value))) {
      fields[key] = `Up to ${rule.max} ${rule.pattern ? 'letters, numbers, dashes or underscores' : 'characters'}.`;
    } else {
      out[key] = value;
    }
  }
  // Enemies need a fight, and somebody to meet needs a scene to be met in.
  for (const [given, room, kind] of [['guardianFight', 'guardian', 'fight'], ['setbackFight', 'setback', 'fight'], ['personNpc', 'challenge', 'roleplay']]) {
    if (!out[given]) continue;
    if (out[room] && out[room] !== kind) fields[given] = `Only works when ${room} is ${kind}, or left out.`;
    out[room] = kind;
  }
  const meeting = out.personNpc && challenges.find(({ id }) => id === out.challengePick);
  if (meeting && !meeting.person) fields.challengePick = 'Nobody is met there, so leave out personNpc or pick another.';
  for (const [type, pick, list] of [['guardian', 'guardianPick', entrances], ['challenge', 'challengePick', challenges], ['setback', 'setbackPick', rooms.setbacks], ['climax', 'climaxPick', rooms.climaxTactics], ['reward', 'rewardPick', rooms.rewards]]) {
    if (!Object.hasOwn(schema, pick)) continue;
    const entry = list.find((e) => e.id === out[pick]);
    if (entry && out[type] && entry.type !== out[type]) fields[pick] = `Not a ${out[type]}. Leave ${type} out, or pick one that matches.`;
  }
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}

export function describeOptions() {
  const { maps, ...schemas } = SCHEMAS;
  return {
    ...Object.fromEntries(Object.entries(schemas).map(([kind, schema]) => [kind,
      Object.fromEntries(Object.entries(schema).map(([key, { pattern, fallback, ...rule }]) => [key, { ...rule, default: fallback ?? null }]))])),
    maps: describeMap(),
  };
}
