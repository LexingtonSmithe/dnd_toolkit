// Makes one person. Nothing in this folder needs a page, or anything outside it, so other projects can keep a copy.
import { newSeed, pick, shuffle } from '../../kit/random.js';
import people from './library/people.js';
import trades from './library/trades.js';
import drives from './library/drives.js';
import details from './library/details.js';
import looks from './library/looks.js';
import gear from './library/gear.js';
import { ancestries } from './library/names.js';

export { ancestries, people, trades };

/** The parts that are plain text. Each can be given instead of rolled. */
export const TEXTS = {
  name: 'Name', occupation: 'Profession', doing: 'Doing', greeting: 'Says first',
  height: 'Height', build: 'Build', years: 'Years', face: 'Face', eyes: 'Eyes', hair: 'Hair', clothes: 'Clothes', grooming: 'Cleanliness', smell: 'Smells of', look: 'Stands out',
  weapons: 'Weapons', armour: 'Armour', magic: 'Magic', languages: 'Languages', money: 'Money',
  voice: 'Voice', habit: 'Habit',
  trait: 'Good side', flaw: 'Bad side', past: 'Past', bond: 'Close to', want: 'Wants', secret: 'Secret', fear: 'Fears',
  reason: 'Why here', carries: 'Carries',
};
/** What can be rolled again. `drive` is the want, the secret and the fear, which go together. */
export const REROLLABLE = ['ancestry', 'pronouns', 'age', 'origin', 'mood', 'disposition', 'power', 'drive', ...Object.keys(TEXTS).filter((key) => !['want', 'secret', 'fear'].includes(key))];

const PLACES = { belt: /sword|rapier|scimitar|hand crossbow|handaxe|mace|sling|whip/, staff: /staff|stick|crook|bow|battleaxe|warhammer/, dagger: /dagger/ };
const byId = (list, id) => list.find((entry) => entry.id === id);
const textOf = (entry) => entry.text ?? entry.name ?? entry;
/** Every profession there is. Anybody can have any of them, wherever they grew up. */
const jobs = trades.flatMap((trade) => trade.occupations.map((job) => ({ ages: job.ages, name: textOf(job), trade })));
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const article = (text) => (/^[aeiou]/i.test(text) ? 'an' : 'a');
const TITLED = /^(Old|Captain|Doctor|Lady|Lord|Sister|Brother|Mother|Father|Mister) /;
/** What to call somebody for short: "Morwen", or "Old Moth" for a name with a title. */
const shorten = (name) => name.split(' ').slice(0, TITLED.test(name) ? 2 : 1).join(' ');

/** Rolls are from 0 to 10, and the middle comes up most. */
const SCALE = [0, 1, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 7, 7, 8, 9, 10];
const between = ([low, high], roll) => Math.round(low + ((high - low) * roll) / 10);
const tallness = (roll) => (roll < 1 ? 'very short' : roll < 4 ? 'short' : roll < 7 ? 'about average' : roll < 10 ? 'tall' : 'very tall');

