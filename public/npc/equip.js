// Makes a stat block match what somebody has, so that their AC and attacks come from the gear in front of the players.
// It reads the names of weapons and armour in the text, so it works for text that was typed in as well.
import { SPELLS } from './spells.js';
import { statblock } from './statblocks.js';

// Dice, damage, and then: `finesse` uses the better of Strength and Dexterity, `two` is the die in two hands, `range` is for throwing or shooting.
const cut = 'slashing';
const stab = 'piercing';
const blunt = 'bludgeoning';
const WEAPONS = {
  fists: ['1d4', blunt, { name: 'Punch' }], club: ['1d4', blunt], dagger: ['1d4', stab, { finesse: true, range: '20/60' }], knife: ['1d4', stab, { finesse: true, range: '20/60' }],
  greatclub: ['1d8', blunt], handaxe: ['1d6', cut, { range: '20/60' }], hatchet: ['1d6', cut, { range: '20/60' }], javelin: ['1d6', stab, { range: '30/120' }], 'light hammer': ['1d4', blunt, { range: '20/60' }],
  mace: ['1d6', blunt], quarterstaff: ['1d6', blunt, { two: '1d8' }], sickle: ['1d4', cut], spear: ['1d6', stab, { two: '1d8', range: '20/60' }], pitchfork: ['1d6', stab],
  battleaxe: ['1d8', cut, { two: '1d10' }], flail: ['1d8', blunt], glaive: ['1d10', cut, { reach: 10 }], greataxe: ['1d12', cut], greatsword: ['2d6', cut], halberd: ['1d10', cut, { reach: 10 }],
  longsword: ['1d8', cut, { two: '1d10' }], maul: ['2d6', blunt], morningstar: ['1d8', stab], pike: ['1d10', stab, { reach: 10 }], rapier: ['1d8', stab, { finesse: true }], scimitar: ['1d6', cut, { finesse: true }],
  shortsword: ['1d6', stab, { finesse: true }], trident: ['1d6', stab, { two: '1d8', range: '20/60' }], 'war pick': ['1d8', stab], warhammer: ['1d8', blunt, { two: '1d10' }], whip: ['1d4', cut, { finesse: true, reach: 10 }],
  'light crossbow': ['1d8', stab, { range: '80/320', shot: true }], 'hand crossbow': ['1d6', stab, { range: '30/120', shot: true }], 'heavy crossbow': ['1d10', stab, { range: '100/400', shot: true }],
  shortbow: ['1d6', stab, { range: '80/320', shot: true }], longbow: ['1d8', stab, { range: '150/600', shot: true }], sling: ['1d4', blunt, { range: '30/120', shot: true }],
};
const IMPROVISED = ['1d4', blunt, { name: 'Improvised Weapon' }];
// The AC, and the most that Dexterity adds to it.
const ARMOUR = {
  'padded armour': [11, 9], 'studded leather armour': [12, 9], 'leather armour': [11, 9], 'hide armour': [12, 2], 'chain shirt': [13, 2], 'scale mail': [14, 2], breastplate: [14, 2], 'half plate': [15, 2],
  'ring mail': [14, 0], 'chain mail': [16, 0], 'splint armour': [17, 0], 'plate armour': [18, 0],
};

/** The names that are in the text, longest first, so that "studded leather armour" isn't "leather armour" too. */
function named(text, names) {
  let rest = text.toLowerCase();
  return [...names].sort((a, b) => b.length - a.length).filter((name) => {
    const found = new RegExp(`\\b${name}s?\\b`);
    if (!found.test(rest)) return false;
    rest = rest.replace(new RegExp(found, 'g'), ' ');
    return true;
  });
}

const bonusOf = (score) => Math.floor((score - 10) / 2);
const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const heading = (name) => name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
const proficiency = ({ cr }) => (cr.includes('/') ? 2 : Math.max(2, Math.ceil(Number(cr) / 4) + 1));

export function attack(name, block) {
  const [dice, damage, { name: title = heading(name), finesse, two, range, shot, reach = 5 } = {}] = WEAPONS[name] ?? IMPROVISED;
  const [strength, dexterity] = block.scores.map(bonusOf);
  const bonus = shot ? dexterity : finesse ? Math.max(strength, dexterity) : strength;
  const extra = !shot && block.traits?.some((trait) => trait.name === 'Brute') ? 1 : 0;
  const roll = (text) => {
    const [count, sides] = text.split('d').map(Number);
    const all = count + extra;
    return `${Math.max(0, Math.floor((all * (sides + 1)) / 2) + bonus)} (${all}d${sides}${bonus ? ` ${bonus < 0 ? '−' : '+'} ${Math.abs(bonus)}` : ''}) ${damage} damage`;
  };
  const kind = shot ? 'Ranged' : range ? 'Melee or Ranged' : 'Melee';
  const where = [shot ? '' : `reach ${reach} ft.`, range ? `range ${range} ft.` : ''].filter(Boolean).join(' or ');
  return { name: title, text: `${kind} Weapon Attack: ${signed(bonus + proficiency(block))} to hit, ${where}, one target. Hit: ${roll(dice)}${two ? `, or ${roll(two)} if used with two hands` : ''}.` };
}

