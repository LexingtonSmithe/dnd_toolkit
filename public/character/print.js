// Lays out the character's boxes on sheets of A4, for the player to arrange before printing.
//
// Boxes sit in columns across the page and always move up as far as they can, so they never overlap.
// One that doesn't fit goes on to the next page. Features and spells are split between pages instead.
//
// print.css makes text the same size here as on paper, and the pages are then scaled up to fill the
// screen. Measurements are all in pixels before scaling, so what is shown is what gets printed.
import { el } from '../kit/kit.js';
import { pictureOf, stylesInUse } from '../kit/picture.js';

const PAPER = { width: 793, height: 1122, margin: 38 }; // A4 with a 10mm margin
const COLUMNS = 24;
const GAP = 11;
const HEIGHT = PAPER.height - PAPER.margin * 2;
const UNIT = (PAPER.width - PAPER.margin * 2 + GAP) / COLUMNS; // a column and the gap after it
const MOST_SCALE = 1.6;
const SNAP = 8; // how close a bottom edge has to be to another before it lines up with it
const SMALLEST_SPLIT = 90; // the least room worth starting a split box in

// Widths are in columns. `w` is where a box starts out and `min` is as narrow as its contents go.
// `h` gives boxes for writing or drawing in some room.
const SIZES = {
  'box-details': { w: 24, min: 15 },
  'box-abilities': { w: 3, min: 3 },
  'box-saving-throws': { w: 5, min: 5 },
  'box-skills': { w: 5, min: 5 },
  'box-combat': { w: 11, min: 7 },
  'box-other-stats': { w: 5, min: 5 },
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
  'box-weapons': 8,
  'box-spellcasting': 8,
  'box-spell-summary': 8,
  'box-spell-slots': 8,
  'box-proficiencies': 8,
  'box-notes': 8,
};
const FEATURES = { 'box-racial-traits': 0, 'box-background-features': 12, 'box-class-features': 0 };

const view = document.getElementById('print-view');
const list = document.getElementById('print-groups');
const pages = document.getElementById('print-pages');

let sheet;
let parked = null; // what was on the sheet, while its boxes are borrowed
let say;
let storageKey;
let prepares; // whether the character prepares spells
let onlyPrepared;
let boxes = new Map(); // everything that can be printed, by id
let items = []; // what will be printed: { id, page, x, y, w, h }
let scale = 1;
let slots = new Map(); // the elements on the pages, by id and part
let heights = new Map(); // measuring is slow, so each answer is kept
let drag = null;

// ---------- Collecting the boxes ----------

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

// `flow` is the element whose children can be split between pages, if there is one.
function addBox(group, id, title, node, { flow = null, size = SIZES[id] ?? { w: 12, min: 8 } } = {}) {
  node.id = id;
  boxes.set(id, { id, group, title, node, flow, units: flow ? [...flow.children] : null, size });
}

const titled = (title, ...children) => el('section', { className: 'window' }, el('h3', { textContent: title }), ...children);

function collectSpells(group, original) {
  const box = plain(original);
  for (const heading of box.querySelectorAll('h4')) {
    const cards = heading.nextElementSibling;
    for (const card of [...cards.children]) {
      if (card.dataset.known !== 'true' || (onlyPrepared && card.dataset.ready !== 'true')) card.remove();
    }
    if (!cards.children.length) continue;
    const level = heading.textContent;
    const title = level === 'Cantrips' ? level : `${level} spells`;
    const node = titled(title, cards);
    node.classList.add('spell-list');
    addBox(group, `box-cards-${level.toLowerCase().replace(' ', '-')}`, title, node, { flow: cards, size: SPELL_CARDS });
  }
}

function collectFeatures(group, original) {
  const box = plain(original);
  const flow = el('div', { className: 'flow' });
  // A feature stays with whatever was chosen for it.
  for (const part of [...box.children].slice(1)) {
    if (part.classList.contains('trait')) flow.append(el('div', {}));
    flow.lastChild.append(part);
  }
  box.append(flow);
  addBox(group, original.id, original.firstChild.textContent, box, { flow });
}

