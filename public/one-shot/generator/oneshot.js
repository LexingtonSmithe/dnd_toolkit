import {
  ATTRIBUTION, byId, challenges, factions, goals, hazards, hooks, levels, npcs, rooms, scripts, settings, stakes, suits, threats, times, tones, traps, treasure,
} from './tables.js';
import { newSeed, pick, pickGrouped } from './random.js';
import { render, renderAll, renderParts } from './template.js';
import { chooseHazard, difficulty, generateEncounter, hazardText, spokenGroup } from './encounter.js';
import { generateNpc } from './npc.js';

const withArticle = (noun) => `${/^only /.test(noun) ? 'the' : /^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
const firstName = (name) => name.split(' ').slice(0, /^(Lord|Lady|Old|Sister|Mother|Mister) /.test(name) ? 2 : 1).join(' ');

// What changes from one intro to the next, underlined on the page. Whole sentences are left out.
const INTRO_FACTS = ['title', 'patron', 'patronOccupation', 'patronOccupationA', 'patronLook', 'faction', 'factionLower', 'setting', 'settingName', 'villain', 'villainShort', 'villainOccupation', 'goal', 'gold', 'level', 'partySize', 'timeName'];

// Every kind of challenge comes out the same: what is in the way, some ways through, and what it costs.
const toWays = (ways) => ways.map(([name, text]) => ({ name, text }));
const CHALLENGES = {
  obstacle: ({ ways, cost }, partySize) => ({
    text: `Everybody says how they help and makes a DC {{dc}} check. ${Math.max(3, partySize)} successes get the party through. A good idea or the right spell counts as one.`,
    ways: toWays(ways), cost: `Each failed check costs that character: ${cost.charAt(0).toLowerCase()}${cost.slice(1)}`,
  }),
  roleplay: ({ text, ways, cost }) => ({ text, ways: toWays(ways), cost }),
  puzzle: ({ text, solution, hints, skip }) => ({
    text: `${text ? `${text} ` : ''}Let them try things, and give a hint whenever they get stuck.`, ways: toWays([['Solve it', solution], ['Hints', hints.join(' ')], ['Force it', skip]]), cost: 'Each wrong try costs whoever made it {{extraDamage}} force damage.',
  }),
};

/** "a", "a and b" or "a, b and c". */
const inWords = (list) => [list.slice(0, -1).join(', '), list.at(-1)].filter(Boolean).join(' and ');

/** An item as it would be said out loud, such as "a potion of growth" or "a pair of goggles of night". */
export function spokenItem(name) {
  const start = /^(Dust|Oil) /.test(name) ? 'some ' : /^(Gauntlets|Boots|Goggles|Slippers) /.test(name) ? 'a pair of ' : '';
  return start ? start + name.toLowerCase() : withArticle(name.toLowerCase());
}

/** What to read out, plain and in parts. Anything in [[double brackets]] in the library is marked, as are the values of `keys`. */
function spoken(template, values, keys = []) {
  const mark = (value) => (typeof value === 'string' ? value.replaceAll('[[', '\uE000').replaceAll(']]', '\uE001') : value);
  const { read, hazardSeen } = values;
  const readAloudParts = renderParts(template, { ...values, read: mark(read), hazardSeen: mark(hazardSeen) }, keys);
  return { readAloud: readAloudParts.map((part) => part.text).join(''), readAloudParts };
}

export function generateOneShot(params) {
  const seed = params.seed ?? newSeed();
  const { level, partySize, danger, threat, rerolls } = params;
  const turn = (key) => rerolls[key] ?? 0;
  const fromTable = (key, list) => byId(list, params[key] ?? pick(seed, key, list, turn(key)).id);

  const setting = fromTable('setting', settings);
  const faction = fromTable('faction', factions);
  const goal = fromTable('goal', goals);
  const chosenSetback = params.setbackPick
    ? byId(rooms.setbacks, params.setbackPick)
    : pick(seed, 'setback', suits(rooms.setbacks, faction, undefined, setting.id), turn('setback'));
  const tone = fromTable('tone', tones);
  const hook = fromTable('hook', hooks.filter((h) => h.id === params.hook || h.not !== setting.id));
  const time = fromTable('time', times);
  const hazard = chooseHazard({ seed, setting: setting.id, hazard: params.hazard, turn: turn('hazard') });
  const diff = difficulty(level, danger, threat);
  const lever = byId(threats, threat);

  // Reasons for being here come from the plot instead of the setting.
  const npc = (role, slot, key, moods) => {
    const { seed: _seed, statblock: _block, connection: _connection, setting: _setting, faction: _faction, ...rest } = generateNpc({ moods, seed, level, role, slot, turn: turn(key), faction: faction.id, setting: setting.id, villain: params.villain });
    return rest;
  };
  const stake = pick(seed, 'stake', suits(stakes, faction), turn('patron'));
  const patron = npc('patron', 'patron', 'patron', stake.moods);
  const villain = npc('villain', 'villain', 'villain');
  const villainSecret = pick(seed, 'villain-secret', suits(npcs.villainSecrets, faction), turn('villain')).text;
  const speech = pick(seed, 'speech', npcs.speeches, turn('villain'));
  const gold = levels[level].gold * partySize;
  const inGold = (n) => n.toLocaleString('en-GB');

  const values = {
    settingName: setting.name.split(' / ').at(-1), setting: setting.the, entrance: setting.entrance, senses: setting.senses,
    inner: setting.inner, passage: setting.passage, arena: setting.arena,
    faction: faction.name, factionLower: faction.name.toLowerCase(),
    goal: goal.goal, stakes: goal.stakes, clue: goal.clue, goalSuccess: goal.success, goalFailure: goal.failure,
    toneOpen: tone.open, toneClose: tone.close, hook: hook.text, payoff: hook.payoff ? ` ${hook.payoff}` : '',
    timeName: time.name, timeLight: time.light,
    patron: patron.name, patronOccupation: patron.occupation, patronLook: patron.look, patronOccupationA: withArticle(patron.occupation),
    villain: villain.name, villainShort: firstName(villain.name), villainOccupation: villain.occupation, ask: stake.ask, aside: hook.aside ?? 'As you turn to go, {{patron}} stops you.',
    speechStart: speech.start,
    hazardAfter: hazard?.after ? ` ${hazard.after}` : '',
    dc: diff.dc, dcHard: diff.dcHard, damage: diff.damage, extraDamage: diff.extraDamage,
    gold: inGold(gold), level, partySize,
  };
  values.title = params.title ?? render(pick(seed, 'title', scripts.titles, turn('title')), values);
  const fill = (entry) => renderAll(entry, values);
  Object.assign(patron, fill({ want: stake.want, secret: stake.secret, scene: { room: stake.room, name: stake.name } }));
  Object.assign(villain, fill({ want: `to {{goal}}, ${byId(npcs.villains, villain.type.id).why}`, secret: villainSecret }));

  // The hazard runs through rooms 1 to 4. Traps are in room 3 and one or two others, each of them different.
  const describeHazard = (h) => ({ id: h.id, name: h.name, trap: traps.includes(h), effect: hazardText(h, diff) });
  const trapIn = (number) => pick(seed, 'trap', traps, turn('hazard') * 4 + number);
  const trapped = pick(seed, 'trapped', [[1, 3], [2, 3], [3, 4], [1, 2, 3], [1, 3, 4], [2, 3, 4]], turn('hazard'));
  const firstIndoors = [1, 2, 3, 4].find((number) => !setting.outdoors.includes(number));
  const hazardIn = (number) => {
    if (!hazard) return { seen: null, list: [] };
    if (hazard.category === 'traps') {
      const trap = trapped.includes(number) && !(number === 3 && chosenSetback.trap) ? trapIn(number) : null;
      return { seen: trap?.sign, list: trap ? [trap] : [] };
    }
    if (!hazard.indoors || setting.outdoors.includes(number)) return { seen: hazard.seen[number - 1], list: [hazard] };
    return { seen: number === firstIndoors ? hazard.indoors : null, list: [] };
  };
  const hazardIns = Object.fromEntries([1, 2, 3, 4].map((number) => [number, hazardIn(number)]));
  const third = hazardIns[3];
  if (chosenSetback.trap) third.list = [trapIn(3), ...third.list];
  else if (hazard && !third.list.length) {
    // The setback needs something to work with, so weather that stays outside makes way for something else in here.
    const inside = hazards.flatMap((h) => h.variants).filter((v) => setting.hazards.includes(v.id) && !v.indoors);
    third.list = [pick(seed, 'hazard-inside', inside, turn('hazard'))];
    third.seen = [third.seen, third.list[0].seen[2]].filter(Boolean).join(' ');
  }
  const seenIn = (number) => ({ hazardSeen: hazardIns[number].seen ? ` ${hazardIns[number].seen}` : '' });
  const hazardsIn = (number) => hazardIns[number].list.map(describeHazard);

  // The whole adventure in four lines: who is doing what and why, how the party come into it, where it goes, and who is paying.
  const [start, middle, end] = setting.route;
  const premise = fill({
    plot: `${villain.name}, ${withArticle(villain.occupation)}, is using the {{factionLower}} to ${villain.want.slice(3)}. {{stakes}}`,
    start: hook.start,
    route: `${setting.the.charAt(0).toUpperCase()}${setting.the.slice(1)}. It starts ${start}, leads to ${middle}, then on to ${end}, where ${villain.name} is waiting.`,
    reward: `${patron.name}, ${withArticle(patron.occupation)}, will pay the party {{gold}} gold pieces to stop it. They also want ${patron.want}.`,
  });
  // The quest giver's own stake turns up in one of the rooms.
  const scene = fill({ name: stake.name, text: stake.scene });

  const fight = (role) => {
    // Every room lists its own hazards, so the fights leave them out.
    const { seed: _seed, hazard: _hazard, ...rest } = generateEncounter({
      seed, level, partySize, danger, threat, role, setting: setting.id, faction: faction.id,
      hazardVariant: hazard, tactic: params[`${role}Pick`], turn: turn(role), values,
    });
    return rest;
  };

  // Who is in the way, for the scripts.
  const group = (enemies) => ({ enemies: spokenGroup(enemies), are: enemies.length > 1 || enemies[0]?.count > 1 ? 'are' : 'is' });

  // Room 1
  const guardian = fight('guardian');
  const { say, sign, hidden = false } = byId(rooms.guardianTactics, guardian.tactic.id);
  const arrival = {
    ...values, ...seenIn(1), sign, ...group(guardian.enemies),
    arrival: hidden ? say : `And you are not alone.\n\n${say}`,
  };
  const area = { text: setting.area, search: `They find ${render(goal.clue, values)}.` };

  // Room 2
  const chosen = params.challengePick
    ? byId(challenges, params.challengePick)
    : pickGrouped(seed, 'challenge', Object.groupBy(suits(challenges, faction, undefined, setting.id), (c) => c.type), { pinned: params.challenge, turn: turn('challenge') }).entry;
  const speaker = chosen.person ? { ...npc('neutral', 'challenge-npc', 'person', chosen.person.moods), ...fill({ want: chosen.person.want, secret: chosen.person.secret }) } : null;
  const challengeValues = { ...values, ...seenIn(2), npc: speaker?.name, read: chosen.read, npcOccupationA: speaker && withArticle(speaker.occupation), npcLook: speaker?.look };
  const challenge = { id: chosen.id, name: chosen.name, type: chosen.type, ...renderAll(CHALLENGES[chosen.type](chosen, partySize), challengeValues), ...(speaker && { npc: speaker }) };

  // Room 3
  const { read: setbackRead, not: _not, calm, ...setbackEntry } = chosenSetback;
  const setbackValues = { ...values, hazard: third.list[0]?.name, trapSeen: third.list[0]?.seen };
  // `calm` has the wording for when there is no hazard.
  const setback = renderAll({ ...setbackEntry, ...(!hazard && calm) }, setbackValues);

  // Room 4
  const climax = fight('climax');
  const leader = climax.enemies.find((e) => e.leader);
  const villainRole = leader.beast
    ? `${villain.name} commands the ${leader.name} but stays out of the fight, and flees or surrenders when it falls.`
    : `${villain.name} ${leader.count > 1 ? `is one of the ${leader.count} using the ${leader.name} stat block. The others are lieutenants.` : `uses the ${leader.name} stat block.`}`;
  // The villain is one of the enemies, unless a beast leads them.
  const others = leader.beast ? climax.enemies : climax.enemies.map((e) => (e === leader ? { ...e, count: e.count - 1 } : e)).filter((e) => e.count);
  const twist = byId(rooms.climaxTactics, climax.tactic.id);
  const showdown = {
    ...values, ...seenIn(4), sign: twist.sign, ...group(others),
    arrival: others.length
      ? `Standing ahead of you {{are}} {{enemies}}. ${twist.say}\n\nBehind them is {{villain}}, who does not seem surprised to see you.`
      : `Standing ahead of you, alone, is {{villain}}, who does not seem surprised to see you. ${twist.say}`,
  };

  // Room 5
  const { read: rewardRead, ...reward } = fill(params.rewardPick
    ? byId(rooms.rewards, params.rewardPick)
    : pickGrouped(seed, 'reward', Object.groupBy(rooms.rewards, (r) => r.type), { pinned: params.reward, turn: turn('reward') }).entry);
  values.rewardHook = reward.hook;
  const items = Object.entries(levels[level].items).flatMap(([rarity, count]) => Array.from({ length: count }, (_, i) => {
    const [name, text] = pick(seed, `treasure:${rarity}`, treasure[rarity].items, turn('treasure') * count + i);
    return { name, rarity: treasure[rarity].name, text };
  }));

  // What each room can be swapped for, and the option that does it.
  const swap = (name, value, list) => ({ name, value, options: suits(list, faction, value, setting.id).map(({ id, name: label }) => ({ id, name: label })) });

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
      premise,
      setting: { id: setting.id, name: setting.name },
      faction: { id: faction.id, name: faction.name },
      goal: { id: goal.id, name: goal.name, stakes: render(goal.stakes, values) },
      hazard: { id: hazard?.category ?? 'none', name: byId(hazards, hazard?.category ?? 'none').name },
      tone: { id: tone.id, name: tone.name, advice: tone.advice },
      patron,
      villain,
    },
    rooms: [
      {
        number: 1, key: 'guardian', name: 'Entrance and guardian', minutes: 30, time: { id: time.id, name: time.name }, hook: { id: hook.id, name: hook.name },
        ...spoken(scripts.rooms.guardian, arrival, ['enemies', 'sign']), hidden, area, encounter: guardian, choice: swap('guardianPick', guardian.tactic.id, rooms.guardianTactics),
      },
      {
        number: 2, key: 'challenge', type: chosen.type, name: { obstacle: 'Obstacle', roleplay: 'Social challenge', puzzle: 'Puzzle' }[chosen.type], minutes: 30,
        ...spoken(scripts.rooms.challenge, challengeValues, ['npcOccupationA', 'npcLook']), challenge, choice: swap('challengePick', chosen.id, params.challenge ? challenges.filter((c) => c.type === params.challenge) : challenges),
      },
      {
        number: 3, key: 'setback', name: 'Trick or setback', minutes: 20,
        ...spoken(scripts.rooms.setback, { ...values, ...seenIn(3), read: render(setbackRead, setbackValues) }), setback, choice: swap('setbackPick', setback.id, rooms.setbacks),
      },
      {
        number: 4, key: 'climax', name: 'Climax', minutes: 60, ...spoken(scripts.rooms.climax, showdown, ['enemies', 'sign', 'villain']), villainRole, encounter: climax,
        features: fill(setting.features),
        choice: swap('climaxPick', climax.tactic.id, rooms.climaxTactics),
      },
      {
        number: 5, key: 'reward', type: reward.type, name: { treasure: 'Reward', revelation: 'Revelation', twist: 'Plot twist' }[reward.type], minutes: 15,
        ...spoken(scripts.rooms.reward, { ...values, read: rewardRead, items: inWords(items.map((item) => spokenItem(item.name))) }, ['items']), reward, treasure: { payment: `${values.gold} gold pieces from ${patron.name}, shared between the party.`, items },
        choice: swap('rewardPick', reward.id, params.reward ? rooms.rewards.filter((r) => r.type === params.reward) : rooms.rewards),
      },
    ].map((room) => ({ ...room, ...(hazardIns[room.number] && { hazards: hazardsIn(room.number) }), ...(room.number === stake.room && { scene }) })),
    scripts: {
      intro: render(introTemplate, values),
      introParts: renderParts(introTemplate, values, INTRO_FACTS),
      outro: { success: outroFor('success'), failure: outroFor('failure') },
    },
    attribution: ATTRIBUTION,
  };
}
