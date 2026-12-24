// What can be printed, and where it starts. kit/print.js does the arranging.
import { el } from '../kit/kit.js';

// Where each kind of box starts. Widths are out of 24 columns.
const SIZES = {
  pair: { w: 12, min: 7 }, enemy: { w: 24, min: 8 }, other: { w: 24, min: 7 }, map: { w: 24, min: 6 }, notes: { w: 24, min: 4, h: 200 },
};

function kindOf(box) {
  if (box.matches('.statblock')) return 'enemy';
  if (box.querySelector('textarea')) return 'notes';
  if (box.querySelector('.map')) return 'map';
  return box.closest('.pair') ? 'pair' : 'other';
}

/** The parts of a drawing refer to each other by id, and the sheet still has the first ones. */
function renameIds(svg) {
  const ids = new Set([...svg.querySelectorAll('[id]')].map((part) => part.id));
  for (const part of svg.querySelectorAll('*')) {
    if (part.id) part.id = `print-${part.id}`;
    for (const { name, value } of [...part.attributes]) {
      if (value.includes('#')) part.setAttribute(name, value.replace(/#([\w-]+)/g, (found, id) => (ids.has(id) ? `#print-${id}` : found)));
    }
  }
}

/** A copy with nothing in it to click: text and rolls stay, and other buttons go. */
function plain(original) {
  const copy = original.cloneNode(true);
  // What is picked in a dropdown isn't copied with it.
  const picked = [...original.querySelectorAll('select')].map((select) => select.selectedOptions[0].text);
  copy.querySelectorAll('select').forEach((select, i) => select.replaceWith(picked[i]));
  for (const field of copy.querySelectorAll('.name, .dice')) field.replaceWith(field.textContent);
  for (const button of copy.querySelectorAll('button')) {
    const holder = button.parentNode;
    button.remove();
    if (holder.matches('div:empty')) holder.remove();
  }
  for (const part of copy.querySelectorAll('.screen-only, .map-mark')) part.remove();
  copy.querySelectorAll('svg').forEach(renameIds);
  return copy;
}

/** Notes are split by the word, as they can be longer than a page. */
function written(text) {
  return el('p', { className: 'written' }, ...(text.trim().match(/\S+\s*/g) ?? []).map((word) => el('span', { textContent: word })));
}

/** Everything on the sheet, tab by tab, as { boxes, rows } for openPrint. */
export function printLayout(sheet, credit) {
  const boxes = [];
  const rows = [];
  const add = (box, node) => boxes.push({ ...box, node });
  add({ id: 'box-details', group: 'Setup', title: 'Title and party', size: { w: 24, min: 8 } }, plain(sheet.querySelector('header')));
  rows.push(['box-details']);
  for (const panel of sheet.querySelectorAll('.panel')) {
    const group = panel.dataset.title;
    const counts = {};
    let pair;
    for (const original of panel.querySelectorAll('section.window:not(.screen-only)')) {
      const kind = kindOf(original);
      counts[kind] = (counts[kind] ?? 0) + 1;
      const id = `${panel.id.replace('panel', 'box')}-${kind}-${counts[kind]}`;
      const node = plain(original);
      const heading = node.querySelector('h3');
      const short = heading.textContent;
      // Away from its tab, a box has to say which room it is for.
      const title = /^\d/.test(group) && kind !== 'notes' ? `${group}: ${short}` : short;
      heading.textContent = title;
      if (kind === 'notes') node.querySelector('textarea').replaceWith(written(original.querySelector('textarea').value));
      const flow = node.querySelector('.columns, .read, .stack, .written');
      add({ id, group, title, short, flow: flow?.children.length ? flow : null, whole: kind !== 'notes', size: SIZES[kind], ...(kind === 'enemy' && { credit }) }, node);
      const beside = original.closest('.pair');
      if (beside && beside === pair) rows.at(-1).push(id);
      else rows.push([id]);
      pair = beside;
    }
  }
  return { boxes, rows };
}