function collect(source) {
  boxes = new Map();
  heights = new Map();
  const details = plain(source.querySelector('header'));
  addBox('Core', 'box-details', 'Name and details', details);
  for (const panel of source.querySelectorAll('.panel:not(#panel-about)')) {
    const group = source.querySelector(`#${panel.getAttribute('aria-labelledby')}`).textContent;
    for (const original of panel.querySelectorAll('.abilities, section.window')) {
      if (original.id.startsWith('printed-')) continue;
      if (original.classList.contains('abilities')) {
        addBox(group, 'box-abilities', 'Ability scores', el('div', {}, plain(original)));
      } else if (original.classList.contains('spell-list')) collectSpells(group, original);
      else if (group === 'Features') collectFeatures(group, original);
      else {
        const title = original.id === 'box-spell-summary' ? 'Spell summary' : original.firstChild.textContent;
        addBox(group, original.id, title, plain(original));
      }
    }
  }
}

// ---------- Measuring ----------

const widthOf = (columns) => columns * UNIT - GAP;

// Builds a box, or the part of a split one from unit `start` up to `end`.
function build(box, start, end) {
  if (!box.units) return box.node.cloneNode(true);
  const units = box.units.slice(start, end);
  box.flow.replaceChildren(...units);
  const copy = box.node.cloneNode(true);
  if (start) {
    copy.removeAttribute('id');
    copy.querySelector('h3').textContent = `${box.title} (continued)`;
  }
  return copy;
}

function measure(id, w, start = 0, end = undefined) {
  const key = [id, w, start, end].join();
  if (!heights.has(key)) {
    const probe = el('div', { className: 'slot probe' }, build(boxes.get(id), start, end));
    probe.style.width = `${widthOf(w)}px`;
    view.append(probe);
    heights.set(key, Math.ceil(probe.getBoundingClientRect().height));
    probe.remove();
  }
  return heights.get(key);
}

// How far through a split box fits in the room there is.
function fitUnits(item, start, room) {
  let fits = start;
  let tooMany = boxes.get(item.id).units.length;
  while (tooMany - fits > 1) {
    const middle = Math.floor((fits + tooMany) / 2);
    if (measure(item.id, item.w, start, middle) <= room) fits = middle;
    else tooMany = middle;
  }
  return fits;
}

// ---------- Arranging ----------

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w;

// How far up the page something can go.
const topOf = (placed, spot) => Math.max(0, ...placed.filter((other) => overlaps(other, spot)).map((other) => other.y + other.h + GAP));

/**
 * Works out where everything goes. `ordered` is in order down each page.
 * Returns the parts of each page as `{ item, part, page, x, y, w, h, start, end }`.
 */
function arrange(ordered) {
  const parts = [];
  let carried = []; // what didn't fit on the page before
  let last = Math.max(0, ...ordered.map((item) => item.page));
  for (let page = 0; page <= last; page += 1) {
    const waiting = [...carried, ...ordered.filter((item) => item.page === page).map((item) => ({ item, part: 0, start: 0 }))];
    const placed = [];
    carried = [];
    for (const entry of waiting) {
      const { item, start, part } = entry;
      const { id, x, w } = item;
      const y = topOf(placed, item);
      const room = HEIGHT - y;
      const place = (h, end) => placed.push({ item, part, page, x, y, w, h, start, end });
      const { units } = boxes.get(id);
      const natural = measure(id, w, start);
      if (natural <= room) {
        // Stretched boxes give up the extra before they move to another page.
        place(Math.max(natural, Math.min(item.h ?? 0, room)));
        continue;
      }
      let end = units && (y === 0 || room >= SMALLEST_SPLIT) ? fitUnits(item, start, room) : start;
      if (y === 0 && end === start) end = start + 1; // too big for any page, so it has to go somewhere
      if (units && end > start) {
        place(Math.min(measure(id, w, start, end), room), end);
        if (end < units.length) carried.push({ item, part: part + 1, start: end });
      } else if (y === 0) place(room);
      else carried.push(entry);
    }
    parts.push(...placed);
    if (carried.length) last = Math.max(last, page + 1);
  }
  return parts;
}

