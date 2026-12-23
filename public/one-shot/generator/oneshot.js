import {
  ATTRIBUTION, byId, challenges, factions, goals, hazards, hooks, levels, npcs, rooms, scripts, settings, suits, threats, times, tones, treasure,
} from './tables.js';
import { newSeed, pick, pickGrouped } from './random.js';
import { render, renderAll } from './template.js';
import { chooseHazard, difficulty, generateEncounter, hazardText } from './encounter.js';
import { generateNpc } from './npc.js';

const withArticle = (noun) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
const firstName = (name) => name.split(' ').slice(0, /^(Lord|Lady|Old|Sister|Mother|Mister) /.test(name) ? 2 : 1).join(' ');

// Every kind of challenge comes out the same: what is in the way, some ways through, and what it costs.
const toWays = (ways) => ways.map(([name, text]) => ({ name, text }));
const CHALLENGES = {
  obstacle: ({ ways, cost }, partySize) => ({
    text: `Everybody says how they help and makes a DC {{dc}} check. ${Math.max(3, partySize)} successes get the party through. A good idea or the right spell counts as one.`,
    ways: toWays(ways), cost: `Each failed check costs that character: ${cost.charAt(0).toLowerCase()}${cost.slice(1)}`,
  }),
  roleplay: ({ text, ways, cost }) => ({ text, ways: toWays(ways), cost }),
  puzzle: ({ text, solution, hints, skip }) => ({
    text, ways: toWays([['Solve it', solution], ['Hints', hints.join(' ')], ['Force it', skip]]), cost: 'Each wrong try costs whoever made it {{extraDamage}} force damage.',
  }),
};

