import { environments, maxRooms, origins, REACH } from './map.js';
import { EDITS } from './map-edit.js';
import { challenges, dangers, factions, goals, hazards, levels, npcs, rooms, settings, threats, times } from './tables.js';

const choice = (label, entries, fallback) => ({
  type: 'choice', label, fallback,
  options: entries.map((e) => (typeof e === 'string' ? { id: e.toLowerCase(), name: e } : { id: e.id, name: e.name })),
});

export const REROLLABLE = ['title', 'setting', 'faction', 'goal', 'time', 'hazard', 'patron', 'villain', 'person', 'guardian', 'challenge', 'setback', 'climax', 'reward'];

const level = choice('Party level', Object.keys(levels).map((l) => ({ id: l, name: `Level ${l}` })), '3');
const partySize = { type: 'integer', label: 'Players', min: 1, max: 8, fallback: 4 };
const danger = choice('Danger', dangers, 'moderate');
const threat = choice('Threat comes from', threats, 'balanced');
const setting = choice('Setting', settings);
const faction = choice('Enemies', factions);
const seed = { type: 'text', label: 'Seed', max: 40, pattern: /^[\w-]+$/ };
const hazard = choice('Hazard', hazards);

export const SCHEMAS = {
  oneshots: {
    level, partySize, danger, threat, setting, faction,
    goal: choice('Their goal', goals),
    time: choice('Time of day', times),
    hazard,
    challenge: choice('Room 2', [{ id: 'puzzle', name: 'Puzzle' }, { id: 'roleplay', name: 'Roleplay' }]),
    reward: choice('Room 5', [{ id: 'treasure', name: 'Reward' }, { id: 'revelation', name: 'Revelation' }, { id: 'twist', name: 'Plot twist' }]),
    // Swap in one particular entry for a room, instead of the one that was rolled.
    guardianPick: choice('Room 1 guards', rooms.guardianTactics),
    challengePick: choice('Room 2 challenge', challenges),
    setbackPick: choice('Room 3 setback', rooms.setbacks),
    climaxPick: choice('Room 4 tactics', rooms.climaxTactics),
    rewardPick: choice('Room 5 ending', rooms.rewards),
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
  npcs: {
    role: choice('Role', npcs.roles),
    ancestry: choice('Ancestry', npcs.ancestries),
    setting,
    mood: choice('Mood', npcs.moods),
    level, faction, seed,
  },
  maps: {
    width: { type: 'integer', label: 'Width (squares)', min: 10, max: 60, fallback: 30 },
    height: { type: 'integer', label: 'Height (squares)', min: 10, max: 60, fallback: 20 },
    environment: choice('Indoors or outdoors', environments),
    origin: choice('Natural or construct', origins),
    rooms: { type: 'integer', label: 'Rooms', min: 1, max: 20, fallback: 5 },
    hatching: { type: 'number', label: 'Hatching distance', min: 0, max: REACH.most, fallback: REACH.hatching },
    shadow: { type: 'number', label: 'Shadow distance', min: 0, max: REACH.most, fallback: REACH.shadow },
    seed,
    edits: { type: 'text', label: 'Changes made by hand', max: 6000, pattern: EDITS, hint: 'Steps such as m4.5.w.-3, l4.5.n, s4.5, n4.5.7.8, t4.5.6.5.e, g4.5.6.5.e or c4.5, joined with underscores.' },
  },
};

export class ParamError extends Error {
  constructor(fields) {
    super('Some options are not valid.');
    this.fields = fields;
  }
}

function parseRerolls(raw) {
  const result = {};
  for (const part of raw.split(',')) {
    const match = /^([a-z]+):(\d{1,3})$/.exec(part);
    if (!match || !REROLLABLE.includes(match[1])) return null;
    result[match[1]] = Number(match[2]);
  }
  return result;
}

/** Validates input. Blank or "random" means the generator picks. */
export function parse(kind, input) {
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
    } else if (rule.type === 'number') {
      const n = Number(value);
      if (n >= rule.min && n <= rule.max) out[key] = Math.round(n * 100) / 100;
      else fields[key] = `Must be a number from ${rule.min} to ${rule.max}.`;
    } else if (rule.type === 'rerolls') {
      const parsed = parseRerolls(value);
      if (parsed) out[key] = parsed;
      else fields[key] = `Use section:count pairs, e.g. guardian:1,reward:2. Sections: ${REROLLABLE.join(', ')}.`;
    } else if (value.length > rule.max || (rule.pattern && !rule.pattern.test(value))) {
      fields[key] = rule.hint ?? (rule.pattern ? `Up to ${rule.max} letters, numbers, dashes or underscores.` : `Up to ${rule.max} characters.`);
    } else {
      out[key] = value;
    }
  }
  for (const [type, pick, list] of [['challenge', 'challengePick', challenges], ['reward', 'rewardPick', rooms.rewards]]) {
    const entry = list.find((e) => e.id === out[pick]);
    if (entry && out[type] && entry.type !== out[type]) fields[pick] = `Not a ${out[type]}. Leave ${type} out, or pick one that matches.`;
  }
  if (kind === 'maps' && !fields.width && !fields.height && !fields.rooms) {
    const most = maxRooms(out.width, out.height);
    // The usual number shrinks to fit a small map. A number that was asked for doesn't, without saying so.
    if (out.rooms > most && [undefined, null, '', 'random'].includes(input.rooms)) out.rooms = most;
    else if (out.rooms > most) fields.rooms = `A ${out.width} by ${out.height} map has space for ${most} at most.`;
  }
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}

export function describeOptions() {
  return Object.fromEntries(Object.entries(SCHEMAS).map(([kind, schema]) => [kind,
    Object.fromEntries(Object.entries(schema).map(([key, { pattern, fallback, hint, ...rule }]) => [key, { ...rule, default: fallback ?? null }]))]));
}