export function armourClass(names, shield, block) {
  const [base, most] = ARMOUR[names[0]] ?? [10, 9];
  const ac = base + Math.min(most, bonusOf(block.scores[1])) + (shield ? 2 : 0);
  const worn = [...names.slice(0, 1), ...(shield ? ['shield'] : [])];
  return { ac, armour: `${ac}${worn.length ? ` (${worn.join(', ')})` : ''}` };
}

/** A spell as an action, using the best of their Intelligence, Wisdom and Charisma. */
export function cast(name, block) {
  const { level, hit, save, where, roll, does, heals, text } = SPELLS[name];
  const bonus = Math.max(...block.scores.slice(3).map(bonusOf));
  const dice = (rolled, plus = 0) => {
    const [count, sides] = rolled.split('d').map(Number);
    return `${Math.max(0, Math.floor((count * (sides + 1)) / 2) + plus)} (${rolled}${plus ? ` ${plus < 0 ? '−' : '+'} ${Math.abs(plus)}` : ''})`;
  };
  const effect = hit ? `${/^reach/.test(hit) ? 'Melee' : 'Ranged'} Spell Attack: ${signed(bonus + proficiency(block))} to hit, ${hit}, one target. Hit: ${dice(roll)} ${does}.`
    : save ? `${where} makes a DC ${8 + bonus + proficiency(block)} ${save} saving throw${roll ? ` and takes ${dice(roll)} ${does}` : `, or ${does}`}.`
      : heals ? `${text} ${dice(heals, bonus)} hit points.` : text;
  return { name: `${heading(name).replace(' With ', ' with ').replace(' Of ', ' of ')} (${level ? '1/Day' : 'at will'})`, text: effect };
}

const isAttack = ({ text }) => /Weapon Attack:/.test(text);
const isBash = ({ name }) => name === 'Shield Bash';
const same = (a, b) => a.length === b.length && a.every((name) => b.includes(name));

/** `weapons`, `armour` and `magic` are the lines about them. Anything the stat block already has is left exactly as it is there. */
export function equip(block, { weapons, armour, magic = '' }) {
  const attacks = block.actions.filter((action) => isAttack(action) && !isBash(action));
  const usual = attacks.map(({ name }) => name.toLowerCase());
  const has = named(weapons, Object.keys(WEAPONS));
  // In the order that they are written.
  has.sort((a, b) => weapons.toLowerCase().indexOf(a) - weapons.toLowerCase().indexOf(b));
  if (!has.length) has.push(/^none\b/i.test(weapons) ? 'fists' : 'improvised');
  const shield = /\bshield\b/i.test(`${weapons} ${armour}`);

  const count = /\b(two|three)\b/;
  const others = block.actions.filter((action) => !isAttack(action) || (isBash(action) && shield)).map((action) => {
    if (action.name !== 'Multiattack' || same(has, usual)) return action;
    return { name: action.name, text: `${/^The \w+ makes/.exec(action.text)[0]} ${count.exec(action.text)[0]} attacks.` };
  });
  const multi = others.filter(({ name }) => name === 'Multiattack');
  const actions = [...multi, ...has.map((name) => attacks.find((action) => action.name.toLowerCase() === name) ?? attack(name, block)), ...others.filter((action) => !multi.includes(action))];

  // Whoever has spells of their own already has them listed.
  const spells = block.traits?.some(({ name }) => name === 'Spellcasting') ? [] : named(magic, Object.keys(SPELLS));
  const reactions = [...(block.reactions ?? []), ...spells.filter((name) => SPELLS[name].reaction).map((name) => cast(name, block))];
  actions.push(...spells.filter((name) => !SPELLS[name].reaction).map((name) => cast(name, block)));

  const spell = /mage armour|barkskin/;
  const [worn = ''] = /(?<=\().*(?=\))/.exec(block.armour) ?? [];
  const names = named(armour, Object.keys(ARMOUR));
  const unchanged = spell.test(worn) ? !names.length && !shield && spell.test(armour) : same(named(worn, Object.keys(ARMOUR)), names) && worn.includes('shield') === shield;
  return { ...block, ...(unchanged ? {} : armourClass(names, shield, block)), actions, ...(reactions.length && { reactions }) };
}

/** The stat block somebody uses, with their own gear. */
export const blockFor = (npc) => equip(statblock(npc.statblock), npc);
