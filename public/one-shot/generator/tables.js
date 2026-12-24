import entranceLists from './library/entrances.js';
import factions from './library/factions.js';
import goals from './library/goals.js';
import hazards from './library/hazards.js';
import traps from './library/traps.js';
import hooks from './library/hooks.js';
import levels from './library/levels.js';
import roomLists from './library/rooms.js';
import scripts from './library/scripts.js';
import settings from './library/settings.js';
import stakeList from './library/stakes.js';
import statblocks from './library/statblocks.js';
import descriptions from './library/descriptions.js';
import threats from './library/threats.js';
import times from './library/times.js';
import treasure from './library/treasure.js';
import villains from './library/villains.js';

export { factions, goals, hazards, hooks, levels, scripts, settings, threats, times, traps, treasure, villains };

const blocks = new Map(statblocks.map((block) => [block.name, block]));
export const statblock = (name) => blocks.get(name);
export const describe = (name) => descriptions[name];

export const ATTRIBUTION = 'This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. Stat blocks may have been renamed, and magic items are shortened.';

export const slug = (name) => name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const rooms = Object.fromEntries(Object.entries(roomLists)
  .map(([key, list]) => [key, list.map((entry) => ({ id: slug(entry.name), ...entry }))]));
rooms.climaxTactics = rooms.climaxTactics.map((entry) => ({ type: 'fight', ...entry }));
export const stakes = stakeList.map((entry) => ({ id: slug(entry.name), ...entry }));
/** Everything that can be in the way in room 1. */
export const entrances = [
  ...rooms.guardianTactics.map((entry) => ({ ...entry, type: 'fight' })),
  ...Object.entries(entranceLists).flatMap(([type, list]) => list.map((entry) => ({ id: slug(entry.name), ...entry, type }))),
];
export const challenges = [
  ...rooms.obstacles.map((entry) => ({ ...entry, type: 'obstacle' })),
  ...rooms.puzzles.map((entry) => ({ ...entry, type: 'puzzle' })),
  ...rooms.roleplay.map((entry) => ({ ...entry, type: 'roleplay' })),
  ...rooms.choices.map((entry) => ({ ...entry, type: 'choice' })),
];

/** Leaves out what needs enemies who can think, if these can't, and what can't happen in this setting or with these enemies. Anything in `keep` stays. */
export const suits = (list, faction, keep, setting) => list.filter((entry) => entry.id === keep || !((entry.wits && faction.mindless) || entry.not?.includes(setting) || entry.notFor?.includes(faction.id)));

/** The wording that fits where it happens: `outside` for the open air, then whichever of `places` lists the setting. */
export function inPlace({ outside, places = [], ...entry }, setting, room) {
  const { in: _in, ...here } = places.find((place) => place.in.includes(setting.id)) ?? {};
  return { ...entry, ...(setting.outdoors.includes(room) && outside), ...here };
}

export const livesIn = (faction, setting) => !faction.only || faction.only.includes(setting);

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
