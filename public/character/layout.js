// What can be printed, and where it starts. kit/print.js does the arranging.
import { el, section } from '../kit/kit.js';

// Widths are in columns. `w` is where a box starts out and `min` is as narrow as its contents go.
// `h` gives boxes for writing or drawing in some room.
const SIZES = {
  'box-details': { w: 24, min: 15 },
  'box-abilities': { w: 3, min: 3 },
  'box-saving-throws': { w: 5, min: 5 },
  'box-skills': { w: 5, min: 5 },
  'box-combat': { w: 11, min: 7 },
  'box-other-stats': { w: 5, min: 5 },
  'box-class-resources': { w: 16, min: 5 },
  'box-weapons': { w: 16, min: 9 },
  'box-spellcasting': { w: 16, min: 6 },
  'box-spell-summary': { w: 16, min: 10 },
  'box-spell-slots': { w: 16, min: 8 },
  'box-proficiencies': { w: 16, min: 5 },
  'box-notes': { w: 16, min: 3, h: 80 },
  'box-equipped': { w: 24, min: 9 },
  'box-money': { w: 8, min: 5 },
  'box-backpack': { w: 16, min: 6, h: 200 },
  'box-racial-traits': { w: 12, min: 7 },
  'box-background-features': { w: 12, min: 7 },
  'box-class-features': { w: 24, min: 7 },
  'box-spells-known': { w: 8, min: 5 },
  'box-spells-prepared': { w: 8, min: 5 },
  'box-appearance': { w: 24, min: 5 },
  'box-personality': { w: 12, min: 6 },
  'box-portrait': { w: 12, min: 4, h: 300 },
};
const SPELL_CARDS = { w: 24, min: 7 };

// Where the boxes printed by default start, as the first column of each. In order down the page.
const CORE = {
  'box-details': 0,
  'box-abilities': 0,
  'box-saving-throws': 3,
  'box-skills': 3,
  'box-combat': 8,
  'box-other-stats': 19,
  'box-class-resources': 8,
  'box-weapons': 8,
  'box-spellcasting': 8,
  'box-spell-summary': 8,
  'box-spell-slots': 8,
  'box-proficiencies': 8,
  'box-notes': 8,
};
const FEATURES = { 'box-racial-traits': 0, 'box-background-features': 12, 'box-class-features': 0 };

// A copy of a box with nothing in it to click: values stay, and buttons go.
function plain(original) {
  const copy = original.cloneNode(true);
  const text = (field) => el('span', { className: 'value', textContent: field.value });
  // What is picked in a dropdown isn't copied with it.
  const fields = original.querySelectorAll('select, input');
  copy.querySelectorAll('select, input').forEach((field, i) => field.replaceWith(text(fields[i])));
  for (const toggle of copy.querySelectorAll('.toggle')) {
    // Only known spells are printed, so there is no need to say so. Prepared can change from day to day.
    if (toggle.dataset.toggle.startsWith('prepared')) toggle.replaceWith(el('span', {}, ...toggle.childNodes));
  }
  copy.querySelector('.name')?.replaceWith(original.querySelector('.name').textContent);
  for (const button of copy.querySelectorAll('button')) button.remove();
  // The description of an improvement already says which scores went up, but not the name of a feat.
  for (const choices of copy.querySelectorAll('.trait-choices')) {
    if (choices.querySelector('.value').textContent === 'Ability scores') choices.remove();
  }
  for (const trait of copy.querySelectorAll('details')) {
    const [title, ...rest] = trait.childNodes;
    trait.replaceWith(el('div', { className: 'trait' }, el('h4', { textContent: title.textContent }), ...rest));
  }
  return copy;
}

// Boxes with a table that the player can add to by hand.
const WRITE_IN = ['box-weapons', 'box-spell-summary'];

// Fills whatever room is left under a table with blank rows, in the same columns.
function addLines(box) {
  const table = box.querySelector('table');
  table.querySelector('.blank-lines')?.remove();
  const { paddingTop, paddingBottom } = getComputedStyle(box);
  const room = box.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) - table.offsetHeight;
  const columns = table.querySelectorAll('thead th').length;
  const row = () => el('tr', {}, ...Array.from({ length: columns }, () => el('td', {}, el('span', { className: 'line' }))));
  const lines = el('tbody', { className: 'blank-lines', 'aria-hidden': 'true' }, row());
  table.append(lines);
  // A row takes two lines where the box is narrow.
  const count = Math.floor(room / lines.offsetHeight);
  if (count < 1) lines.remove();
  else lines.append(...Array.from({ length: count - 1 }, row));
}

