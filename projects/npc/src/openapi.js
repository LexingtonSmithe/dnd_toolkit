import { SCHEMA } from '../public/npcs/params.js';

const schemaFor = (rule) => {
  if (rule.type === 'choice') return { type: 'string', enum: rule.options.map((o) => o.id) };
  if (rule.type === 'rerolls') return { type: 'string', example: 'name:1,drive:2' };
  if (rule.type === 'rolledFor') return { type: 'string', example: 'mood:ally,drive:ally' };
  return { type: 'string', maxLength: rule.max, ...(rule.pattern && { pattern: rule.pattern.source }) };
};
const describe = (rule) => `${rule.label}. ${rule.type === 'text' ? 'Used as it is, or rolled if blank.' : rule.type === 'choice' ? 'Leave blank for random.' : rule.type === 'rolledFor' ? 'Keeps parts as they were for another role.' : 'How often to roll each part again.'}`;
const responses = { 200: { description: 'One person' }, 400: { description: 'Invalid options, listed per field' } };
const read = (summary) => ({ get: { summary, responses: { 200: { description: 'OK' } } } });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'NPC Maker API', version: '1.0.0', description: 'People for fifth edition. The same seed and options always give the same person.' },
  paths: {
    '/api/v1/npcs': {
      get: { summary: 'Generate an NPC', responses, parameters: Object.entries(SCHEMA).map(([name, rule]) => ({ name, in: 'query', description: describe(rule), schema: schemaFor(rule) })) },
      post: { summary: 'Generate an NPC', responses, requestBody: { content: { 'application/json': { schema: { type: 'object', additionalProperties: false, properties: Object.fromEntries(Object.entries(SCHEMA).map(([name, rule]) => [name, { description: describe(rule), ...schemaFor(rule) }])) } } } } },
    },
    '/api/v1/options': read('Every option and its allowed values'),
    '/api/v1/openapi.json': read('This document'),
  },
};
