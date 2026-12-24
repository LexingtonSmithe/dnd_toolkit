// Turns the dice in a piece of text into buttons that roll them. Results go in the status line.
import { el, say } from './kit/kit.js';

const DICE = /(\d+)d(\d+)(?:\s*([+−-])\s*(\d+))?|([+−-]\d+)(?= to hit)/g;
const die = (sides) => 1 + Math.floor(Math.random() * sides);
const number = (text) => Number(text.replace('−', '-'));

export function rollD20(name, bonus) {
  const rolled = die(20);
  const note = { 1: ' Natural 1!', 20: ' Natural 20!' }[rolled] ?? '';
  say(`${name}: ${rolled + bonus} (${rolled} ${bonus < 0 ? '−' : '+'} ${Math.abs(bonus)}).${note}`);
}

function rollDice(text, count, sides, bonus) {
  const rolled = Array.from({ length: count }, () => die(sides));
  const total = rolled.reduce((sum, n) => sum + n, 0) + bonus;
  say(`${text}: ${Math.max(0, total)}${count > 1 && count <= 10 ? ` (${rolled.join(', ')})` : ''}.`);
}

/** A span of the text, with every roll in it ready to click. */
export function rich(text) {
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(DICE)) {
    const [found, count, sides, sign, extra, toHit] = match;
    const bonus = extra ? number(`${sign}${extra}`) : 0;
    const button = el('button', { type: 'button', className: 'dice', textContent: found, title: 'Roll' });
    button.addEventListener('click', () => (toHit ? rollD20('To hit', number(toHit)) : rollDice(found, Number(count), Number(sides), bonus)));
    // A bracket stays on the same line as its dice.
    const start = match.index;
    const opens = text[start - 1] === '(' && start > end;
    const closes = opens && text[start + found.length] === ')';
    parts.push(text.slice(end, opens ? start - 1 : start), opens ? el('span', { className: 'together' }, '(', button, closes ? ')' : '') : button);
    end = start + found.length + (closes ? 1 : 0);
  }
  return el('span', {}, ...parts, text.slice(end));
}