/** Fills in {{they}}, {{their}} and the rest, with a capital at the start of a sentence. Anything else in brackets is left as it is. */
export function render(text, words) {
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
  // True one time in so many.
  const chance = (key, oneIn, part) => choose(key, Array.from({ length: oneIn }, (_, i) => !i), undefined, part);
  // Not everything needs a detail.
  const sometimes = (key, detail, oneIn) => (chance(`${key}-detail`, oneIn, key) ? `, ${detail}` : '');
  const chosen = (key, list, fits) => byId(list, params[key]) ?? choose(key, list, fits);
  // This person's share of a list that the whole cast draws from.
  const share = (key, list) => shuffle(seed, `cast:${key}`, list).filter((_, i) => i % cast.size === cast.index);

  const ancestry = chosen('ancestry', ancestries);
  const pronouns = byId(people.pronouns, params.pronouns ?? choose('pronouns', ['she', 'he', 'she', 'he', 'they']));
  const age = chosen('age', people.ages);
  const origin = chosen('origin', people.origins);
  const mood = chosen('mood', people.moods, ({ id }) => !params.moods || params.moods.includes(id));
  const disposition = chosen('disposition', people.dispositions);
  const suits = (entry) => (!entry.ages || entry.ages.includes(age.id)) && !entry.not?.includes(ancestry.id);

  const known = jobs.find(({ name }) => name === params.occupation); // one that was given brings its own trade
  const wanted = (job) => suits(job) && (!params.trade || job.trade.id === params.trade);
  const job = choose('occupation', jobs, wanted);
  const trade = byId(trades, params.trade) ?? known?.trade ?? job.trade;
  // Their profession decides how well they fight, until it is rolled again.
  const fighter = gear.fighters.find(({ jobs: names }) => names.includes(params.occupation ?? job.name));
  const usual = people.powers.findIndex(({ id }) => id === (fighter?.usual ?? 'harmless'));
  const power = byId(people.powers, params.power) ?? people.powers[(usual + (rerolls.power ?? 0)) % people.powers.length];

  const named = (lists, key) => (pronouns.id === 'they' ? ['she', 'he', 'any'] : [pronouns.id, 'any']).flatMap((who) => share(`${key}:${who}`, lists[who]));
  const heritage = ancestry.from ? ancestry.from.map((id) => byId(ancestries, id)) : [ancestry];

  const drive = choose('drive', drives);
  const body = looks.bodies[ancestry.id];
  const heightOf = (roll) => {
    const inches = between(body.height, roll);
    return `${Math.floor(inches / 12)} ft ${inches % 12} in, ${tallness(roll)} for ${article(ancestry.name)} ${ancestry.name.toLowerCase()}`;
  };
  const yearsOf = (roll) => `${between(looks.spans[age.id].map((part) => part * body.lifespan), roll)} years old${sometimes('years', choose('years', looks.years, suits).text, 2)}`;
  const statblock = (fighter?.blocks ?? gear.civilian)[people.powers.indexOf(power)];
  const simple = { weapons: [...gear.work[trade.id], ...gear.simple], good: gear.good, armour: gear.simpleArmour, placed: true };
  const kit = { ...gear.blocks[statblock], ...(!fighter || statblock === 'Commoner' ? simple : {}) };
  const weaponsOf = () => {
    const weapon = kit.good && chance('good-weapon', 5, 'weapons') ? choose('good', kit.good, undefined, 'weapons') : choose('weapons', kit.weapons);
    if (!kit.placed || weapon.startsWith('none')) return weapon;
    const place = choose('weapon-place', gear.places[Object.keys(PLACES).find((where) => PLACES[where].test(weapon)) ?? 'club'], undefined, 'weapons');
    return `${weapon}${weapon.split(' ').length > 3 ? ',' : ''} ${place}`;
  };
  const magicOf = () => {
    if (kit.magic) return choose('magic', kit.magic);
    return chance('some-magic', 5, 'magic') ? choose('magic', [...gear.magic, ...gear.workMagic[trade.id]].filter((text, i, all) => all.indexOf(text) === i)) : 'none';
  };
  const languagesOf = () => {
    const mix = (key, list) => shuffle(seed, `${slot}:${key}:${turn('languages')}`, list);
    const first = gear.spoken[ancestry.id] ?? mix('neighbours', gear.neighbours)[0];
    const others = mix('learned', [...gear.neighbours, ...gear.learned]).filter((name) => name !== first);
    const known = ['Common', first, ...others.slice(0, Math.max(0, kit.languages - 2)), ...(kit.tongue ? [kit.tongue] : [])];
    return `${known.slice(0, -1).join(', ')} and ${known.at(-1)}${sometimes('languages', choose('languages', gear.speech), 4)}`;
  };
  const moneyOf = () => {
    const coins = (key, list) => choose(`money-${key}`, list, undefined, 'money');
    const upToNine = Array.from({ length: 10 }, (_, i) => i);
    return `${between(gear.gold[trade.id], coins('gold', SCALE))} GP, ${coins('silver', upToNine)} SP, ${coins('copper', upToNine)} CP`;
  };
  const rolled = {
    name: () => `${choose('first', heritage.flatMap((one) => named(one, one.id)), undefined, 'name')} ${choose('last', heritage.flatMap((one) => one.last), undefined, 'name')}`,
    occupation: () => job.name,
    height: () => heightOf(choose('height', SCALE)),
    build: () => choose('build', looks.builds),
    years: () => yearsOf(choose('years-number', SCALE, undefined, 'years')),
    face: () => choose('face', looks.faces, suits),
    eyes: () => choose('eyes', looks.eyes, suits),
    hair: () => choose('hair', looks.hairless[ancestry.id] ?? looks.hair, suits),
    clothes: () => choose('clothes', [...looks.workClothes[trade.id], ...looks.clothes]),
    grooming: () => choose('grooming', looks.grooming),
    smell: () => choose('smell', [...looks.workSmells[trade.id], ...looks.smells]),
    look: () => choose('look', share('look', looks.looks), suits),
    weapons: weaponsOf,
    armour: () => choose('armour', kit.armour),
    magic: magicOf,
    languages: languagesOf,
    money: moneyOf,
    doing: () => choose('doing', [...trade.doing, ...details.doing]),
    greeting: () => choose('greeting', mood.greets),
    voice: () => choose('voice', share('voice', details.voices)),
    habit: () => choose('habit', share('habit', details.habits)),
    trait: () => choose('trait', details.traits),
    flaw: () => choose('flaw', details.flaws),
    past: () => choose('past', details.pasts, suits),
    bond: () => choose('bond', details.bonds),
    want: () => drive.want,
    secret: () => drive.secret,
    fear: () => drive.fear,
    reason: () => choose('reason', details.reasons),
    carries: () => choose('carries', [...trade.carries, ...details.carries]),
  };
  const raw = Object.fromEntries(Object.keys(TEXTS).map((key) => [key, params[key] || textOf(rolled[key]())]));
  const text = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, render(value, pronouns.words)]));

  const { they, are, have } = pronouns.words;
  const kind = [text.build, age.id === 'adult' ? null : age.name.toLowerCase()].filter(Boolean).join(', ');
  // Armour goes under the clothes, and anything hidden is for the DM to know.
  const worn = kit.hidden || /^none\b/i.test(text.armour) ? text.clothes : `${text.clothes}, over ${text.armour}`;
  const armed = kit.hidden || /^none\b/i.test(text.weapons) ? '' : ` ${capital(they)} ${have} ${text.weapons}.`;
  const label = ({ id, name }) => ({ id, name });
  const npc = {
    seed, short: shorten(text.name), ...text,
    ancestry: label(ancestry), pronouns: label(pronouns), age: label(age), origin: label(origin), trade: label(trade), power: label(power),
    mood: { ...label(mood), text: render(mood.text, pronouns.words) },
    disposition: { ...label(disposition), text: render(disposition.text, pronouns.words) },
    // Ready to read out.
    impression: `In front of you is ${article(kind)} ${kind} ${ancestry.name.toLowerCase()} with ${text.look}. ${capital(they)} ${are} wearing ${worn}.${armed} ${capital(they)} ${are} ${text.doing}.\n\n“${text.greeting}”`,
    statblock,
  };
  return { npc, raw };
}

export const generateNpc = (params) => rollNpc(params).npc;