const inOrder = (these) => [...these].sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);

// Keeps an arrangement, and closes up any pages left empty.
function settle(parts) {
  const used = [...new Set(parts.map((part) => part.page))].sort((a, b) => a - b);
  items = parts.filter((entry) => entry.part === 0).map(({ item, page, y }) => ({ ...item, page: used.indexOf(page), y }));
}

function commit(ordered = inOrder(items)) {
  settle(arrange(ordered));
  draw(arrange(inOrder(items)));
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ seen: [...new Set([...seen, ...boxes.keys()])], items }));
  } catch {
    // Storage is blocked, so the layout lasts until the page is left.
  }
}

// Puts an item among the others on a page, above the first one whose middle is below `y`.
function insert(others, item, y) {
  const ordered = inOrder(others);
  const middle = (other) => other.y + (partHeights.get(other.id) ?? 0) / 2;
  const next = ordered.findIndex((other) => other.page === item.page && overlaps(other, item) && middle(other) > y);
  if (next < 0) return [...ordered, item];
  return [...ordered.slice(0, next), item, ...ordered.slice(next)];
}

const newItem = (id) => {
  const { w, h } = boxes.get(id).size;
  return { id, page: 0, x: 0, y: 0, w, ...(h && { h }) };
};

// The highest space with room on the earliest page, or else a new page.
function findSpace(item) {
  const parts = arrange(inOrder(items));
  const last = Math.max(-1, ...parts.map((part) => part.page));
  const natural = Math.max(measure(item.id, item.w), item.h ?? 0);
  for (let page = 0; page <= last; page += 1) {
    const placed = parts.filter((part) => part.page === page);
    const spots = Array.from({ length: COLUMNS - item.w + 1 }, (_, x) => ({ page, x, y: topOf(placed, { x, w: item.w }) }))
      .filter(({ y }) => y + natural <= HEIGHT);
    if (spots.length) return spots.reduce((best, spot) => (spot.y < best.y ? spot : best));
  }
  return { page: last + 1, x: 0, y: 0 };
}

// ---------- The starting layout ----------

let seen = [];

function defaults() {
  const starting = (columns, from) => Object.entries(columns).filter(([id]) => boxes.has(id))
    .map(([id, x], i) => ({ ...newItem(id), x, y: from + i }));
  settle(arrange(starting(CORE, 0)));
  const find = (id) => items.find((item) => item.id === id);
  const height = (id) => measure(id, find(id).w);
  const bottom = (id) => find(id).y + height(id);
  // Boxes side by side end level with each other, and Notes takes up what is left beside the skills,
  // or under them if the spells go further down.
  const tallest = Math.max(height('box-combat'), height('box-other-stats'));
  find('box-combat').h = tallest;
  find('box-other-stats').h = tallest;
  find('box-abilities').h = bottom('box-skills') - find('box-abilities').y;
  settle(arrange(inOrder(items)));
  const notes = find('box-notes');
  const space = notes.y - GAP - bottom('box-skills') - GAP;
  if (space >= notes.h) Object.assign(notes, { x: 0, y: bottom('box-skills') + GAP, w: CORE['box-notes'], h: space });
  else notes.h = Math.max(notes.h, bottom('box-skills') - notes.y);
  settle(arrange([...inOrder(items), ...starting(FEATURES, HEIGHT)]));
}

