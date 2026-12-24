// The dice tray: rolls 4d6, drops the lowest die and hands each total to an ability.
import { createRng, createSeed, rollDropLowest } from './generator/utils.js';
import { suggestAbility } from './generator/builder.js';
import { ABILITIES } from './generator/character.js';

const TUMBLE_MS = 700;
const FRAME_MS = 70;
// Which squares of a 3 by 3 grid hold a pip, for faces 1 to 6.
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

const dialog = document.getElementById('dice');
const find = (selector) => dialog.querySelector(selector);
const dieNodes = [...dialog.querySelectorAll('.die')];
const rollButton = find('#roll-dice');
const result = find('#dice-result');
const list = find('#dice-stats');
const arrangeButton = find('#dice-arrange');
const useButton = find('#dice-use');
const rng = createRng(createSeed());

let setup; // { inOrder, className, priority, onDone }
let scores; // one per ability, null until filled
let held; // a total waiting to be placed
let finishRoll; // set while the dice are tumbling

const nextEmpty = () => scores.indexOf(null);
const allPlaced = () => held === null && nextEmpty() === -1;

// The ability that suits the held total for this class, or null when nothing is held.
function suggestion() {
  if (held === null) return null;
  return suggestAbility(setup.priority, held, ABILITIES.filter((ability, i) => scores[i] === null));
}

function drawDie(node, value, dropped = false) {
  node.classList.toggle('dropped', dropped);
  node.replaceChildren(...Array.from({ length: 9 }, (_, i) => {
    const square = document.createElement('i');
    square.className = PIPS[value].includes(i) ? 'pip' : '';
    return square;
  }));
}

export function resetDice() {
  finishRoll?.();
  scores = ABILITIES.map(() => null);
  held = null;
  result.textContent = '';
  dieNodes.forEach((node) => drawDie(node, 0));
}

function instruction() {
  if (allPlaced()) {
    return setup.inOrder ? 'All six rolled.' : 'All six placed. Select one to pick it up and move it.';
  }
  if (setup.inOrder) return 'Each roll goes to the highlighted ability.';
  return held === null ? 'Roll, then choose where it goes.' : `Choose an ability for the ${held}. The suggestion suits a ${setup.className.toLowerCase()}.`;
}

function draw() {
  const rolling = Boolean(finishRoll);
  const target = setup.inOrder ? nextEmpty() : -1;
  const suggested = suggestion();
  list.replaceChildren(...ABILITIES.map((ability, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(ability, ' ');
    if (ability === suggested) {
      button.append(Object.assign(document.createElement('small'), { textContent: 'Suggested' }), ' ');
    }
    button.append(Object.assign(document.createElement('b'), { textContent: scores[i] ?? '--' }));
    // In order, the abilities only show progress. Otherwise they can be chosen.
    button.disabled = setup.inOrder || rolling || (held === null && scores[i] === null);
    if (i === target) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => place(i));
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
  find('#dice-hint').textContent = instruction();
  rollButton.disabled = rolling || held !== null || nextEmpty() === -1;
  arrangeButton.textContent = `Arrange for ${setup.className.toLowerCase()}`;
  arrangeButton.hidden = setup.inOrder || !allPlaced();
  useButton.hidden = !allPlaced();
}

// Moves keyboard focus to whatever comes next.
function focusNext() {
  if (allPlaced()) useButton.focus();
  else if (held !== null) list.querySelectorAll('button')[ABILITIES.indexOf(suggestion())].focus();
  else rollButton.focus();
}

// Swaps the held total with whatever the ability has, so scores can be moved about.
function place(i) {
  [scores[i], held] = [held, scores[i]];
  draw();
  focusNext();
}

function roll() {
  const { dice, dropped, total } = rollDropLowest(rng);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tumble = setInterval(() => dieNodes.forEach((node) => drawDie(node, rng.int(1, 6))), FRAME_MS);
  const timer = setTimeout(() => finishRoll?.(), still ? 0 : TUMBLE_MS);

  finishRoll = () => {
    clearInterval(tumble);
    clearTimeout(timer);
    finishRoll = null;
    dialog.classList.remove('rolling');
    dieNodes.forEach((node, i) => drawDie(node, dice[i], i === dropped));
    const kept = dice.filter((die, i) => i !== dropped);
    const name = ABILITIES[nextEmpty()];
    result.textContent = `${kept.join(' + ')} = ${total}, dropped ${dice[dropped]}${setup.inOrder ? `. ${name} is ${total}.` : ''}`;
    if (setup.inOrder) scores[nextEmpty()] = total;
    else held = total;
    draw();
    if (dialog.open) focusNext();
  };

  result.textContent = 'Rolling...';
  dialog.classList.add('rolling');
  draw();
}

export function openDice(options) {
  setup = options;
  draw();
  dialog.showModal();
  focusNext();
}

rollButton.addEventListener('click', roll);
find('#dice-restart').addEventListener('click', () => {
  resetDice();
  draw();
  rollButton.focus();
});
arrangeButton.addEventListener('click', () => {
  const sorted = [...scores].sort((a, b) => b - a);
  scores = ABILITIES.map((ability) => sorted[setup.priority.indexOf(ability)]);
  draw();
});
useButton.addEventListener('click', () => {
  const finished = [...scores];
  dialog.close();
  setup.onDone(finished);
});
find('#dice-cancel').addEventListener('click', () => dialog.close());
// Closing part way through a roll still counts it, so it can be picked up later.
dialog.addEventListener('close', () => finishRoll?.());

resetDice();
