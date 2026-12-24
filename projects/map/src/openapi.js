import { MAP_SCHEMA } from '../public/maps/params.js';

const schemaFor = (rule) => {
  if (rule.type === 'choice') return { type: 'string', enum: rule.options.map((o) => o.id), ...(rule.fallback && { default: rule.fallback }) };
  if (['integer', 'number'].includes(rule.type)) return { type: rule.type, minimum: rule.min, maximum: rule.max, default: rule.fallback };
  return { type: 'string', maxLength: rule.max, ...(rule.pattern && { pattern: rule.pattern.source }) };
};

const describe = (rule) => (rule.type === 'choice' && !rule.fallback ? `${rule.label}. Leave blank for random.` : rule.hint ? `${rule.label}. ${rule.hint}` : rule.label);

const generator = (summary, content) => {
  const responses = { 200: { description: 'Generated result', ...(content && { content }) }, 400: { description: 'Invalid options, listed per field' } };
  return {
    get: {
      summary, responses,
      parameters: Object.entries(MAP_SCHEMA).map(([name, rule]) => ({ name, in: 'query', description: describe(rule), schema: schemaFor(rule) })),
    },
    post: {
      summary, responses,
      requestBody: { content: { 'application/json': { schema: { type: 'object', additionalProperties: false, properties: Object.fromEntries(Object.entries(MAP_SCHEMA).map(([name, rule]) => [name, { description: describe(rule), ...schemaFor(rule) }])) } } } },
    },
  };
};

const read = (summary) => ({ get: { summary, responses: { 200: { description: 'OK' } } } });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Map Maker API', version: '1.0.0', description: 'Battle maps on a square grid. The same seed and options always give the same result.' },
  paths: {
    '/api/v1/maps': generator('Generate a battle map, as a grid of squares and a list of rooms'),
    '/api/v1/maps/svg': generator('Generate the same battle map as a picture', { 'image/svg+xml': { schema: { type: 'string' } } }),
    '/api/v1/options': read('Every option and its allowed values'),
    '/api/v1/openapi.json': read('This document'),
  },
};
