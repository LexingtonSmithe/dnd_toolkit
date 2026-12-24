import { SCHEMA } from '../public/encounters/params.js';

const schemaFor = (rule) => {
  if (rule.type === 'choice') return { type: 'string', enum: rule.options.map((o) => o.id), ...(rule.fallback && { default: rule.fallback }) };
  if (rule.type === 'integer') return { type: 'integer', minimum: rule.min, maximum: rule.max, default: rule.fallback };
  if (rule.type === 'levels') return { type: 'string', example: '3,3,4,5' };
  if (rule.type === 'enemies') return { type: 'string', example: 'goblin:4,bugbear:1' };
  return { type: 'string', maxLength: rule.max, ...(rule.pattern && { pattern: rule.pattern.source }) };
};
const describe = (rule) => `${rule.label}. ${{
  choice: rule.fallback ? 'Has a default.' : 'Leave blank for random.', integer: 'Has a default.', text: 'Used as it is.',
  levels: 'For a party that isn’t all the same level. Used instead of level and partySize.',
  enemies: 'Exactly these, instead of any that are rolled. The danger is then worked out from them.',
}[rule.type]}`;
const responses = { 200: { description: 'One fight' }, 400: { description: 'Invalid options, listed per field' } };
const read = (summary) => ({ get: { summary, responses: { 200: { description: 'OK' } } } });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Encounter Maker API', version: '1.0.0', description: 'Balanced fights for fifth edition. The same seed and options always give the same fight.' },
  paths: {
    '/api/v1/encounters': {
      get: { summary: 'Generate a fight', responses, parameters: Object.entries(SCHEMA).map(([name, rule]) => ({ name, in: 'query', description: describe(rule), schema: schemaFor(rule) })) },
      post: { summary: 'Generate a fight', responses, requestBody: { content: { 'application/json': { schema: { type: 'object', additionalProperties: false, properties: Object.fromEntries(Object.entries(SCHEMA).map(([name, rule]) => [name, { description: describe(rule), ...schemaFor(rule) }])) } } } } },
    },
    '/api/v1/options': read('Every option and its allowed values'),
    '/api/v1/openapi.json': read('This document'),
  },
};
