// How different kinds of enemy help each other, read from their stat blocks. What each does by itself is in library/tactics.js.

const MOST = 2; // more than this is too much to remember in a fight

const entries = ({ statblock: b }) => [...(b.traits ?? []), ...(b.actions ?? [])];
const has = (enemy, name) => entries(enemy).some((e) => name.test(e.name));
const spells = (enemy) => entries(enemy).filter((e) => /spellcasting/i.test(e.name)).map((e) => e.text).join(' ').toLowerCase();

// The worst first. Prone comes last, because it only helps those who are close.
const HOLDS = [
  ['paralysed', /\bparalysed\b/, /hold (person|monster)/, 'paralyse somebody', 'paralyses somebody'],
  ['restrained', /\brestrained\b/, /\bentangle\b/, 'hold somebody', 'holds somebody'],
  ['stunned', /\bstunned\b/, /power word stun/, 'stun somebody', 'stuns somebody'],
  ['prone', /\bprone\b/, null, 'knock somebody down', 'knocks somebody down'],
];
/** The worst that it can do to somebody to help its friends hit them. Nobody can reach who is swallowed or already at 0 hit points. */
function holdOf(enemy) {
  const text = [...(enemy.statblock.actions ?? []), ...(enemy.statblock.traits ?? []).filter((e) => /^(Pounce|Charge|Trampling Charge)/.test(e.name))]
    .filter((e) => e.name !== 'Swallow').flatMap((e) => e.text.split(/(?<=\.)\s+/)).filter((s) => !/swallow|0 hit points/i.test(s)).join(' ');
  const cast = spells(enemy);
  return HOLDS.findIndex(([, condition, spell]) => condition.test(text) || spell?.test(cast));
}

const BLASTS = [
  [/^Fire Breath/, 'fire'], [/^(Cold|Frost) Breath/, 'cold'], [/^Lightning Breath/, 'lightning'], [/^Acid Breath/, 'acid'], [/^Poison Breath/, 'poison'], [/^Steam Breath/, 'fire'],
];
const BLAST_SPELLS = [['fireball', 'fire'], ['cone of cold', 'cold'], ['lightning bolt', 'lightning'], ['flame strike', 'fire']];
/** What it can hit a whole group with, as { name, type }. */
function blastOf(enemy) {
  for (const [name, type] of BLASTS) if (has(enemy, name)) return { name: 'breath', type };
  const cast = spells(enemy);
  const [name, type] = BLAST_SPELLS.find(([spell]) => cast.includes(spell)) ?? [];
  return name ? { name, type } : null;
}

const isCaster = (enemy) => has(enemy, /^Spellcasting/);
// A heavy crossbow is only what somebody in armour uses on the way in.
const isArcher = (enemy) => entries(enemy).some((e) => e.name !== 'Heavy Crossbow' && Number(e.text.match(/Ranged Weapon Attack.*?range (\d+)/)?.[1]) >= 80);
const toughness = ({ statblock: { ac, hp } }) => ac * hp;
const most = (list, score) => list.reduce((best, one) => (best && score(best) >= score(one) ? best : one), null);

/** Up to two sentences on a mixed group, or null if they are all the same. `nameOf(enemy, isMany)` says who they are. */
export function teamwork(enemies, nameOf) {
  if (enemies.length < 2) return null;
  const isMany = ({ count }) => count > 1;
  const the = (enemy) => (enemy.unique ? '' : 'the ') + nameOf(enemy, isMany(enemy));
  const does = (enemy, many, one) => `${the(enemy)} ${isMany(enemy) ? many : one}`;
  const others = (enemy) => enemies.filter((e) => e !== enemy);
  const said = [];
  const say = (text) => said.push(text[0].toUpperCase() + text.slice(1));

  const commander = enemies.find((e) => has(e, /^Leadership/));
  if (commander) say(`${does(commander, 'use', 'uses')} Leadership in the first round, while there are still others to hear it.`);

  const holder = most(enemies.filter((e) => holdOf(e) >= 0), (e) => -holdOf(e));
  const hitter = holder && most(others(holder).filter((e) => !isCaster(e)), (e) => toughness(e) * e.count);
  if (hitter) {
    const [condition, , , many, one] = HOLDS[holdOf(holder)];
    say(`${does(holder, many, one)}, and ${does(hitter, 'go', 'goes')} straight for them${condition === 'prone' ? ' before they can stand up' : ' while they can’t get away'}.`);
  }

  const pairs = enemies.find((e) => has(e, /^(Pack Tactics|Sneak Attack|Martial Advantage)/));
  if (pairs && pairs !== hitter) {
    const friend = most(others(pairs).filter((e) => !isCaster(e)), toughness);
    if (friend) say(`${does(pairs, 'attack', 'attacks')} whoever ${does(friend, 'are', 'is')} already fighting, since a friend beside the target makes it easier to hit.`);
  }

  const blaster = enemies.find((e) => blastOf(e) && !(hitter && e === holder)); // it can’t open with both
  if (blaster) {
    const { name, type } = blastOf(blaster);
    const safe = others(blaster).find((e) => new RegExp(`\\b${type}\\b`).test(e.statblock.immune ?? ''));
    const verb = name === 'breath' ? does(blaster, 'breathe', 'breathes') : `${does(blaster, 'cast', 'casts')} ${name}`;
    say(safe ? `${verb} with ${the(safe)} in the middle of it, since ${type} doesn’t hurt ${isMany(safe) ? 'them' : 'it'}.`
      : `${verb} first, before ${does(most(others(blaster), (e) => e.count), 'get', 'gets')} in the way.`);
  }

  const back = enemies.find(isCaster) ?? enemies.find(isArcher);
  const front = back && most(others(back).filter((e) => !isCaster(e) && !isArcher(e)), toughness);
  if (front) say(`${does(front, 'keep', 'keeps')} the party busy, so that ${the(back)} can stay at the back.`);

  if (!said.length) {
    const strongest = most(enemies, toughness);
    const first = most(others(strongest), (e) => e.count);
    say(`${does(first, 'go', 'goes')} in first, and ${does(strongest, 'take', 'takes')} on whoever comes forward to stop ${isMany(first) ? 'them' : 'it'}.`);
  }
  return said.slice(0, MOST).join(' ');
}
