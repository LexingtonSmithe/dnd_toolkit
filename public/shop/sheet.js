// What is on the sheet, for the page and the downloads.
import { coins, find } from '../kit/items/items.js';
import { TEXTS } from './shops/shop.js';

/** Each window of lines: its title, and the parts in it. */
export const WINDOWS = [['How it does business', ['buys', 'purse', 'haggle', 'rule', 'guard']], ['What is going on', ['customer', 'special', 'trouble', 'talk']]];
export { TEXTS };

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
export const summary = ({ type, size, standing, keeper }) => `${standing ? `${standing.name} ${type.name.toLowerCase()}` : type.name} in a ${size.name.toLowerCase()}, run by ${keeper.name}`;

export function keeperLines({ keeper }) {
  return [
    ['Who', `${capital(keeper.build)} ${keeper.ancestry.name.toLowerCase()} ${keeper.occupation}, ${keeper.age.name.toLowerCase()}, ${keeper.pronouns.name.toLowerCase()}`],
    ['Voice', keeper.voice], ['Habit', keeper.habit], ['Mood', `${keeper.mood.name}. ${keeper.mood.text}`], ['Good side', keeper.trait], ['Bad side', keeper.flaw], ['Wants', keeper.want], ['Secret', keeper.secret],
  ].map(([name, text]) => [name, capital(text)]);
}

export const priceOf = ({ price, per }) => `${coins(price)}${per ? ` per ${per}` : ''}`;

/** What is on a tavern's menu that does something, for the DM. */
export const effectsOf = ({ menu = [] }) => menu.flatMap(({ lines }) => lines.filter(({ effect }) => effect));

const feet = (range) => `${range} ft.`;
/** The numbers for something in stock, each as one short sentence. */
export function factsOf(line) {
  const item = line.item && find(line.item);
  if (!item) return [];
  const { weapon, armour, weight, holds, speed, carries, contents, rarity, attunement } = item;
  const flags = weapon && [weapon.finesse && 'finesse', weapon.light && 'light', weapon.heavy && 'heavy', weapon.reach && 'reach', weapon.twoHanded && 'two-handed', weapon.loading && 'loading',
    weapon.versatile && `versatile (${weapon.versatile})`, weapon.thrown && `thrown (${feet(weapon.thrown)})`, weapon.range && `range ${feet(weapon.range)}`].filter(Boolean);
  const dexterity = armour?.base && (armour.maxDexterity === undefined ? ' + Dexterity' : armour.maxDexterity ? ` + Dexterity (up to ${armour.maxDexterity})` : '');
  return [
    rarity && `${item.kind}, ${rarity.toLowerCase()}${attunement ? `, needs attunement${attunement === true ? '' : ` by ${attunement}`}` : ''}`,
    line.usual === null ? 'No usual price' : line.price !== line.usual && `Usually ${coins(line.usual)}`,
    weapon && `${weapon.category} ${weapon.kind} weapon${weapon.dice ? `, ${weapon.dice} ${weapon.type.toLowerCase()}` : ''}${flags.length ? `, ${flags.join(', ')}` : ''}`,
    armour && (armour.bonus ? `+${armour.bonus} to AC` : `${armour.proficiency}, AC ${armour.base}${dexterity}${armour.strength ? `, needs Strength ${armour.strength}` : ''}${armour.noisy ? ', disadvantage on Stealth' : ''}`),
    weight && `${weight} lb.`, holds && `Holds ${holds.charAt(0).toLowerCase()}${holds.slice(1)}`, speed && `Speed ${speed}`, carries && `Carries ${carries}`,
    contents && `Has ${contents.map(([name, count]) => (count > 1 ? `${name} × ${count}` : name)).join(', ').toLowerCase()}`,
  ].filter(Boolean).map((text) => `${text.replace(/\.$/, '')}.`);
}
/** The rules for it, or what the DM wrote about something of their own. */
export function textOf(line) {
  const item = line.item && find(line.item);
  return item ? item.text ?? item.weapon?.special ?? '' : line.text ?? '';
}
