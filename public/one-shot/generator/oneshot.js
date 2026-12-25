import {
  ATTRIBUTION, byId, challenges, entrances, factions, goals, groupBy, hazards, hooks, inPlace, levels, livesIn, rooms, scripts, settings, signs, stakes, suits, threats, times, traps, treasure, villains,
} from './tables.js';
import { newSeed, pick, pickFit } from '../../kit/random.js';
import { pickGrouped } from './groups.js';
import { render, renderAll, renderParts } from './template.js';
import { chooseHazard, difficulty, generateEncounter, hasTalkers, hazardText, savedFight, talks } from './encounter.js';
import { spokenGroup } from '../../encounter/encounters/encounter.js';
import { generateNpc } from '../../npc/npcs/npc.js';

const withArticle = (noun) => `${/^only /.test(noun) ? 'the' : /^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
// Everybody in a one-shot, so that no two of them share a name or a look.
const CAST = ['patron', 'villain', 'challenge-npc'];
/** The option that puts somebody from the NPC maker in each part. */
const OWN = { patron: 'patronNpc', villain: 'villainNpc', 'challenge-npc': 'personNpc' };
const ROLES = { patron: { id: 'patron', name: 'Quest giver' }, villain: { id: 'villain', name: 'Villain' }, neutral: { id: 'neutral', name: 'Bystander' } };

// What changes from one intro to the next, underlined on the page. Whole sentences are left out.
const INTRO_FACTS = ['title', 'patron', 'patronOccupation', 'patronOccupationA', 'patronLook', 'faction', 'factionLower', 'setting', 'settingName', 'villain', 'villainShort', 'villainOccupation', 'goal', 'gold', 'level', 'partySize', 'timeName'];

// Every kind of challenge comes out the same: what is in the way, some ways through, and what it costs.
const toWays = (ways) => ways.map(([name, text]) => ({ name, text }));
const CHALLENGES = {
  obstacle: ({ ways, cost }, partySize) => ({
    text: `Everybody says how they help and makes a DC {{dc}} check. ${Math.max(3, partySize)} successes get the party through. A good idea or the right spell counts as one.`,
    ways: toWays(ways), costLabel: 'If it goes wrong', cost: `Each failed check costs that character: ${cost.charAt(0).toLowerCase()}${cost.slice(1)}`,
  }),
  roleplay: ({ text, ways, cost }) => ({ text, ways: toWays(ways), costLabel: 'If it goes wrong', cost }),
  choice: ({ text, ways, refuse }) => ({ text, ways: toWays(ways), costLabel: 'If they refuse', cost: refuse }),
  puzzle: ({ text, solution, hints, skip }) => ({
    text: `${text ? `${text} ` : ''}Let them try things, and give a hint whenever they get stuck.`, ways: toWays([['Solve it', solution], ['Hints', hints.join(' ')], ['Force it', skip]]), costLabel: 'If it goes wrong', cost: 'Each wrong try costs whoever made it {{extraDamage}} force damage.',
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
  const { read, hazardSeen, questHere } = values;
  const readAloudParts = renderParts(template, { ...values, read: mark(read), hazardSeen: mark(hazardSeen), questHere: mark(questHere) }, keys);
  return { readAloud: readAloudParts.map((part) => part.text).join(''), readAloudParts };
}

// Somebody in the room has just spoken, and is waiting for an answer.
const endsInSpeech = (text) => /"[.\]]*(\{\{alone\}\})?$/.test(text);

const ROOM_NAMES = {
  guardian: { fight: 'Entrance and guardian', roleplay: 'Somebody at the entrance', puzzle: 'A puzzle at the entrance', obstacle: 'A dangerous entrance' },
  challenge: { obstacle: 'Obstacle', roleplay: 'Social challenge', puzzle: 'Puzzle', choice: 'Hard choice' },
  setback: { trap: 'Trap', trick: 'Trick', setback: 'Setback', choice: 'Hard choice', fight: 'Surprise fight' },
  climax: { fight: 'Climax', race: 'Climax against the clock', talk: 'Final confrontation', disaster: 'Final disaster' },
  reward: { treasure: 'Reward', revelation: 'Revelation', twist: 'Plot twist' },
};

/**
 * What kind of thing each room starts out as. It is rolled once for the whole one-shot, so the rooms don't repeat each other
 * and there are always one or two fights. Rerolling a room moves on from here without changing any of the others.
 */
function rollShape(seed) {
  const roll = (room, kinds) => pick(seed, `shape:${room}`, kinds);
  const guardian = roll('guardian', ['fight', 'fight', 'fight', 'roleplay', 'puzzle', 'obstacle']);
  const challenge = roll('challenge', ['roleplay', 'puzzle', 'obstacle', 'choice'].filter((kind) => kind !== guardian));
  const setback = roll('setback', ['trap', 'trick', 'setback', challenge !== 'choice' && 'choice', guardian !== 'fight' && 'fight'].filter(Boolean));
  const climax = [guardian, setback].includes('fight') ? roll('climax', ['fight', 'fight', 'fight', 'race', 'talk', 'disaster']) : 'fight';
  return { guardian, challenge, setback, climax };
}

/** `people` can have somebody already made, for the options in OWN, who would otherwise be made from their choices. */
export function generateOneShot(params) {
  const seed = params.seed ?? newSeed();
  const { level, partySize, danger, threat, rerolls } = params;
  const turn = (key) => rerolls[key] ?? 0;
  const fromTable = (key, list, fits = () => true) => byId(list, params[key] ?? pickFit(seed, key, list, fits, turn(key)).id);

  const setting = fromTable('setting', settings, ({ id }) => !params.faction || livesIn(byId(factions, params.faction), id));
  const faction = fromTable('faction', factions, (f) => livesIn(f, setting.id));
  const who = { ...faction, mindless: !hasTalkers(faction, level) };
  // Fights from the encounter maker, and who is in each room for its scenes to suit.
  const saved = Object.fromEntries(['guardian', 'setback', 'climax'].filter((room) => params[`${room}Fight`]).map((room) => [room, savedFight(params[`${room}Fight`], faction)]));
  const whoIn = (room) => saved[room]?.faction ?? who;
  const goal = fromTable('goal', goals);
  const shape = rollShape(seed);
  // One entry for a room: the one that was asked for, or the next of the right kind, in the words that suit the place.
  const choose = (room, list) => inPlace(params[`${room}Pick`]
    ? byId(list, params[`${room}Pick`])
    : pickGrouped(seed, room, groupBy(suits(list, whoIn(room), undefined, setting.id), (entry) => entry.type), { pinned: params[room], first: shape[room], turn: turn(room) }).entry, setting, { guardian: 1, challenge: 2, setback: 3 }[room] ?? 4);
  const chosenSetback = choose('setback', rooms.setbacks);
  const hook = fromTable('hook', hooks.filter((h) => h.id === params.hook || h.not !== setting.id));
  const time = fromTable('time', times, (t) => !t.notFor?.includes(faction.id));
  const hazard = chooseHazard({ seed, setting: setting.id, hazard: params.hazard, turn: turn('hazard') });
  const diff = difficulty(level, danger, threat);
  const lever = byId(threats, threat);

  // The NPC maker makes ordinary people, and what they are to the story is added here. What they want and hide comes from the plot, further down.
  // The scenes call everybody "they", so the names can be anybody's.
  const npc = (role, slot, key, moods) => {
    const own = params[OWN[slot]];
    const { name, short, ancestry, occupation, look, mood, voice, habit, want, secret } = params.people?.[OWN[slot]] ?? generateNpc(own ?? {
      seed, slot, moods, pronouns: 'they', turn: turn(key), cast: { index: CAST.indexOf(slot), size: CAST.length },
    });
    const person = { name, short, role, ancestry: ancestry.name, occupation, look, mood, voice, habit };
    if (!own) return person;
    // Their lines can have been typed by hand, and a full stop is added to them later. The story has a want and a secret for them, so theirs are kept beside it.
    const open = (text) => text.replace(/[.\s]+$/, '');
    return { ...person, look: open(look), voice: open(voice), habit: open(habit), own: { want: open(want), secret: open(secret) } };
  };
  const makeVillain = () => {
    const from = (key, list) => pick(seed, `villain:${key}`, list, turn('villain'));
    const { id, name: kind } = byId(villains.types, params.villain) ?? from('type', villains.types);
    // A third of the names for each seed, which keeps the villains that older links have.
    const names = Object.entries(villains.names).flatMap(([who, list]) => list.map((_, i) => pick(seed, `cast:villain:${who}`, list, i)).filter((_, i) => i % 3 === 1));
    const first = from('villain-name', names);
    const titled = `${from('title', villains.titles)} ${from('nickname', villains.nicknames)}`;
    const naming = from('naming', ['plain', 'known', 'titled']);
    const person = npc(ROLES.villain, 'villain', 'villain', villains.moods);
    if (person.own) return { ...person, type: { id, name: kind } };
    return {
      ...person,
      name: { plain: first, known: `${first} ${from('epithet', villains.epithets)}`, titled }[naming], short: naming === 'titled' ? titled : first,
      occupation: kind.toLowerCase(), type: { id, name: kind },
    };
  };
  const stake = pick(seed, 'stake', suits(stakes, who), turn('patron'));
  const patron = npc(ROLES.patron, 'patron', 'patron', stake.moods);
  const villain = makeVillain();
  const villainSecret = pick(seed, 'villain-secret', suits(villains.secrets, who), turn('villain')).text;
  const speech = pick(seed, 'speech', villains.speeches, turn('villain'));
  const quest = signs[goal.id];
  const [routeStart, routeMiddle, routeEnd] = setting.route;
  const gold = levels[level].gold * partySize;
  const inGold = (n) => n.toLocaleString('en-GB');

  const values = {
    settingName: setting.name.split(' / ').at(-1), setting: setting.the, entrance: setting.entrance, senses: setting.senses,
    inner: setting.inner, passage: setting.passage, arena: setting.arena, gateAt: setting.gateAt ?? 'Just inside',
    faction: faction.name, factionLower: faction.name.toLowerCase(),
    goal: goal.goal, stakes: goal.stakes, clue: goal.clue, goalSuccess: goal.success, goalFailure: goal.failure, goalWin: goal.win, goalLose: goal.lose,
    hook: hook.text, payoff: hook.payoff ? ` ${hook.payoff}` : '',
    timeName: time.name, timeLight: time.light,
    patron: patron.name, patronOccupation: patron.occupation, patronLook: patron.look, patronOccupationA: withArticle(patron.occupation),
    villain: villain.name, villainShort: villain.short, villainOccupation: villain.occupation, ask: stake.ask, aside: hook.aside ?? 'As you turn to go, {{patron}} stops you.',
    speechStart: speech.start, routeMiddle, routeEnd,
    work: quest.work, questStop: quest.stop, questNear: quest.near, questClose: quest.close, questHere: quest.here,
    hazardAfter: hazard?.after ? ` ${hazard.after}` : '',
    dc: diff.dc, dcHard: diff.dcHard, damage: diff.damage, extraDamage: diff.extraDamage,
    gold: inGold(gold), level, partySize,
  };
  values.title = params.title ?? render(pick(seed, 'title', scripts.titles, turn('title')), values);
  const fill = (entry) => renderAll(entry, values);
  Object.assign(patron, fill({ want: stake.want, secret: stake.secret, scene: { room: stake.room, name: stake.name } }));
  Object.assign(villain, fill({ want: `to {{goal}}, ${byId(villains.types, villain.type.id).why}`, secret: villainSecret }));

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
  else if (hazard && !third.list.length && JSON.stringify(chosenSetback).includes('{{hazard}}')) {
    // The setback needs something to work with, so weather that stays outside makes way for something else in here.
    const inside = hazards.flatMap((h) => h.variants).filter((v) => setting.hazards.includes(v.id) && !v.indoors);
    third.list = [pick(seed, 'hazard-inside', inside, turn('hazard'))];
    third.seen = [third.seen, third.list[0].seen[2]].filter(Boolean).join(' ');
  }
  const seenIn = (number) => ({ hazardSeen: hazardIns[number].seen ? ` ${hazardIns[number].seen}` : '' });
  const hazardsIn = (number) => hazardIns[number].list.map(describeHazard);

  // The whole adventure in four lines: who is doing what and why, how the party come into it, where it goes, and who is paying.
  const premise = fill({
    plot: `${villain.name}, ${withArticle(villain.occupation)}, is using the {{factionLower}} to ${villain.want.slice(3)}. {{stakes}}`,
    start: hook.start,
    route: `${setting.the.charAt(0).toUpperCase()}${setting.the.slice(1)}. It starts ${routeStart}, leads to ${routeMiddle}, then on to ${routeEnd}, where ${villain.name} is waiting.`,
    reward: `${patron.name}, ${withArticle(patron.occupation)}, will pay the party {{gold}} gold pieces to stop it. They also want ${patron.want}.`,
  });
  // The quest giver's own stake turns up in one of the rooms.
  const scene = fill({ name: stake.name, text: stake.scene });

  const fight = (role, talker) => {
    const own = saved[role];
    // Every room lists its own hazards, so the fights leave them out.
    const { seed: _seed, hazard: _hazard, tactic: _tactic, ...rest } = generateEncounter({
      seed, level, partySize, danger, threat, role, setting: setting.id, faction: (own?.faction ?? faction).id, saved: own,
      hazardVariant: hazard, turn: turn(role), values, talker,
    });
    return rest;
  };

  // Who is in the way, for the scripts.
  const group = (enemies) => ({ enemies: spokenGroup(enemies), are: enemies.length > 1 || enemies[0]?.count > 1 ? 'are' : 'is' });

  // Whatever is in the way in rooms 1 and 2: what it is, some ways through, and what it costs.
  const inTheWay = (entry, with_) => ({ id: entry.id, name: entry.name, type: entry.type, ...renderAll(CHALLENGES[entry.type](entry, partySize), with_) });
  const withTactic = (encounter, { id, name, text }) => ({ ...encounter, tactic: { id, name, text: render(text, values) } });

  // Room 1
  const way = choose('guardian', entrances);
  const guardian = way.type === 'fight' ? withTactic(fight('guardian', way.wits), way) : null;
  const { say, hidden = false } = way;
  const arrival = guardian
    ? { ...values, ...seenIn(1), sign: way.sign, ...group(guardian.enemies), push: hidden ? '' : scripts.push.guardian, arrival: hidden ? say : `And you are not alone.\n\n${say}` }
    : { ...values, ...seenIn(1), arrival: '{{read}}', read: way.read, push: endsInSpeech(way.read) ? '' : scripts.push.entrance };
  const entrance = guardian ? null : inTheWay(way, values);
  const area = { text: setting.area, search: `They find ${render(goal.clue, values)}.` };

  // Room 2
  const meetings = params.personNpc ? challenges.filter((entry) => entry.person) : challenges;
  const chosen = choose('challenge', meetings);
  const speaker = chosen.person ? { ...npc(ROLES.neutral, 'challenge-npc', 'person', chosen.person.moods), ...fill({ want: chosen.person.want, secret: chosen.person.secret }) } : null;
  const challengeValues = { ...values, ...seenIn(2), npc: speaker?.name, read: chosen.read,
    push: endsInSpeech(chosen.read) ? '' : chosen.type === 'choice' ? scripts.push.choice : scripts.push.challenge,
    // A door in the open air needs a reason not to walk round it.
    alone: setting.outdoors.includes(2) ? ' There is no wall here, but anybody who tries to walk round ends up back where they started.' : '',
    npcOccupationA: speaker && withArticle(speaker.occupation), npcLook: speaker?.look };
  const challenge = { ...inTheWay(chosen, challengeValues), ...(speaker && { npc: speaker }) };

  // Room 3
  const { read: setbackRead, not: _not, calm, ...setbackEntry } = chosenSetback;
  const surprise = chosenSetback.type === 'fight' ? fight('setback') : null;
  const { enemies: whoTurnsUp, are } = surprise ? group(surprise.enemies) : {};
  const setbackValues = { ...values, are, enemies: `[[${whoTurnsUp}]]`, hazard: third.list[0]?.name, trapSeen: third.list[0]?.seen };
  // `calm` has the wording for when there is no hazard.
  const setback = renderAll({ ...setbackEntry, ...(!hazard && calm) }, setbackValues);

  // Room 4
  const lastFight = fight('climax');
  const leader = lastFight.enemies.find((e) => e.leader);
  const villainRole = leader.beast
    ? `${villain.name} commands the ${leader.name} but stays out of the fight, and flees or surrenders when it falls.`
    : `${villain.name} ${leader.count > 1 ? `is one of the ${leader.count} using the ${leader.name} stat block. The others are lieutenants.` : `uses the ${leader.name} stat block.`}`;
  // The villain is one of the enemies, unless a beast leads them.
  const others = leader.beast ? lastFight.enemies : lastFight.enemies.map((e) => (e === leader ? { ...e, count: e.count - 1 } : e)).filter((e) => e.count);
  const endings = rooms.climaxTactics.filter((entry) => entry.id === params.climaxPick || ((!entry.group || others.length) && (!entry.wits || others.some(talks))));
  const twist = choose('climax', endings);
  const climax = withTactic(lastFight, twist);
  // How to win it, when that isn't by fighting.
  const contest = twist.type === 'fight' ? null : {
    ...fill({ ways: toWays(twist.ways), cost: twist.cost }),
    // The extra danger still counts, unless there isn't any or it is a second countdown.
    ifFight: ['enemies', 'risk'].includes(threat) ? null : climax.specialRule,
  };
  const stands = twist.stands ?? 'who does not seem surprised to see you';
  // What the villain says for the rest of the scene, for the DM.
  const lines = [['If somebody asks why', byId(villains.types, villain.type.id).because], ['When it starts to go wrong', quest.turn], ['When they are stopped', quest.end]]
    .map(([name, text]) => ({ name, text: render(text, values) }));
  const showdown = {
    ...values, ...seenIn(4), ...(twist.speech ? { speechStart: twist.speech, speechMore: '' } : { speechMore: `\n\n${quest.nod}\n\n"${quest.open}"` }), sign: twist.sign, ...group(others),
    arrival: others.length
      ? `Ahead of you {{are}} {{enemies}}. ${twist.say}\n\nBehind them is {{villain}}, ${stands}.`
      : `Ahead of you, alone, is {{villain}}, ${stands}. ${twist.say}`,
  };

  // Room 5
  const { read: rewardRead, ...reward } = fill(choose('reward', rooms.rewards));
  values.rewardHook = reward.hook;
  const items = Object.entries(levels[level].items).flatMap(([rarity, count]) => Array.from({ length: count }, (_, i) => {
    const [name, text] = pick(seed, `treasure:${rarity}`, treasure[rarity].items, turn('treasure') * count + i);
    return { name, rarity: treasure[rarity].name, text };
  }));

  // What each room can be swapped for, and the option that does it.
  const swap = (room, value, list) => ({
    name: `${room}Pick`, value,
    options: suits(list, whoIn(room), value, setting.id).filter((entry) => !params[room] || entry.type === params[room]).map(({ id, name, type }) => ({ id, name, type })),
  });

  const introTemplate = params.introTemplate ?? scripts.intro;
  const outro = params.outroTemplate
    ? { success: params.outroTemplate, failure: params.outroTemplate }
    : { success: scripts.outro.success, failure: scripts.outro.failure[goal.fate] };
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
      patron,
      villain,
    },
    rooms: [
      {
        number: 1, key: 'guardian', type: way.type, name: ROOM_NAMES.guardian[way.type], time: { id: time.id, name: time.name }, hook: { id: hook.id, name: hook.name },
        ...spoken(scripts.rooms.guardian, arrival, ['enemies', 'sign']), hidden, area, encounter: guardian, entrance, choice: swap('guardian', way.id, entrances),
      },
      {
        number: 2, key: 'challenge', type: chosen.type, name: ROOM_NAMES.challenge[chosen.type],
        ...spoken(scripts.rooms.challenge, challengeValues, ['npcOccupationA', 'npcLook']), challenge, choice: swap('challenge', chosen.id, meetings),
      },
      {
        number: 3, key: 'setback', type: setback.type, name: ROOM_NAMES.setback[setback.type],
        ...spoken(scripts.rooms.setback, { ...values, ...seenIn(3), read: render(setbackRead, setbackValues) }), setback, encounter: surprise, choice: swap('setback', setback.id, rooms.setbacks),
      },
      {
        number: 4, key: 'climax', type: twist.type, name: ROOM_NAMES.climax[twist.type], ...spoken(scripts.rooms.climax, showdown, ['enemies', 'sign', 'villain']), villainRole, lines, encounter: climax, contest,
        features: fill(setting.features),
        choice: swap('climax', twist.id, endings),
      },
      {
        number: 5, key: 'reward', type: reward.type, name: ROOM_NAMES.reward[reward.type],
        ...spoken(scripts.rooms.reward, { ...values, read: rewardRead, items: inWords(items.map((item) => spokenItem(item.name))) }, ['items']), reward, treasure: { payment: `${values.gold} gold pieces from ${patron.name}, shared between the party.`, items },
        choice: swap('reward', reward.id, rooms.rewards),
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