function restore() {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    // Nothing usable is saved.
  }
  if (!saved) {
    seen = [];
    defaults();
    return;
  }
  seen = saved.seen;
  items = saved.items.filter((item) => boxes.has(item.id));
  // The character may have gained something since, such as spells from a new level.
  for (const id of Object.keys({ ...CORE, ...FEATURES })) {
    if (boxes.has(id) && !seen.includes(id)) add(id);
  }
}

// ---------- Drawing ----------

let drawn = []; // every part as it was last drawn
let partHeights = new Map(); // how tall the first part of each box is

function paper(number) {
  const page = el('div', { className: 'paper' });
  return el('div', { className: 'page', role: 'group', 'aria-label': `Page ${number}` }, page);
}

function slot(id, part) {
  const { title } = boxes.get(id);
  const element = el('div', { className: 'slot' });
  element.dataset.id = id;
  element.dataset.part = part;
  element.append(el('span', { className: 'resize', title: 'Resize', 'aria-hidden': 'true' }));
  if (part) return element;
  element.tabIndex = 0;
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', title);
  const remove = el('button', { type: 'button', className: 'remove', textContent: 'X', title: 'Remove', 'aria-label': `Remove ${title}` });
  remove.addEventListener('click', () => toggle(id, false));
  element.append(el('div', { className: 'tools' },
    el('span', { className: 'grip', textContent: '=', title: 'Move', 'aria-hidden': 'true' }), remove));
  return element;
}

// Boxes with a table that the player can add to by hand.
const WRITE_IN = ['box-weapons', 'box-spell-summary'];

// Fills whatever room is left under a table with blank rows, in the same columns.
function addLines(element) {
  const box = element.querySelector('.content > *');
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

function draw(parts) {
  const count = Math.max(1, ...parts.map((part) => part.page + 1), drag?.pages ?? 0);
  while (pages.querySelectorAll('.page:not(.new-page)').length > count) pages.querySelector('.page:nth-last-child(2)').remove();
  while (pages.children.length <= count) pages.lastChild.before(paper(pages.children.length));
  pages.classList.toggle('empty', !parts.length);

  drawn = parts;
  const unused = new Set(slots.keys());
  partHeights = new Map();
  for (const { item, part, page, x, y, w, h, start, end } of parts) {
    const key = `${item.id} ${part}`;
    unused.delete(key);
    if (!slots.has(key)) slots.set(key, slot(item.id, part));
    const element = slots.get(key);
    const content = `${start} ${end}`;
    if (element.dataset.content !== content) {
      element.querySelector(':scope > .content')?.remove();
      element.prepend(el('div', { className: 'content' }, build(boxes.get(item.id), start, end)));
      element.dataset.content = content;
    }
    if (!part) partHeights.set(item.id, h);
    Object.assign(element.style, {
      left: `${PAPER.margin + x * UNIT}px`, top: `${PAPER.margin + y}px`, width: `${widthOf(w)}px`, height: `${h}px`,
    });
    // The first part of a split box sets its width, and the last its height too.
    element.querySelector('.resize').hidden = part > 0 && lastPart(item.id).part !== part;
    element.classList.toggle('moving', drag?.item.id === item.id);
    const onto = pages.children[page].firstChild;
    if (element.parentNode !== onto) onto.append(element);
    const size = `${w} ${h}`;
    if (WRITE_IN.includes(item.id) && element.dataset.size !== size) {
      addLines(element);
      element.dataset.size = size;
    }
  }
  for (const key of unused) {
    slots.get(key).remove();
    slots.delete(key);
  }
  for (const input of list.querySelectorAll('input[data-id]')) input.checked = items.some((item) => item.id === input.dataset.id);
}

function fitScreen() {
  if (!parked) return;
  scale = Math.min(MOST_SCALE, Math.max(0.3, pages.clientWidth / PAPER.width));
  pages.style.setProperty('--scale', scale);
}

function drawList() {
  const groups = new Map();
  for (const box of boxes.values()) groups.set(box.group, [...(groups.get(box.group) ?? []), box]);
  const check = (text, checked, onChange) => {
    const input = el('input', { type: 'checkbox', checked });
    input.addEventListener('change', () => onChange(input.checked));
    return [input, el('label', { className: 'check' }, input, ` ${text}`)];
  };
  list.replaceChildren(...[...groups].map(([group, members]) => el('fieldset', {},
    el('legend', { textContent: group }),
    group === 'Spells' && prepares ? check('Only prepared spells', onlyPrepared, setOnlyPrepared)[1] : '',
    ...members.map(({ id, title }) => {
      const [input, label] = check(title, false, (checked) => toggle(id, checked));
      input.dataset.id = id;
      label.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && !input.checked) startDrag(event, newItem(id), { fromList: true });
      });
      return label;
    }))));
}

