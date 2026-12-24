// What has been saved in the other tools. They only share this browser's storage when they are at the same address,
// as in The DnD Toolkit. Anywhere else, these lists are empty.
import { recall } from './kit/kit.js';
import { parse } from './generator/params.js';
import { toSvg } from './toolbox/draw.js';
import { readMapText } from './toolbox/map-file.js';

const text = (value) => (typeof value === 'string' ? value : '');
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

function entries(key) {
  const list = recall(key);
  return Array.isArray(list) ? list.filter(isObject).map((entry) => ({ ...entry, name: text(entry.name) || 'Untitled', summary: text(entry.summary) })) : [];
}

/** Links, as { name, summary, value }, without any that wouldn't work in `option`. */
const links = (key, option) => entries(key).filter(({ query }) => isObject(query)).map(({ name, summary, query }) => ({ name, summary, value: `${new URLSearchParams(query)}` }))
  .filter(({ value }) => {
    try {
      return Boolean(parse('oneshots', { [option]: value })[option]);
    } catch {
      return false;
    }
  });

export const savedPeople = () => links('saved-npcs', 'patronNpc');
export const savedFights = () => links('saved-encounters', 'climaxFight');

const drawn = () => entries('toolbox-saved').filter(({ id, map }) => text(id) && text(map));

/** Maps drawn in the toolbox, which have an `id`, and from the map generator, which have a `query`. */
export const savedMaps = () => [
  ...drawn().map(({ id, name, summary }) => ({ id, name, summary, value: `drawn:${id}` })),
  ...entries('saved-maps').filter(({ query }) => isObject(query) && (query.seed || query.file)).map(({ name, summary, query: { title: _title, ...query } }) => (
    { query, name, summary, value: `made:${new URLSearchParams(query)}` })),
];

/** Whether two sets of choices are for the same map, whatever order they are in. */
export function sameMap(a, b) {
  const inOrder = (query) => JSON.stringify(Object.entries(query).map(([key, value]) => [key, String(value)]).sort());
  return inOrder(a) === inOrder(b);
}

/** A map from the toolbox, checked and ready to draw, or null if it isn't in this browser or is damaged. */
export function findMap(id) {
  const entry = drawn().find((one) => one.id === id);
  try {
    return entry ? { name: entry.name, ...readMapText(entry.map) } : null;
  } catch {
    return null;
  }
}

export function drawSavedMap(id) {
  const { name, state, look } = findMap(id);
  const svg = toSvg(state, { fore: 'var(--fore)', back: 'var(--back)', ...look, name: 'saved' });
  return { name, svg: document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true) };
}
