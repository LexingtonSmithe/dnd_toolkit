import { byId, challenges, factions, goals, hazards, levels, rooms, scripts, settings, threats, times } from './tables.js';
import { newSeed, pick, pickGrouped } from './random.js';
import { render, renderAll } from './template.js';
import { chooseHazard, difficulty, generateEncounter, hazardText } from './encounter.js';
import { generateNpc } from './npc.js';

const withArticle = (noun) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;

export function generateOneShot(params) {
  const seed = params.seed ?? newSeed();
  const { level, partySize, danger, threat, rerolls } = params;
  const turn = (key) => rerolls[key] ?? 0;
  const fromTable = (key, list) => byId(list, params[key] ?? pick(seed, key, list, turn(key)).id);

  const setting = fromTable('setting', settings);
  const faction = fromTable('faction', factions);
  const goal = fromTable('goal', goals);
  const time = fromTable('time', times);
  const hazard = chooseHazard({ seed, setting: setting.id, hazard: params.hazard, turn: turn('hazard') });
  const diff = difficulty(level, danger, threat);
  const lever = byId(threats, threat);

  const npc = (role, slot, key) => {
    const { seed: _seed, ...rest } = generateNpc({ seed, level, role, slot, turn: turn(key), faction: faction.id, setting: setting.id });
    return rest;
  };
  const patron = npc('patron', 'patron', 'patron');
  const villain = npc('villain', 'villain', 'villain');
  const gold = levels[level].gold * partySize;

  const values = {
    settingName: setting.name.split(' / ').at(-1), setting: setting.the, entrance: setting.entrance, senses: setting.senses,
    faction: faction.name, factionLower: faction.name.toLowerCase(),
    goal: goal.goal, stakes: goal.stakes, clue: goal.clue, goalSuccess: goal.success, goalFailure: goal.failure,
    timeName: time.name, timeLight: time.light,
    patron: patron.name, patronOccupation: patron.occupation, patronLook: patron.look,
    patronOccupationA: withArticle(patron.occupation),
    villain: villain.name, villainShort: villain.name.split(' ').slice(0, /^(Lord|Old) /.test(villain.name) ? 2 : 1).join(' '),
    villainOccupation: villain.occupation, villainWant: villain.want,
    hazard: hazard.name, hazardEffect: hazardText(hazard, diff),
    dc: diff.dc, dcHard: diff.dcHard, damage: diff.damage, extraDamage: diff.extraDamage,
    gold: gold.toLocaleString('en-GB'), level, partySize,
  };
  values.title = params.title ?? render(pick(seed, 'title', scripts.titles, turn('title')), values);

  const fight = (role) => {
    // The hazard belongs to room 3, so the fights leave it out.
    const { seed: _seed, hazard: _hazard, ...rest } = generateEncounter({
      seed, level, partySize, danger, threat, role, setting: setting.id, faction: faction.id,
      hazardVariant: hazard, tactic: params[`${role}Pick`], turn: turn(role === 'guardian' ? 'guardian' : 'climax'), values,
    });
    return rest;
  };

  // Room 2
  const chosen = params.challengePick
    ? byId(challenges, params.challengePick)
    : pickGrouped(seed, 'challenge', Object.groupBy(challenges, (c) => c.type), { pinned: params.challenge, turn: turn('challenge') }).entry;
  let challenge;
  let challengeScript = render(scripts.rooms.puzzle, values);
  if (chosen.type === 'puzzle') {
    challenge = renderAll(chosen, values);
  } else {
    const speaker = npc('neutral', 'challenge-npc', 'person');
    challenge = { ...renderAll(chosen, { ...values, npc: speaker.name }), npc: speaker };
    challengeScript = render(scripts.rooms.roleplay, { ...values, npcOccupationA: withArticle(speaker.occupation), npcLook: speaker.look });
  }

  // Room 5
  const reward = renderAll(params.rewardPick
    ? byId(rooms.rewards, params.rewardPick)
    : pickGrouped(seed, 'reward', Object.groupBy(rooms.rewards, (r) => r.type), { pinned: params.reward, turn: turn('reward') }).entry, values);
  values.rewardHook = reward.hook;

  const setback = renderAll(params.setbackPick
    ? byId(rooms.setbacks, params.setbackPick)
    : pick(seed, 'setback', rooms.setbacks, turn('setback')), values);

  // What each room can be swapped for, and the option that does it.
  const swap = (name, value, list) => ({ name, value, options: list.map(({ id, name: label }) => ({ id, name: label })) });

  const guardian = fight('guardian');
  const climax = fight('climax');
  const leader = climax.enemies.find((e) => e.leader);
  const villainRole = leader.beast
    ? `${villain.name} commands the ${leader.name} but stays out of the fight, and flees or surrenders when it falls.`
    : `${villain.name} uses the ${leader.statblock} stat block${leader.count > 1 ? '. The others of that type are lieutenants' : ''}.`;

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
      patron,
      villain,
    },
    rooms: [
      { number: 1, key: 'guardian', name: 'Entrance and guardian', minutes: 30, time: { id: time.id, name: time.name }, readAloud: `${setting.entrance} ${setting.senses}`, clue: `On the guards or nearby: ${render(goal.clue, values)}.`, encounter: guardian, choice: swap('guardianPick', guardian.tactic.id, rooms.guardianTactics) },
      { number: 2, key: 'challenge', type: chosen.type, name: chosen.type === 'puzzle' ? 'Puzzle' : 'Roleplay challenge', minutes: 30, readAloud: challengeScript, challenge, choice: swap('challengePick', chosen.id, params.challenge ? challenges.filter((c) => c.type === params.challenge) : challenges) },
      { number: 3, key: 'setback', name: 'Trick or setback', minutes: 20, hazard: { id: hazard.category, name: hazard.name, category: byId(hazards, hazard.category).name, effect: values.hazardEffect }, readAloud: render(scripts.rooms.setback, values), setback, choice: swap('setbackPick', setback.id, rooms.setbacks) },
      { number: 4, key: 'climax', name: 'Climax', minutes: 60, readAloud: `${setting.arena} ${villain.name} is waiting.`, villainRole, encounter: climax, choice: swap('climaxPick', climax.tactic.id, rooms.climaxTactics) },
      { number: 5, key: 'reward', type: reward.type, name: { treasure: 'Reward', revelation: 'Revelation', twist: 'Plot twist' }[reward.type], minutes: 15, reward: { ...reward, treasure: `${values.gold} gp in total, plus ${levels[level].item}.` }, choice: swap('rewardPick', reward.id, params.reward ? rooms.rewards.filter((r) => r.type === params.reward) : rooms.rewards) },
    ],
    scripts: {
      intro: render(introTemplate, values),
      outro: { success: outroFor('success'), failure: outroFor('failure') },
    },
  };
}