// ---------- Changing the layout ----------

function add(id) {
  const item = newItem(id);
  Object.assign(item, findSpace(item));
  settle(arrange(inOrder([...items, item])));
}

function toggle(id, on) {
  const { title } = boxes.get(id);
  if (on) {
    add(id);
    commit();
    slots.get(`${id} 0`).scrollIntoView({ block: 'nearest' });
  } else {
    const hadFocus = slots.get(`${id} 0`)?.contains(document.activeElement);
    items = items.filter((item) => item.id !== id);
    commit();
    if (hadFocus) list.querySelector(`[data-id="${id}"]`).focus({ preventScroll: true });
  }
  say(on ? `Added ${title} to page ${items.find((item) => item.id === id).page + 1}.` : `Removed ${title}.`);
}

function setOnlyPrepared(on) {
  onlyPrepared = on;
  collect(el('div', {}, ...parked.map((node) => node.cloneNode(true))));
  slots.forEach((element) => element.remove());
  slots = new Map();
  items = items.filter((item) => boxes.has(item.id));
  drawList();
  commit();
  say(on ? 'Leaving out spells that aren’t prepared.' : 'Including every known spell.');
  list.querySelector('input:not([data-id])').focus({ preventScroll: true });
}

function reset() {
  defaults();
  commit();
  say('Layout put back to how it started.');
}

const limit = (value, least, most) => Math.max(least, Math.min(most, value));

const lastPart = (id) => drawn.findLast((part) => part.item.id === id);

// `h` is how tall the last part of the box should be, for a box split between pages.
function resized(item, w, h) {
  const { start, y } = lastPart(item.id);
  const width = limit(w, boxes.get(item.id).size.min, COLUMNS - item.x);
  const natural = measure(item.id, width, start);
  const height = limit(h, natural, Math.max(natural, HEIGHT - y));
  // Without a height of its own, a box follows its contents.
  const { h: old, ...rest } = item;
  return { ...rest, w: width, ...(height > natural && { h: height }) };
}

const swap = (item) => inOrder(items.map((other) => (other.id === item.id ? item : other)));

// ---------- Lining up ----------

// Widths go by whole columns, so right edges line up by themselves. Heights can be anything, so
// a bottom edge that is nearly level with one beside it is moved to match.
function snapHeight(item, w, h) {
  const { page, y } = drag.part;
  const bottoms = drag.parts
    .filter((other) => other.item.id !== item.id && other.page === page && !overlaps(other, { x: item.x, w }))
    .map((other) => other.y + other.h - y);
  const nearest = bottoms.reduce((best, bottom) => (Math.abs(bottom - h) < Math.abs(best - h) ? bottom : best), Infinity);
  return Math.abs(nearest - h) <= SNAP ? nearest : h;
}

function clearGuides() {
  for (const guide of pages.querySelectorAll('.guide')) guide.remove();
}

