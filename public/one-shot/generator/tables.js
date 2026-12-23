import factions from './library/factions.js';
import goals from './library/goals.js';
import hazards from './library/hazards.js';
import levels from './library/levels.js';
import npcs from './library/npcs.js';
import roomLists from './library/rooms.js';
import scripts from './library/scripts.js';
import settings from './library/settings.js';
import threats from './library/threats.js';
import times from './library/times.js';

export { factions, goals, hazards, levels, npcs, scripts, settings, threats, times };

export const slug = (name) => name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const rooms = Object.fromEntries(Object.entries(roomLists)
  .map(([key, list]) => [key, list.map((entry) => ({ id: slug(entry.name), ...entry }))]));
export const challenges = [
  ...rooms.puzzles.map((entry) => ({ ...entry, type: 'puzzle' })),
  ...rooms.roleplay.map((entry) => ({ ...entry, type: 'roleplay' })),
];

export const dangers = [
  { id: 'low', name: 'Easy' },
  { id: 'moderate', name: 'Medium' },
  { id: 'high', name: 'Hard' },
  { id: 'deadly', name: 'Deadly' },
];

export const byId = (list, id) => list.find((entry) => entry.id === id);

export const CR_XP = {
  '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900,
  8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000,
};
