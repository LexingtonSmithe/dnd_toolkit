// Draws a stat block.
import { box, el, section } from './kit/kit.js';
import { rich, rollD20 } from './dice.js';

const ABILITIES = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
export const modifier = (score) => Math.floor((score - 10) / 2);
const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`);

export function statBlock(block, title) {
  const ability = (name, i) => {
    const bonus = modifier(block.scores[i]);
    const button = el('button', { type: 'button', className: 'dice', textContent: signed(bonus), title: `Roll ${name}` });
    button.addEventListener('click', () => rollD20(`${block.name} ${name}`, bonus));
    return el('div', { className: 'box' }, el('dt', { textContent: name.slice(0, 3) }), el('dd', {}, button), el('dd', { className: 'score', textContent: block.scores[i] }));
  };
  const lines = [
    ['Armour class', block.armour], ['Hit points', `${block.hp} (${block.dice})`], ['Speed', block.speed],
    ['Saves', block.saves], ['Skills', block.skills], ['Weak to', block.vulnerable], ['Resists', block.resists], ['Immune to', block.immune],
    ['Can’t be', block.unaffected], ['Senses', block.senses], ['Languages', block.languages],
  ].filter(([, value]) => value);
  const entry = ({ name, text }) => el('p', { className: 'entry' }, el('b', { textContent: `${name}. ` }), rich(text));
  const group = (name, list) => (list ? [el('div', { className: 'entries' }, el('p', { className: 'group', textContent: name }), entry(list[0])), ...list.slice(1).map(entry)] : []);
  const window = section(title,
    el('p', {}, el('b', { textContent: `${block.name} stat block. ` }), `${block.kind}. CR ${block.cr}`),
    el('dl', { className: 'scores' }, box('AC', block.ac), box('HP', block.hp), ...ABILITIES.map(ability)),
    el('div', { className: 'columns' },
      el('div', { className: 'lines' }, ...lines.map(([name, value]) => el('p', { className: 'lead' }, el('b', { textContent: `${name}: ` }), name === 'Hit points' ? rich(value) : value))),
      ...group('Traits', block.traits), ...group('Actions', block.actions), ...group('Reactions', block.reactions), ...group('Legendary actions, 3 a round', block.legendary)));
  window.classList.add('statblock');
  return window;
}