// A line across the page along each edge being resized that is level with another box's.
function drawGuides(parts, id) {
  clearGuides();
  const own = parts.filter((part) => part.item.id === id);
  const mine = drag.part.last ? own.at(-1) : own[0];
  const others = parts.filter((part) => part.page === mine.page && part.item.id !== id);
  const right = mine.x + mine.w;
  const bottom = mine.y + mine.h;
  const onto = pages.children[mine.page].firstChild;
  const line = (direction, side, at) => {
    const guide = el('div', { className: `guide ${direction}` });
    guide.style[side] = `${PAPER.margin + at}px`;
    onto.append(guide);
  };
  if (others.some((other) => other.x + other.w === right)) line('down', 'left', widthOf(right));
  if (others.some((other) => Math.abs(other.y + other.h - bottom) < 1)) line('across', 'top', bottom);
}

// ---------- Dragging ----------

// Which page the pointer is over, and where on it. Below the last page counts as a new one.
function locate({ clientX, clientY }) {
  const all = [...pages.children];
  let page = all.findIndex((element) => element.getBoundingClientRect().bottom + 12 >= clientY);
  if (page < 0) page = all.length - 1;
  const box = all[page].getBoundingClientRect();
  return { page, x: (clientX - box.left) / scale - PAPER.margin, y: (clientY - box.top) / scale - PAPER.margin };
}

function startDrag(event, item, { resizing = false, fromList = false, part = null } = {}) {
  const at = locate(event);
  drag = {
    item,
    resizing,
    fromList,
    others: items.filter((other) => other.id !== item.id),
    before: items,
    parts: drawn,
    part,
    pages: pages.children.length - 1,
    from: { x: event.clientX, y: event.clientY },
    grab: fromList ? { x: 20, y: 8 } : { x: at.x - item.x * UNIT, y: at.y - item.y },
    height: part?.h ?? partHeights.get(item.id) ?? measure(item.id, item.w),
    moved: false,
    ordered: null,
    last: event,
  };
  window.addEventListener('pointermove', moveDrag);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', cancelDrag);
}

function moveDrag(event) {
  drag.last = event;
  if (!drag.moved) {
    if (Math.hypot(event.clientX - drag.from.x, event.clientY - drag.from.y) < 5) return;
    drag.moved = true;
    document.documentElement.classList.add('dragging');
    if (!drag.resizing) {
      drag.ghost = el('div', { className: 'ghost' });
      drag.ghost.style.width = `${widthOf(drag.item.w) * scale}px`;
      drag.ghost.style.height = `${drag.height * scale}px`;
      view.append(drag.ghost);
    }
    requestAnimationFrame(scrollDrag);
  }
  updateDrag();
}

function updateDrag() {
  const { item, last, grab, ghost } = drag;
  const at = locate(last);
  let ordered;
  let key;
  if (drag.resizing) {
    const dx = (last.clientX + window.scrollX - drag.from.x) / scale;
    const dy = (last.clientY + window.scrollY - drag.from.y) / scale;
    const w = limit(item.w + Math.round(dx / UNIT), boxes.get(item.id).size.min, COLUMNS - item.x);
    const changed = resized(item, w, drag.part.last ? snapHeight(item, w, drag.height + dy) : item.h ?? 0);
    ordered = swap(changed);
    key = `${changed.w} ${changed.h}`;
  } else {
    ghost.style.transform = `translate(${last.clientX - grab.x * scale}px, ${last.clientY - grab.y * scale}px)`;
    // Off to the side of the pages, something from the list isn't added.
    const outside = drag.fromList && last.clientX < pages.getBoundingClientRect().left;
    const moved = { ...item, page: at.page, x: limit(Math.round((at.x - grab.x) / UNIT), 0, COLUMNS - item.w) };
    ordered = outside ? null : insert(drag.others, moved, at.y);
    key = outside ? 'outside' : `${moved.page} ${moved.x} ${ordered.indexOf(moved)}`;
  }
  if (key === drag.key) return;
  // Only the starting positions are compared with the pointer, so boxes don't jump back and forth.
  const kept = partHeights;
  drag.key = key;
  drag.ordered = ordered;
  const parts = arrange(ordered ?? inOrder(drag.others));
  draw(parts);
  if (drag.resizing) drawGuides(parts, item.id);
  partHeights = kept;
}

