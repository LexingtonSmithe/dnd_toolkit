// Draws a stat block.
import { el, section } from '../kit/kit.js';
import { rich, rollD20 } from '../kit/dice.js';
import { abilities, details, signed, vitals } from './stats.js';

export function statBlock(block, name) {
  const fact = (label, ...value) => el('div', {}, el('dt', { textContent: label }), el('dd', {}, ...value));
  const ability = ({ name: full, short, score, bonus }) => {
    const button = el('button', { type: 'button', className: 'dice', textContent: signed(bonus), title: `Roll ${full} (${score})` });
    button.addEventListener('click', () => rollD20(`${name} ${full}`, bonus));
    return fact(short, button);
  };
  // A list, such as the spells for each level, has its own columns.
  const entry = ({ name: title, text }) => {
    const [, before, items, after] = /^(.*?)((?:\n- .*)*)(\n[^]*)?$/.exec(text);
    return el('div', { className: 'entry' },
      el('p', {}, el('b', { textContent: `${title}. ` }), rich(before)),
      items ? el('ul', {}, ...items.trim().split('\n').map((item) => el('li', {}, rich(item.slice(2))))) : null,
      after ? el('p', {}, rich(after.trim())) : null);
  };
  const group = (title, list) => (list ? el('div', { className: 'entries' }, el('p', { className: 'group', textContent: title }), ...list.map(entry)) : null);
  const window = section(name,
    el('div', { className: 'numbers' },
      el('dl', { className: 'vitals' }, ...[...vitals(block), ['Speed', block.speed]].map(([label, value]) => fact(label, rich(value)))),
      el('dl', { className: 'abilities' }, ...abilities(block).map(ability))),
    el('div', { className: 'lines' }, ...details(block).filter(([label]) => label !== 'Speed').map(([label, value]) => el('p', {}, el('b', { textContent: `${label}: ` }), rich(value)))),
    el('div', { className: 'groups' },
      group('Actions', block.actions), group('Reactions', block.reactions), group('Traits', block.traits), group('Legendary actions, 3 a round', block.legendary)));
  window.classList.add('statblock');
  return window;
}
