import { byId, factions, levels, npcs, settings, statblock } from './tables.js';
import { newSeed, pick } from './random.js';

// Rerolls work through each list, so a new villain never shares a name with the last one.
const VILLAIN_NAMES = {
  plain: (choose) => choose('name', npcs.villainNames),
  known: (choose) => `${choose('name', npcs.villainNames)} ${choose('epithet', npcs.villainEpithets)}`,
  titled: (choose) => `${choose('title', npcs.villainTitles)} ${choose('nickname', npcs.villainNicknames)}`,
};
const CAST = ['patron', 'villain', 'challenge-npc'];

/** Somebody to meet. What they want and hide depends on the story, so generateOneShot adds that. */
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
  const mood = byId(npcs.moods, params.mood ?? choose('mood', params.moods ?? role.moods));
  // Villains and quest givers are not locals, so they keep their own occupations.
  const local = !villain && role.id !== 'patron';
  const past = villain ? byId(npcs.villains, params.villain ?? choose('villain', npcs.villains).id) : null;
  const occupations = local ? setting.people.occupations : npcs.occupations;
  const connection = villain ? setting.people.lair : local ? choose('reason', setting.people.reasons) : setting.people.stake;
  return {
    seed,
    name: villain ? VILLAIN_NAMES[choose('naming', Object.keys(VILLAIN_NAMES))](choose) : `${chooseApart('first', npcs.firstNames)} ${choose('last', npcs.lastNames)}`,
    role: { id: role.id, name: role.name },
    ancestry,
    occupation: past ? past.name.toLowerCase() : choose('occupation', occupations),
    ...(past && { type: { id: past.id, name: past.name } }),
    faction: faction ? { id: faction.id, name: faction.name } : null,
    look: chooseApart('look', npcs.looks),
    mood,
    setting: { id: setting.id, name: setting.name },
    connection,
    statblock: statblock(levels[level].allyBlock),
  };
}