// Scrolls while the pointer is near the top or bottom of the window.
function scrollDrag(now) {
  if (!drag) return;
  const frames = Math.min(6, (now - (drag.scrolled ?? now)) / 16); // the same speed on any screen
  drag.scrolled = now;
  const edge = 90;
  const top = document.querySelector('.menu').offsetHeight;
  const { clientY } = drag.last;
  const speed = clientY > window.innerHeight - edge ? clientY - (window.innerHeight - edge)
    : clientY < top + edge / 2 ? clientY - (top + edge / 2) : 0;
  if (speed) {
    const before = window.scrollY;
    window.scrollBy(0, limit(speed / 4, -20, 20) * frames);
    if (window.scrollY !== before) updateDrag();
  }
  requestAnimationFrame(scrollDrag);
}

function stopDrag() {
  window.removeEventListener('pointermove', moveDrag);
  window.removeEventListener('pointerup', endDrag);
  window.removeEventListener('pointercancel', cancelDrag);
  document.documentElement.classList.remove('dragging');
  const finished = drag;
  drag.ghost?.remove();
  clearGuides();
  drag = null;
  return finished;
}

function endDrag() {
  const { moved, ordered, item, resizing } = stopDrag();
  if (!moved || !ordered) {
    if (moved) commit();
    return;
  }
  commit(ordered);
  const { title } = boxes.get(item.id);
  say(resizing ? `Resized ${title}.` : `Moved ${title} to page ${items.find((other) => other.id === item.id).page + 1}.`);
}

function cancelDrag() {
  items = stopDrag().before;
  commit();
}

pages.addEventListener('pointerdown', (event) => {
  const element = event.target.closest('.slot');
  if (!element || event.button || event.target.closest('button')) return;
  const resizing = event.target.matches('.resize');
  // A finger anywhere else on a box scrolls the page.
  if (event.pointerType === 'touch' && !resizing && !event.target.matches('.grip')) return;
  const item = items.find((other) => other.id === element.dataset.id);
  const index = Number(element.dataset.part);
  // The rest of a split box moves with its first part.
  if (index && !resizing) return;
  event.preventDefault();
  element.focus({ preventScroll: true });
  const part = drawn.find((other) => other.item.id === item.id && other.part === index);
  startDrag(event, item, { resizing, part: { ...part, last: lastPart(item.id).part === index } });
  if (resizing) {
    drag.from.x += window.scrollX;
    drag.from.y += window.scrollY;
  }
});

// The same with the keyboard.
pages.addEventListener('keydown', (event) => {
  if (drag || !event.target.matches('.slot') || event.ctrlKey || event.metaKey || event.altKey) return;
  const item = items.find((other) => other.id === event.target.dataset.id);
  const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [0, 0];
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault();
    toggle(item.id, false);
    return;
  }
  if (!dx && !dy) return;
  event.preventDefault();
  if (event.shiftKey) {
    commit(swap(resized(item, item.w + dx, dy ? lastPart(item.id).h + dy * GAP : item.h ?? 0)));
  } else if (dx) {
    commit(swap({ ...item, x: limit(item.x + dx, 0, COLUMNS - item.w) }));
  } else {
    const others = items.filter((other) => other.id !== item.id);
    const near = inOrder(others).filter((other) => other.page === item.page && overlaps(other, item) && Math.sign(other.y - item.y) === dy);
    const next = dy > 0 ? near[0] : near.at(-1);
    if (next) commit(insert(others, item, next.y + partHeights.get(next.id) / 2 - (dy > 0 ? 0 : 1)));
    else if (item.page + dy >= 0) commit(insert(others, { ...item, page: item.page + dy }, dy > 0 ? -1 : Infinity));
  }
  const element = slots.get(`${item.id} 0`);
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'nearest' });
});

