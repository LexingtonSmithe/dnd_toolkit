import { byId, factions, levels, npcs, settings } from './tables.js';
import { newSeed, pick } from './random.js';
import { render } from './template.js';

const CAST = ['patron', 'villain', 'challenge-npc'];

export function generateNpc(params) {
  const seed = params.seed ?? newSeed();
  const { level, slot = 'npc', turn = 0 } = params;
  const choose = (key, list) => pick(seed, `${slot}:${key}`, list, turn);
  // Everyone in a one-shot draws these from the same deck, so no two start out alike.
  const chooseApart = (key, list) => pick(seed, `people:${key}`, list, turn * CAST.length + Math.max(0, CAST.indexOf(slot)));
  const role = byId(npcs.roles, params.role ?? choose('role', npcs.roles).id);
  const villain = role.id === 'villain';
  const faction = params.faction ? byId(factions, params.faction) : null;
  const ancestry = npcs.ancestries.find((a) => a.toLowerCase() === params.ancestry) ?? choose('ancestry', npcs.ancestries);
  const setting = byId(settings, params.setting ?? choose('setting', settings).id);
  // Left blank, the mood is one that suits the role. A chosen mood always wins.
  const mood = byId(npcs.moods, params.mood ?? choose('mood', role.moods));
  // Villains and quest givers are not locals, so they keep their own occupations.
  const local = !villain && role.id !== 'patron';
  const occupations = villain ? npcs.villainOccupations : local ? setting.people.occupations : npcs.occupations;
  const connection = villain ? setting.people.lair : local ? choose('reason', setting.people.reasons) : setting.people.stake;
  return {
    seed,
    name: villain ? choose('name', npcs.villainNames) : `${chooseApart('first', npcs.firstNames)} ${choose('last', npcs.lastNames)}`,
    role: { id: role.id, name: role.name },
    ancestry,
    occupation: choose('occupation', occupations),
    faction: faction ? { id: faction.id, name: faction.name } : null,
    look: chooseApart('look', npcs.looks),
    mannerism: chooseApart('mannerism', npcs.mannerisms),
    mood,
    setting: { id: setting.id, name: setting.name },
    connection,
    want: choose('want', villain ? npcs.villainWants : npcs.wants),
    fear: chooseApart('fear', npcs.fears),
    secret: render(chooseApart('secret', npcs.secrets), { factionLower: faction ? faction.name.toLowerCase() : 'enemy' }),
    suggestedStatblock: levels[level].allyBlock,
  };
}
