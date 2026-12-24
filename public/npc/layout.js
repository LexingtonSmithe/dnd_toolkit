// What can be printed, and where it starts. kit/print.js does the arranging.
import { el, section } from '../kit/kit.js';
import { ATTRIBUTION } from './statblocks.js';

// By the title of each window on the sheet, in order down the page. Widths are out of 24 columns.
const WINDOWS = {
  'First impression': { id: 'box-impression', group: 'At the table', w: 12, min: 7 },
  'How to play them': { id: 'box-play', group: 'At the table', w: 12, min: 7 },
  Looks: { id: 'box-looks', group: 'About them', w: 24, min: 7 },
  'Gear and languages': { id: 'box-gear', group: 'About them', w: 24, min: 7 },
  'What drives them': { id: 'box-drive', group: 'About them', w: 12, min: 7 },
  'Their life': { id: 'box-life', group: 'About them', w: 12, min: 7 },
};
export const ROWS = [
  ['box-details'], ['box-impression', 'box-play'], ['box-looks'], ['box-gear'], ['box-drive', 'box-life'], ['box-fight', 'box-notes'],
];

/** A copy with nothing in it to click: text and rolls stay, and other buttons go. */
function plain(original) {
  const copy = original.cloneNode(true);
  for (const field of copy.querySelectorAll('.name, .dice')) field.replaceWith(field.textContent);
  for (const row of copy.querySelectorAll('.line dd:last-child, .drive')) row.remove();
  for (const button of copy.querySelectorAll('button')) button.remove();
  return copy;
}

/** Notes are split by the word, as they can be longer than a page. */
function notesBox(notes) {
  const flow = notes.trim() ? el('p', { className: 'written' }, ...notes.trim().match(/\S+\s*/g).map((word) => el('span', { textContent: word }))) : null;
  return { id: 'box-notes', group: 'In a fight', title: 'Notes', node: section('Notes', flow), flow, size: { w: 12, min: 4, h: 80 } };
}

export function printBoxes(sheet, notes) {
  const windows = [...sheet.querySelectorAll('.boxes > .window')];
  const titleOf = (window) => window.querySelector('h3').textContent;
  return [
    { id: 'box-details', group: 'At the table', title: 'Name and details', node: plain(sheet.querySelector('header')), size: { w: 24, min: 8 } },
    ...Object.entries(WINDOWS).map(([title, { id, group, ...size }]) => ({ id, group, title, size, node: plain(windows.find((window) => titleOf(window) === title)) })),
    { id: 'box-fight', group: 'In a fight', title: 'Stat block', node: plain(sheet.querySelector('.statblock')), size: { w: 12, min: 8 }, credit: ATTRIBUTION },
    notesBox(notes),
  ];
}
