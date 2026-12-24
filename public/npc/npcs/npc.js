// Makes one person. Nothing in this folder needs a page, or anything outside it, so other projects can keep a copy.
import { newSeed, pick, shuffle } from './random.js';
import people from './library/people.js';
import trades from './library/trades.js';
import villains from './library/villains.js';
import drives from './library/drives.js';
import details from './library/details.js';
import looks from './library/looks.js';
import gear from './library/gear.js';
import { ancestries, villainEpithets, villainNames, villainNicknames, villainTitles } from './library/names.js';

export { ancestries, people, trades, villains };

/** The parts that are plain text. Each can be given instead of rolled. */
export const TEXTS = {
  name: 'Name', occupation: 'Profession', doing: 'Doing', greeting: 'Says first',
  height: 'Height', build: 'Build', years: 'Years', face: 'Face', eyes: 'Eyes', hair: 'Hair', clothes: 'Clothes', grooming: 'Cleanliness', smell: 'Smells of', look: 'Stands out',
  weapons: 'Weapons', armour: 'Armour', languages: 'Languages',
  voice: 'Voice', habit: 'Habit',
  trait: 'Good side', flaw: 'Bad side', past: 'Past', bond: 'Close to', want: 'Wants', secret: 'Secret', fear: 'Fears',
  reason: 'Why here', carries: 'Carries',
};
/** The parts that depend on the role. `rolledFor` keeps them as they were for another role, so that changing the role changes nothing else. */
export const ROLE_PARTS = ['mood', 'drive'];
/** What can be rolled again. `drive` is the want, the secret and the fear, which go together. */
export const REROLLABLE = ['role', 'type', 'ancestry', 'pronouns', 'age', 'origin', 'mood', 'power', 'drive', ...Object.keys(TEXTS).filter((key) => !['want', 'secret', 'fear'].includes(key))];

const byId = (list, id) => list.find((entry) => entry.id === id);
const textOf = (entry) => entry.text ?? entry.name ?? entry;
/** Every profession there is. Anybody can have any of them, whatever their role or origin. */
const jobs = trades.flatMap((trade) => trade.occupations.map((job) => ({ ages: job.ages, name: textOf(job), trade })));
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const article = (text) => (/^[aeiou]/i.test(text) ? 'an' : 'a');
const allTitles = Object.values(villainTitles).flat();
/** What to call somebody for short: "Morwen", or "Old Moth" for a title and a nickname. */
const shorten = (name) => name.split(' ').slice(0, allTitles.includes(name.split(' ')[0]) ? 2 : 1).join(' ');

/** Rolls are from 0 to 10, and the middle comes up most. */
const SCALE = [0, 1, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 7, 7, 8, 9, 10];
const between = ([low, high], roll) => Math.round(low + ((high - low) * roll) / 10);
const tallness = (roll) => (roll < 1 ? 'very short' : roll < 4 ? 'short' : roll < 7 ? 'about average' : roll < 10 ? 'tall' : 'very tall');

/** Fills in {{they}}, {{their}} and the rest, with a capital at the start of a sentence. Anything else in brackets is left as it is. */
function render(text, words) {
  return text.replace(/([.?!] )?\{\{(\w+)\}\}/g, (found, stop = '', key) => (Object.hasOwn(words, key) ? stop + (stop ? capital(words[key]) : words[key]) : found));
}

/**
 * `npc` is the finished person, and `raw` has each text before {{they}} and so on are filled in, to give back later.
 *
 * Every choice and text in params.js can be passed in, and is used as it is. For a story with several people, there is also:
 * - `slot`: a name for this person, so that people who share a seed are different
 * - `cast`: { index, size }, so that nobody in a cast shares a name, a look, a voice or a habit, however often they are rolled again
 * - `moods`: the ids to roll the mood from
 * - `turn`: rolls everything again at once
 */