export function generateOneShot(params) {
  const seed = params.seed ?? newSeed();
  const { level, partySize, danger, threat, rerolls } = params;
  const turn = (key) => rerolls[key] ?? 0;
  const fromTable = (key, list) => byId(list, params[key] ?? pick(seed, key, list, turn(key)).id);

  const setting = fromTable('setting', settings);
  const faction = fromTable('faction', factions);
  const goal = fromTable('goal', goals);
  const tone = fromTable('tone', tones);
  const hook = fromTable('hook', hooks);
  const time = fromTable('time', times);
  const hazard = chooseHazard({ seed, setting: setting.id, hazard: params.hazard, turn: turn('hazard') });
  const diff = difficulty(level, danger, threat);
  const lever = byId(threats, threat);

  const npc = (role, slot, key) => {
    const { seed: _seed, statblock: _block, ...rest } = generateNpc({ seed, level, role, slot, turn: turn(key), faction: faction.id, setting: setting.id, villain: params.villain });
    return rest;
  };
  const patron = npc('patron', 'patron', 'patron');
  const villain = npc('villain', 'villain', 'villain');
  const speech = pick(seed, 'speech', npcs.speeches, turn('villain'));
  const gold = levels[level].gold * partySize;
  const inGold = (n) => n.toLocaleString('en-GB');

  const values = {
    settingName: setting.name.split(' / ').at(-1), setting: setting.the, entrance: setting.entrance, senses: setting.senses,
    inner: setting.inner, passage: setting.passage, arena: setting.arena,
    faction: faction.name, factionLower: faction.name.toLowerCase(),
    goal: goal.goal, stakes: goal.stakes, clue: goal.clue, goalSuccess: goal.success, goalFailure: goal.failure,
    toneOpen: tone.open, toneClose: tone.close, hook: hook.text,
    timeName: time.name, timeLight: time.light,
    patron: patron.name, patronOccupation: patron.occupation, patronLook: patron.look, patronOccupationA: withArticle(patron.occupation),
    villain: villain.name, villainShort: firstName(villain.name), villainOccupation: villain.occupation, villainWant: villain.want, villainFear: villain.fear,
    speechStart: speech.start,
    hazard: hazard.name, hazardEffect: hazardText(hazard, diff),
    dc: diff.dc, dcHard: diff.dcHard, damage: diff.damage, extraDamage: diff.extraDamage,
    gold: inGold(gold), level, partySize,
  };
  values.title = params.title ?? render(pick(seed, 'title', scripts.titles, turn('title')), values);
  const fill = (entry) => renderAll(entry, values);

  const fight = (role) => {
    // The hazard belongs to room 3, so the fights leave it out.
    const { seed: _seed, hazard: _hazard, ...rest } = generateEncounter({
      seed, level, partySize, danger, threat, role, setting: setting.id, faction: faction.id,
      hazardVariant: hazard, tactic: params[`${role}Pick`], turn: turn(role), values,
    });
    return rest;
  };

  // Room 1
  const guardian = fight('guardian');
  const checks = [
    { name: 'Slip past', text: `DC ${diff.dcHard} group Stealth check. If it works, these enemies turn up in room 4 instead, in round 3.` },
    { name: 'Search the place', text: `They find ${render(goal.clue, values)}.` },
  ];

  // Room 2
  const chosen = params.challengePick
    ? byId(challenges, params.challengePick)
    : pickGrouped(seed, 'challenge', Object.groupBy(suits(challenges, faction), (c) => c.type), { pinned: params.challenge, turn: turn('challenge') }).entry;
  const speaker = chosen.type === 'roleplay' && !chosen.crowd ? npc('neutral', 'challenge-npc', 'person') : null;
  const challengeValues = { ...values, npc: speaker?.name, read: chosen.read, npcOccupationA: speaker && withArticle(speaker.occupation), npcLook: speaker?.look };
  const challenge = { id: chosen.id, name: chosen.name, type: chosen.type, ...renderAll(CHALLENGES[chosen.type](chosen, partySize), challengeValues), ...(speaker && { npc: speaker }) };
  const challengeScript = render(chosen.read ? scripts.rooms.obstacle : scripts.rooms[chosen.type], challengeValues);

  // Room 3
  const setback = fill(params.setbackPick
    ? byId(rooms.setbacks, params.setbackPick)
    : pick(seed, 'setback', suits(rooms.setbacks, faction), turn('setback')));

  // Room 4
  const climax = fight('climax');
  const leader = climax.enemies.find((e) => e.leader);
  const villainRole = leader.beast
    ? `${villain.name} commands the ${leader.name} but stays out of the fight, and flees or surrenders when it falls.`
    : `${villain.name} ${leader.count > 1 ? `is one of the ${leader.count} using the ${leader.name} stat block. The others are lieutenants.` : `uses the ${leader.name} stat block.`}`;

  // Room 5
  const reward = fill(params.rewardPick
    ? byId(rooms.rewards, params.rewardPick)
    : pickGrouped(seed, 'reward', Object.groupBy(rooms.rewards, (r) => r.type), { pinned: params.reward, turn: turn('reward') }).entry);
  values.rewardHook = reward.hook;
  const items = Object.entries(levels[level].items).flatMap(([rarity, count]) => Array.from({ length: count }, (_, i) => {
    const [name, text] = pick(seed, `treasure:${rarity}`, treasure[rarity].items, turn('treasure') * count + i);
    return { name, rarity: treasure[rarity].name, text };
  }));

  // What each room can be swapped for, and the option that does it.
  const swap = (name, value, list) => ({ name, value, options: suits(list, faction, value).map(({ id, name: label }) => ({ id, name: label })) });

  const introTemplate = params.introTemplate ?? scripts.intro;
  const outro = params.outroTemplate
    ? { success: params.outroTemplate, failure: params.outroTemplate }
    : scripts.outro;
  const outroFor = (outcome) => render(outro[outcome], { ...values, outcomeText: outcome === 'success' ? goal.success : goal.failure });

  return {
    title: values.title,
    seed,
    difficulty: diff,
    settings: { level: Number(level), partySize, danger, threat: { id: lever.id, name: lever.name, summary: lever.summary }, rerolls },
    setup: {
      setting: { id: setting.id, name: setting.name },
      faction: { id: faction.id, name: faction.name },
      goal: { id: goal.id, name: goal.name, stakes: render(goal.stakes, values) },
      tone: { id: tone.id, name: tone.name, advice: tone.advice },
      patron,
      villain,
    },
    rooms: [
      {
        number: 1, key: 'guardian', name: 'Entrance and guardian', minutes: 30, time: { id: time.id, name: time.name }, hook: { id: hook.id, name: hook.name },
        readAloud: render(scripts.rooms.guardian, values), checks, encounter: guardian, choice: swap('guardianPick', guardian.tactic.id, rooms.guardianTactics),
      },
      {
        number: 2, key: 'challenge', type: chosen.type, name: { obstacle: 'Obstacle', roleplay: 'Social challenge', puzzle: 'Puzzle' }[chosen.type], minutes: 30,
        readAloud: challengeScript, challenge, choice: swap('challengePick', chosen.id, params.challenge ? challenges.filter((c) => c.type === params.challenge) : challenges),
      },
      {
        number: 3, key: 'setback', name: 'Trick or setback', minutes: 20,
        hazard: { id: hazard.category, name: hazard.name, category: byId(hazards, hazard.category).name, effect: values.hazardEffect },
        readAloud: render(scripts.rooms.setback, values), setback, choice: swap('setbackPick', setback.id, rooms.setbacks),
      },
      {
        number: 4, key: 'climax', name: 'Climax', minutes: 60, readAloud: render(scripts.rooms.climax, values), villainRole, encounter: climax,
        features: fill(setting.features),
        choice: swap('climaxPick', climax.tactic.id, rooms.climaxTactics),
      },
      {
        number: 5, key: 'reward', type: reward.type, name: { treasure: 'Reward', revelation: 'Revelation', twist: 'Plot twist' }[reward.type], minutes: 15,
        readAloud: scripts.rooms.reward, reward, treasure: { payment: `${values.gold} gold pieces from ${patron.name}, shared between the party.`, items },
        choice: swap('rewardPick', reward.id, params.reward ? rooms.rewards.filter((r) => r.type === params.reward) : rooms.rewards),
      },
    ],
    scripts: {
      intro: render(introTemplate, values),
      outro: { success: outroFor('success'), failure: outroFor('failure') },
    },
    attribution: ATTRIBUTION,
  };
}
