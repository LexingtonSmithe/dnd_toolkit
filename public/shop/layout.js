// What can be printed, and where it starts. kit/print.js does the arranging.
import { el, section } from '../kit/kit.js';
import { effectsOf } from './sheet.js';

const ROWS = [['box-details'], ['box-impression', 'box-keeper'], ['box-stock', 'box-business'], ['box-magic', 'box-going-on'], ['box-notes'], ['box-rules']];
// The menu starts a page of its own, so that it can be handed to the players.
const TAVERN_ROWS = [['box-details'], ['box-impression', 'box-keeper'], ['box-business', 'box-going-on'], ['box-stock', 'box-effects'], ['box-magic'], ['box-notes'], ['box-rules'], ['box-menu']];
export const rowsFor = (shop) => (shop.menu ? TAVERN_ROWS : ROWS);

/** A copy with nothing in it to click: text stays, and buttons go. */
function plain(original) {
  const copy = original.cloneNode(true);
  // A copied list forgets what was chosen.
  const lists = original.querySelectorAll('select');
  for (const [i, list] of [...copy.querySelectorAll('select')].entries()) list.replaceWith(lists[i].selectedOptions[0].textContent);
  for (const more of copy.querySelectorAll('.more, .add, .tools, .nothing')) more.remove();
  for (const item of copy.querySelectorAll('.item')) item.replaceWith(item.textContent);
  for (const field of copy.querySelectorAll('.name')) field.replaceWith(field.textContent);
  for (const row of copy.querySelectorAll('.line dd:last-child:not(:nth-child(2))')) row.remove();
  for (const button of copy.querySelectorAll('button, a')) button.remove();
  return copy;
}

/** The rules for each magic item, which can go on for pages. */
function rulesBox(sheet, credit) {
  const texts = [...sheet.querySelectorAll('#magic .sold')].filter((row) => row.querySelector('.item')).map((item) => {
    const about = item.nextElementSibling.querySelector('.about').cloneNode(true);
    for (const dice of about.querySelectorAll('.dice')) dice.replaceWith(dice.textContent);
    return el('div', { className: 'rules' }, el('b', { textContent: item.querySelector('.item').textContent }), about);
  });
  if (!texts.length) return null;
  // Split by the paragraph, as one item can be longer than a page.
  const flow = el('div', { className: 'stack' }, ...texts.flatMap((text) => [text.firstChild, ...text.lastChild.children].map((part) => el('div', {}, part))));
  return { id: 'box-rules', group: 'What it sells', title: 'Rules for the magic items', node: section('Rules for the magic items', flow), flow, size: { w: 24, min: 8 }, credit };
}

function notesBox(notes) {
  const flow = notes.trim() ? el('p', { className: 'written' }, ...notes.trim().match(/\S+\s*/g).map((word) => el('span', { textContent: word }))) : null;
  return { id: 'box-notes', group: 'The shop', title: 'Notes', node: section('Notes', flow), flow, size: { w: 24, min: 4, h: 80 } };
}

/** What the food and drink do is only for the DM, so it isn't on the menu. */
function effectsBox(shop) {
  const effects = effectsOf(shop);
  if (!effects.length) return null;
  const list = el('dl', { className: 'stack' }, ...effects.map(({ name, effect }) => el('div', {}, el('dt', {}, el('b', { textContent: name })), el('dd', { textContent: effect }))));
  return { id: 'box-effects', group: 'What it sells', title: 'What the menu does', node: section('What the menu does', list), flow: list, size: { w: 12, min: 7 } };
}

export function printBoxes(shop, sheet, notes, credit) {
  const box = (id, group, title, from, size, more = {}) => {
    const node = plain(sheet.querySelector(from));
    return { id, group, title, node, size, ...more };
  };
  const table = (...args) => {
    const made = box(...args);
    return { ...made, flow: made.node.querySelector('tbody') };
  };
  const menuBox = (...args) => {
    const made = table(...args);
    made.node.querySelector('h3').textContent = `Menu: ${shop.name}`; // the players only get this page
    return made;
  };
  return [
    box('box-details', 'The shop', 'Name and details', 'header', { w: 24, min: 8 }),
    box('box-impression', 'The shop', 'First impression', '#impression', { w: 12, min: 7 }),
    box('box-keeper', 'The shop', 'Shopkeeper', '#keeper', { w: 12, min: 7 }),
    box('box-business', 'The shop', 'How it does business', '#business', { w: 12, min: 7 }),
    box('box-going-on', 'The shop', 'What is going on', '#going-on', { w: 12, min: 7 }),
    ...(shop.menu ? [menuBox('box-menu', 'What it sells', 'Menu', '#menu', { w: 24, min: 8, apart: true }), effectsBox(shop)] : []),
    table('box-stock', 'What it sells', shop.menu ? 'Also for sale' : 'Stock', '#stock', { w: 12, min: 8 }, { credit }),
    ...(sheet.querySelector('#magic tbody') ? [table('box-magic', 'What it sells', 'Magic items', '#magic', { w: 12, min: 8 }, { credit })] : []),
    rulesBox(sheet, credit),
    notesBox(notes),
  ].filter(Boolean);
}