export function rollNpc(params = {}) {
  const seed = params.seed ?? newSeed();
  const { slot = 'npc', cast = { index: 0, size: 1 }, rerolls = {} } = params;
  const turn = (key) => (rerolls[key] ?? 0) + (params.turn ?? 0);
  const choose = (key, list, fits, part = key) => pick(seed, `${slot}:${key}`, list, turn(part), fits);
  const chosen = (key, list, fits) => byId(list, params[key]) ?? choose(key, list, fits);
  // This person's share of a list that the whole cast draws from.
  const share = (key, list) => shuffle(seed, `cast:${key}`, list).filter((_, i) => i % cast.size === cast.index);

  const role = chosen('role', people.roles, (entry) => !entry.asked);
  const villain = role.id === 'villain';
  const roleFor = (part) => (villain ? role : byId(people.roles, params.rolledFor?.[part]) ?? role);
  const ancestry = chosen('ancestry', ancestries);
  const pronouns = byId(people.pronouns, params.pronouns ?? choose('pronouns', ['she', 'he', 'she', 'he', 'they']));
  const age = chosen('age', people.ages);
  const origin = chosen('origin', people.origins);
  const moods = params.moods ?? roleFor('mood').moods;
  const mood = chosen('mood', people.moods, ({ id }) => moods.includes(id));
  const type = villain ? chosen('type', villains.types) : null;
  const suits = (entry) => (!entry.ages || entry.ages.includes(age.id)) && !entry.not?.includes(ancestry.id);

  const known = jobs.find(({ name }) => name === params.occupation); // one that was given brings its own trade
  const wanted = (job) => suits(job) && (!params.trade || job.trade.id === params.trade);
  const job = type ? { name: type.name.toLowerCase(), trade: byId(trades, params.trade ?? type.trade) }
    : choose('occupation', jobs, wanted);
  const trade = byId(trades, params.trade) ?? known?.trade ?? job.trade;
  // Their profession decides how well they fight, until it is rolled again.
  const fighter = type ? { blocks: trade.blocks, usual: 'dangerous' } : gear.fighters.find(({ jobs: names }) => names.includes(params.occupation ?? job.name));
  const usual = people.powers.findIndex(({ id }) => id === (fighter?.usual ?? 'harmless'));
  const power = byId(people.powers, params.power) ?? people.powers[(usual + (rerolls.power ?? 0)) % people.powers.length];

  const named = (lists, key) => (pronouns.id === 'they' ? ['she', 'he', 'any'] : [pronouns.id, 'any']).flatMap((who) => share(`${key}:${who}`, lists[who]));
  const heritage = ancestry.from ? ancestry.from.map((id) => byId(ancestries, id)) : [ancestry];
  const naming = {
    person: () => `${choose('first', heritage.flatMap((one) => named(one, one.id)), undefined, 'name')} ${choose('last', heritage.flatMap((one) => one.last), undefined, 'name')}`,
    plain: () => choose('villain-name', named(villainNames, 'villain'), undefined, 'name'),
    known: () => `${naming.plain()} ${choose('epithet', villainEpithets, undefined, 'name')}`,
    titled: () => `${choose('title', pronouns.id === 'they' ? allTitles : [...villainTitles[pronouns.id], ...villainTitles.any], undefined, 'name')} ${choose('nickname', villainNicknames, undefined, 'name')}`,
  };

  const own = drives[roleFor('drive').id] ?? [];
  const drive = choose('drive', villain ? own : [...drives.any, ...own, ...own]); // twice, so that they come up often enough
  const from = villain ? villains : trade;
  const body = looks.bodies[ancestry.id];
  const heightOf = (roll) => {
    const inches = between(body.height, roll);
    return `${Math.floor(inches / 12)} ft ${inches % 12} in, ${tallness(roll)} for ${article(ancestry.name)} ${ancestry.name.toLowerCase()}`;
  };
  const yearsOf = (roll) => `${between(looks.spans[age.id].map((part) => part * body.lifespan), roll)} years old, ${choose('years', looks.years, suits).text}`;
  const statblock = (fighter?.blocks ?? gear.civilian)[people.powers.indexOf(power)];
  const simple = { weapons: [...gear.work[trade.id], ...gear.simple], armour: gear.simpleArmour };
  const kit = { ...gear.blocks[statblock], ...(!fighter || statblock === 'Commoner' ? simple : {}) };
  const languagesOf = () => {
    const mix = (key, list) => shuffle(seed, `${slot}:${key}:${turn('languages')}`, list);
    const first = gear.spoken[ancestry.id] ?? mix('neighbours', gear.neighbours)[0];
    const others = mix('learned', [...gear.neighbours, ...gear.learned]).filter((name) => name !== first);
    const known = ['Common', first, ...others.slice(0, Math.max(0, kit.languages - 2)), ...(kit.tongue ? [kit.tongue] : [])];
    return `${known.slice(0, -1).join(', ')} and ${known.at(-1)}, ${choose('languages', gear.speech)}`;
  };
  const rolled = {
    name: () => naming[villain ? choose('naming', ['plain', 'known', 'titled'], undefined, 'name') : 'person'](),
    occupation: () => job.name,
    height: () => heightOf(choose('height', SCALE)),
    build: () => choose('build', looks.builds),
    years: () => type?.years ?? yearsOf(choose('years-number', SCALE, undefined, 'years')),
    face: () => choose('face', looks.faces, suits),
    eyes: () => choose('eyes', looks.eyes, suits),
    hair: () => choose('hair', looks.hairless[ancestry.id] ?? looks.hair, suits),
    clothes: () => choose('clothes', [...looks.workClothes[trade.id], ...looks.clothes]),
    grooming: () => choose('grooming', looks.grooming),
    smell: () => choose('smell', [...looks.workSmells[trade.id], ...looks.smells]),
    look: () => choose('look', share('look', looks.looks)),
    weapons: () => choose('weapons', kit.weapons),
    armour: () => choose('armour', kit.armour),
    languages: languagesOf,
    doing: () => choose('doing', villain ? villains.doing : [...trade.doing, ...details.doing]),
    greeting: () => choose('greeting', mood.greets),
    voice: () => choose('voice', share('voice', details.voices)),
    habit: () => choose('habit', share('habit', details.habits)),
    trait: () => choose('trait', details.traits),
    flaw: () => choose('flaw', details.flaws),
    past: () => (type ? type.past : choose('past', details.pasts, suits)),
    bond: () => choose('bond', details.bonds),
    want: () => drive.want,
    secret: () => drive.secret,
    fear: () => drive.fear,
    reason: () => choose('reason', from.reasons ?? details.reasons),
    carries: () => choose('carries', from.carries),
  };
  const raw = Object.fromEntries(Object.keys(TEXTS).map((key) => [key, params[key] || textOf(rolled[key]())]));
  const text = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, render(value, pronouns.words)]));

  const { they, are } = pronouns.words;
  const kind = [text.build, age.id === 'adult' ? null : age.name.toLowerCase()].filter(Boolean).join(', ');
  // Armour goes under the clothes, and anything hidden is for the DM to know.
  const worn = kit.hidden || /^none\b/i.test(text.armour) ? text.clothes : `${text.clothes}, over ${text.armour}`;
  const armed = kit.hidden || /^none\b/i.test(text.weapons) ? '' : ` ${capital(they)} ${are} carrying ${text.weapons}.`;
  const label = ({ id, name }) => ({ id, name });
  const npc = {
    seed, short: shorten(text.name), ...text,
    role: label(role), type: type && label(type), ancestry: label(ancestry), pronouns: label(pronouns), age: label(age), origin: label(origin), trade: label(trade), power: label(power),
    mood: { ...label(mood), text: render(mood.text, pronouns.words) },
    // Ready to read out.
    impression: `In front of you is ${article(kind)} ${kind} ${ancestry.name.toLowerCase()} with ${text.look}. ${capital(they)} ${are} wearing ${worn}.${armed} ${capital(they)} ${are} ${text.doing}.\n\n“${text.greeting}”`,
    statblock,
  };
  return { npc, raw };
}

export const generateNpc = (params) => rollNpc(params).npc;
