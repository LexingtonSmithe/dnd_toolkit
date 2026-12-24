// Draws a stat block.
import { el, section } from '../kit/kit.js';
import { rich, rollD20 } from '../kit/dice.js';
import { abilities, details, signed, vitals } from './stats.js';

export function statBlock(block, name, description) {
  const fact = (label, ...value) => el('div', {}, el('dt', { textContent: label }), el('dd', {}, ...value));
  const ability = ({ name: full, short, score, bonus }) => {
    const button = el('button', { type: 'button', className: 'dice', textContent: signed(bonus), title: `Roll ${full} (${score})` });
    button.addEventListener('click', () => rollD20(`${name} ${full}`, bonus));
    return fact(short, button);
  };
  const entry = ({ name, text }) => el('p', { className: 'entry' }, el('b', { textContent: `${name}. ` }), rich(text));
  const group = (name, list) => (list ? [el('div', { className: 'entries' }, el('p', { className: 'group', textContent: name }), entry(list[0])), ...list.slice(1).map(entry)] : []);
  const window = section(name,
    el('p', { textContent: description }),
    el('dl', { className: 'vitals' }, ...vitals(block).map(([label, value]) => fact(label, rich(value)))),
    el('dl', { className: 'abilities' }, ...abilities(block).map(ability)),
    el('div', { className: 'columns' },
      el('div', { className: 'lines' }, ...details(block).map(([label, value]) => el('p', {}, el('b', { textContent: `${label}: ` }), rich(value)))),
      ...group('Traits', block.traits), ...group('Actions', block.actions), ...group('Reactions', block.reactions), ...group('Legendary actions, 3 a round', block.legendary)));
  window.classList.add('statblock');
  return window;
}
