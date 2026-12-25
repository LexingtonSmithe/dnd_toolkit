// What has been saved in the other tools. They only share this browser's storage when they are at the same address,
// as in The DnD Toolkit. Anywhere else, these lists are empty.
import { recall } from '../kit/kit.js';
import { findResult, sameChoices } from '../kit/keep.js';
import { parse } from './generator/params.js';
import { readMap } from '../map/maps/map.js';
import { readText } from './shot-map.js';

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

/** Somebody from the NPC maker as they were saved, or null if only their link is known. */
export function findPerson(value) {
  const saved = entries('saved-npcs').filter(({ query }) => isObject(query));
  const npc = findResult(saved, Object.fromEntries(new URLSearchParams(value)))?.result.npc;
  const isWhole = ['name', 'short', 'occupation', 'look', 'voice', 'habit', 'want', 'secret'].every((key) => text(npc?.[key])) && text(npc.ancestry?.name) && text(npc.mood?.name);
  return isWhole ? npc : null;
}

export const savedPeople = () => links('saved-npcs', 'patronNpc');
// Without its enemies in the link, an older one would now come out as a different fight from the one that was saved.
export const savedFights = () => links('saved-encounters', 'climaxFight').filter(({ value }) => new URLSearchParams(value).has('enemies'));

const drawn = () => entries('toolbox-saved').filter(({ id, map }) => text(id) && text(map));

/** Maps drawn in the toolbox, which have an `id`, and from the map generator, which have a `query`. */
export const savedMaps = () => [
  ...drawn().map(({ id, name, summary }) => ({ id, name, summary, value: `drawn:${id}` })),
  ...entries('saved-maps').filter(({ query }) => isObject(query) && (query.seed || query.file)).map(({ name, summary, query: { title: _title, ...query } }) => (
    { query, name, summary, value: `made:${new URLSearchParams(query)}` })),
];

/** Whether two sets of choices are for the same map. */
export const sameMap = (a, b) => sameChoices(a, b);

/** A map from the toolbox, as in shot-map.js, or null if it isn't in this browser or is damaged. */
export function findMap(id) {
  const entry = drawn().find((one) => one.id === id);
  try {
    return entry ? { ...readText(entry.map), title: entry.name } : null;
  } catch {
    return null;
  }
}

/** A map file that was opened in the map generator, or null if this browser hasn't got it. */
export function findFile(id) {
  const files = recall('opened-maps');
  try {
    return Array.isArray(files) ? readMap(files.find(([other]) => other === id)?.[1]) : null;
  } catch {
    return null;
  }
}