window.addEventListener('keydown', (event) => {
  if (drag && event.key === 'Escape') cancelDrag();
});
window.addEventListener('resize', fitScreen);

document.getElementById('print-reset').addEventListener('click', reset);
document.getElementById('print-now').addEventListener('click', () => {
  if (items.length) window.print();
  else say('There is nothing to print. Tick something in the list first.');
});

// The style of the boxes' borders is kept for every character, like the choice of dark or light mode.
const BORDERS_KEY = 'print-borders-character'; // kept in another format than kit/print.js does
const borders = document.getElementById('print-borders');

function setBorders() {
  view.dataset.borders = borders.value;
  heights = new Map(); // the lines inside Equipped change width
}

borders.addEventListener('change', () => {
  setBorders();
  commit();
  say(`Borders: ${borders.selectedOptions[0].textContent.toLowerCase()}.`);
  try {
    localStorage.setItem(BORDERS_KEY, borders.value);
  } catch {
    // Storage is blocked, so the choice lasts until the page is closed.
  }
});

try {
  const saved = localStorage.getItem(BORDERS_KEY);
  if ([...borders.options].some((option) => option.value === saved)) borders.value = saved;
} catch {
  // Storage is blocked, so start with double.
}
setBorders();

// ---------- Opening and closing ----------

function setStyles(printing) {
  document.getElementById('sheet-styles').media = printing ? 'not all' : 'all';
  document.getElementById('print-styles').media = printing ? 'all' : 'not all';
  document.querySelector('.layout').hidden = printing;
  document.getElementById('sheet-commands').hidden = printing;
  document.getElementById('print-commands').hidden = !printing;
  view.hidden = !printing;
}

export const isPrinting = () => parked !== null;

// Text can only be measured once the styles and font are in.
export async function ready() {
  if (document.readyState !== 'complete') await new Promise((resolve) => { window.addEventListener('load', resolve, { once: true }); });
  await document.fonts.load('600 12px "Handjet"').catch(() => {});
}

export async function openPrint(options) {
  begin(options);
  const mine = parked;
  await ready();
  if (parked !== mine) return; // closed while waiting
  fitScreen();
  restore();
  commit();
  say('Arrange the pages, then print.');
}

/**
 * Everything that openPrint would offer, in the starting layout, as one PNG. A layout that was changed is left as it is.
 * The sheet is back by the time this returns its promise, before the screen is next drawn.
 */
export async function printPicture(options) {
  const [focused, x, y] = [document.activeElement, window.scrollX, window.scrollY];
  let papers;
  let styles;
  try {
    begin(options);
    defaults();
    for (const id of boxes.keys()) if (!items.some((item) => item.id === id)) add(id);
    draw(arrange(inOrder(items)));
    papers = [...pages.querySelectorAll('.paper')].map((page) => page.cloneNode(true));
    styles = stylesInUse();
  } finally {
    closePrint();
    window.scrollTo(x, y);
    focused?.focus({ preventScroll: true });
  }
  return pictureOf(papers, { styles, borders: borders.value });
}

function begin(options) {
  ({ sheet, prepares, onlyPrepared, say } = options);
  storageKey = `print-layout:${options.seed}`;
  collect(sheet);
  // Taken off the page meanwhile, so that no id is there twice.
  parked = [...sheet.childNodes];
  sheet.replaceChildren();
  setStyles(true);
  slots = new Map();
  pages.replaceChildren(el('div', { className: 'page new-page' }, el('p', { textContent: 'Drag a box here to start a new page' })));
  drawList();
  window.scrollTo(0, 0);
}

export function closePrint() {
  if (!parked) return;
  if (drag) stopDrag();
  sheet.replaceChildren(...parked);
  parked = null;
  pages.replaceChildren();
  list.replaceChildren();
  setStyles(false);
  window.scrollTo(0, 0);
}