const makeBox = (group, id, title, node, { flow = null, size = SIZES[id] ?? { w: 12, min: 8 } } = {}) => (
  { id, group, title, node, flow, size, ...(WRITE_IN.includes(id) && { fill: addLines }) });

function spellBoxes(group, original, onlyPrepared) {
  const box = plain(original);
  return [...box.querySelectorAll('h4')].flatMap((heading) => {
    const cards = heading.nextElementSibling;
    for (const card of [...cards.children]) {
      if (card.dataset.known !== 'true' || (onlyPrepared && card.dataset.ready !== 'true')) card.remove();
    }
    if (!cards.children.length) return [];
    const level = heading.textContent;
    const title = level === 'Cantrips' ? level : `${level} spells`;
    const node = section(title, cards);
    node.classList.add('spell-list');
    return [makeBox(group, `box-cards-${level.toLowerCase().replace(' ', '-')}`, title, node, { flow: cards, size: SPELL_CARDS })];
  });
}

function featureBox(group, original) {
  const box = plain(original);
  const flow = el('div', { className: 'flow' });
  // A feature stays with whatever was chosen for it.
  for (const part of [...box.children].slice(1)) {
    if (part.classList.contains('trait')) flow.append(el('div', {}));
    flow.lastChild.append(part);
  }
  box.append(flow);
  return makeBox(group, original.id, original.firstChild.textContent, box, { flow });
}

function printBoxes(sheet, onlyPrepared) {
  const boxes = [makeBox('Core', 'box-details', 'Name and details', plain(sheet.querySelector('header')))];
  for (const panel of sheet.querySelectorAll('.panel:not(#panel-about)')) {
    const group = panel.dataset.title;
    for (const original of panel.querySelectorAll('.abilities, section.window')) {
      if (original.id.startsWith('printed-')) continue;
      if (original.classList.contains('abilities')) {
        boxes.push(makeBox(group, 'box-abilities', 'Ability scores', el('div', {}, plain(original))));
      } else if (original.classList.contains('spell-list')) boxes.push(...spellBoxes(group, original, onlyPrepared));
      else if (group === 'Features') boxes.push(featureBox(group, original));
      else {
        const title = original.id === 'box-spell-summary' ? 'Spell summary' : original.firstChild.textContent;
        boxes.push(makeBox(group, original.id, title, plain(original)));
      }
    }
  }
  return boxes;
}

// Boxes side by side end level with each other, and Notes takes up what is left beside the skills,
// or under them if the spells go further down.
function start({ gap, item, height, place, settle }) {
  place(CORE);
  const bottom = (id) => item(id).y + height(id);
  const tallest = Math.max(height('box-combat'), height('box-other-stats'));
  item('box-combat').h = tallest;
  item('box-other-stats').h = tallest;
  item('box-abilities').h = bottom('box-skills') - item('box-abilities').y;
  settle();
  const notes = item('box-notes');
  const space = notes.y - gap - bottom('box-skills') - gap;
  if (space >= notes.h) Object.assign(notes, { x: 0, y: bottom('box-skills') + gap, w: CORE['box-notes'], h: space });
  else notes.h = Math.max(notes.h, bottom('box-skills') - notes.y);
  place(FEATURES);
}

/** For kit/print.js. The sheet has to be showing every spell. `prepares` is whether the character prepares them. */
export function toPrint(sheet, { seed, prepares, onlyPrepared }) {
  return {
    boxes: printBoxes(sheet, onlyPrepared),
    rows: [Object.keys(CORE), Object.keys(FEATURES)],
    start,
    filter: prepares ? {
      group: 'Spells',
      label: 'Only prepared spells',
      on: onlyPrepared,
      change: (on) => ({ boxes: printBoxes(sheet, on), message: on ? 'Leaving out spells that aren’t prepared.' : 'Including every known spell.' }),
    } : null,
    key: `print-layout:${seed}`,
  };
}
