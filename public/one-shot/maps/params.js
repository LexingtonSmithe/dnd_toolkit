// The choices a map is made from, and checks for them. They can come from a link, a form or the API.
import { environments, maxRooms, origins, REACH } from './map.js';
import { EDITS } from './map-edit.js';

export const MAP_SCHEMA = {
  width: { type: 'integer', label: 'Width (squares)', min: 10, max: 60, fallback: 30 },
  height: { type: 'integer', label: 'Height (squares)', min: 10, max: 60, fallback: 20 },
  environment: { type: 'choice', label: 'Indoors or outdoors', options: environments },
  origin: { type: 'choice', label: 'Natural or construct', options: origins },
  rooms: { type: 'integer', label: 'Rooms', min: 1, max: 20, fallback: 5 },
  hatching: { type: 'number', label: 'Hatching distance', min: 0, max: REACH.most, fallback: REACH.hatching },
  shadow: { type: 'number', label: 'Shadow distance', min: 0, max: REACH.most, fallback: REACH.shadow },
  seed: { type: 'text', label: 'Seed', max: 40, pattern: /^[\w-]+$/, hint: 'Up to 40 letters, numbers, dashes or underscores.' },
  edits: { type: 'text', label: 'Changes made by hand', max: 6000, pattern: EDITS, hint: 'Steps such as m4.5.w.-3, l4.5.n, s4.5, n4.5.7.8, t4.5.6.5.e, g4.5.6.5.e or c4.5, joined with underscores.' },
};

export class ParamError extends Error {
  constructor(fields) {
    super('Some options are not valid.');
    this.fields = fields;
  }
}

/** Reads one value that isn't blank, as { value } or { problem }. */
function read(rule, raw) {
  if (rule.type === 'choice') return rule.options.some((o) => o.id === raw) ? { value: raw } : { problem: `Must be one of: ${rule.options.map((o) => o.id).join(', ')}.` };
  if (rule.type === 'text') return raw.length <= rule.max && rule.pattern.test(raw) ? { value: raw } : { problem: rule.hint };
  const n = Number(raw);
  const whole = rule.type === 'integer';
  if (!(n >= rule.min && n <= rule.max) || (whole && !Number.isInteger(n))) return { problem: `Must be a ${whole ? 'whole ' : ''}number from ${rule.min} to ${rule.max}.` };
  return { value: whole ? n : Math.round(n * 100) / 100 };
}

/** Checks the choices for a map. Blank or "random" leaves it to the generator. Throws a ParamError that names what is wrong. */
export function parseMap(input) {
  const fields = {};
  const out = {};
  for (const key of Object.keys(input)) if (!Object.hasOwn(MAP_SCHEMA, key)) fields[key] = 'Unknown option.';
  for (const [key, rule] of Object.entries(MAP_SCHEMA)) {
    const raw = (Object.hasOwn(input, key) ? input[key] : null) ?? '';
    if (!['string', 'number'].includes(typeof raw)) {
      fields[key] = 'Must be text or a number.';
      continue;
    }
    const text = String(raw).trim();
    if (text === '' || (text === 'random' && rule.type !== 'text')) {
      out[key] = rule.fallback;
      continue;
    }
    const { value, problem } = read(rule, text);
    if (problem) fields[key] = problem;
    else out[key] = value;
  }
  if (!fields.width && !fields.height && !fields.rooms) {
    const most = maxRooms(out.width, out.height);
    // The usual number shrinks to fit a small map. A number that was asked for doesn't, without saying so.
    if (out.rooms > most && [undefined, null, '', 'random'].includes(input.rooms)) out.rooms = most;
    else if (out.rooms > most) fields.rooms = `A ${out.width} by ${out.height} map has space for ${most} at most.`;
  }
  if (Object.keys(fields).length) throw new ParamError(fields);
  return out;
}

/** Every option and its allowed values, for a form or the API. */
export const describeMap = () => Object.fromEntries(Object.entries(MAP_SCHEMA).map(([key, { pattern, fallback, hint, ...rule }]) => [key, { ...rule, default: fallback ?? null }]));
