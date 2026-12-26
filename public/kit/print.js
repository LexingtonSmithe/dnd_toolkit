// Lays out boxes on sheets of A4, to arrange before printing.
// Nothing here knows what is being printed: the app gives the boxes, and which of them start side by side.
//
// Boxes sit in columns across the page and always move up as far as they can, so they never overlap.
// One that doesn't fit goes on to the next page. A box with a `flow` is split between pages instead.
//
// print.css makes text the same size here as on paper, and the pages are then scaled up to fill the
// screen. Measurements are all in pixels before scaling, so what is shown is what gets printed.
import { el, recall, say, store } from './kit.js';
import { pictureOf, stylesInUse } from './picture.js';

const PAPER = { width: 793, height: 1122, margin: 38 }; // A4 with a 10mm margin
const COLUMNS = 24;
const GAP = 11;
const HEIGHT = PAPER.height - PAPER.margin * 2;
const UNIT = (PAPER.width - PAPER.margin * 2 + GAP) / COLUMNS; // a column and the gap after it
const MOST_SCALE = 1.6;
const SNAP = 8; // how close a bottom edge has to be to another before it lines up with it
const SMALLEST_SPLIT = 90; // the least room worth starting a split box in

const view = document.getElementById('print-view');
const list = document.getElementById('print-groups');
const pages = document.getElementById('print-pages');

let printing = false;
let storageKey;
let rows = []; // the ids that start side by side, from the top of the page down
let start; // lays out the boxes at first, instead of `rows`
let filter; // a tick box that changes what can be printed
let boxes = new Map(); // everything that can be printed, by id
let items = []; // what will be printed: { id, page, x, y, w, h, auto }, where `auto` is for a height that nobody chose
let scale = 1;
let slots = new Map(); // the elements on the pages, by id and part
let heights = new Map(); // measuring is slow, so each answer is kept
let drag = null;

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
    copy.classList.add('continued');
    copy.querySelector('h3').textContent += ' (continued)';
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
      const { units, whole } = boxes.get(id);
      const natural = measure(id, w, start);
      if (natural <= room) {
        // Stretched boxes give up the extra before they move to another page.
        place(Math.max(natural, Math.min(item.h ?? 0, room)));
        continue;
      }
      const canSplit = units && (y === 0 || (room >= SMALLEST_SPLIT && !(whole && natural <= HEIGHT)));
      let end = canSplit ? fitUnits(item, start, room) : start;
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

function commit(ordered = inOrder(items), { keep = true } = {}) {
  settle(arrange(ordered));
  draw(arrange(inOrder(items)));
  if (!keep) return;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ items, seen: [...boxes.keys()] }));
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
  return { id, page: 0, x: 0, y: 0, w, ...(h && { h }), auto: true };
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

/** Gives boxes that are side by side the same height, and keeps them on the same page. */
function level() {
  const together = rows.map((row) => items.filter((item) => item.auto && row.includes(item.id)))
    .filter((mine) => mine.length > 1 && mine.every(({ page, y }) => page === mine[0].page && y === mine[0].y))
    .map((mine) => mine.map(({ id }) => id));
  items = items.map(({ h, ...item }) => ({ ...item, ...(item.auto ? boxes.get(item.id).size.h && { h: boxes.get(item.id).size.h } : h && { h }) }));
  settle(arrange(inOrder(items)));
  for (const row of together) {
    const mine = () => items.filter(({ id }) => row.includes(id));
    const page = Math.max(...mine().map((item) => item.page));
    if (mine().some((item) => item.page !== page)) {
      for (const item of mine()) Object.assign(item, { page, y: 0 });
      settle(arrange(inOrder(items)));
    }
    const tallest = Math.max(...mine().map((item) => Math.max(measure(item.id, item.w), item.h ?? 0)));
    for (const item of mine()) item.h = tallest;
    settle(arrange(inOrder(items)));
  }
}

/** What a `start` has to work with. Each item can be changed, and `settle` then moves everything up around it. */
const LAYOUT = {
  gap: GAP,
  item: (id) => items.find((item) => item.id === id),
  height: (id) => measure(id, LAYOUT.item(id).w),
  /** Adds the boxes there are, under everything else, from { id: first column }. */
  place(columns) {
    const added = Object.entries(columns).filter(([id]) => boxes.has(id)).map(([id, x], i) => ({ ...newItem(id), x, y: HEIGHT + i }));
    settle(arrange([...inOrder(items), ...added]));
  },
  settle: () => settle(arrange(inOrder(items))),
};

/** Everything in order: once a row goes on to the next page, so does whatever comes after it. */
function defaults() {
  items = [];
  if (start) {
    start(LAYOUT);
    return;
  }
  let page = 0;
  rows.forEach((row, y) => {
    const ids = row.filter((id) => boxes.has(id));
    const at = (onto) => {
      let x = 0;
      return ids.map((id) => {
        const item = { ...newItem(id), page: onto, x, y };
        x += item.w;
        return item;
      });
    };
    const pagesOf = (parts) => parts.filter((part) => ids.includes(part.item.id));
    const starts = pagesOf(arrange([...items, ...at(page)])).filter(({ part }) => part === 0);
    items = [...items, ...at(Math.max(page + (y && ids.some((id) => boxes.get(id).size.apart) ? 1 : 0), ...starts.map((part) => part.page)))];
    page = Math.max(page, ...pagesOf(arrange(items)).map((part) => part.page));
  });
  level();
}

function restore() {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    // Nothing usable is saved.
  }
  if (!saved?.items) {
    defaults();
    return;
  }
  items = saved.items.filter((item) => boxes.has(item.id));
  // There may be more to print since, such as after a change on the sheet.
  for (const id of rows.flat()) if (boxes.has(id) && !saved.seen.includes(id)) add(id);
  if (!start) level();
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
    const { fill } = boxes.get(item.id);
    const size = `${w} ${h}`;
    if (fill && element.dataset.size !== size) {
      fill(element.querySelector('.content > *'));
      element.dataset.size = size;
    }
  }
  for (const key of unused) {
    slots.get(key).remove();
    slots.delete(key);
  }
  [...pages.querySelectorAll('.paper')].forEach((onto, page) => {
    onto.querySelector('.credit')?.remove();
    const credits = new Set(parts.filter((part) => part.page === page).map((part) => boxes.get(part.item.id).credit).filter(Boolean));
    if (credits.size) onto.append(el('p', { className: 'credit', textContent: [...credits].join(' ') }));
  });
  for (const input of list.querySelectorAll('input[data-id]')) input.checked = items.some((item) => item.id === input.dataset.id);
}

function fitScreen() {
  if (!printing) return;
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
    group === filter?.group ? check(filter.label, filter.on, setFilter)[1] : null,
    ...members.map(({ id, title, short = title }) => {
      const [input, label] = check(short, false, (checked) => toggle(id, checked));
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

function setFilter(on) {
  const changed = filter.change(on);
  filter.on = on;
  setBoxes(changed.boxes);
  slots.forEach((element) => element.remove());
  slots = new Map();
  items = items.filter((item) => boxes.has(item.id));
  drawList();
  commit();
  say(changed.message);
  list.querySelector('input:not([data-id])').focus({ preventScroll: true });
}

function reset() {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // Storage is blocked, so there is nothing to forget.
  }
  defaults();
  commit(undefined, { keep: false });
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
  const { h: _old, auto: _auto, ...rest } = item;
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
    if (moved) commit(undefined, { keep: false });
    return;
  }
  commit(ordered);
  const { title } = boxes.get(item.id);
  say(resizing ? `Resized ${title}.` : `Moved ${title} to page ${items.find((other) => other.id === item.id).page + 1}.`);
}

function cancelDrag() {
  items = stopDrag().before;
  commit(undefined, { keep: false });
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

// The style of the boxes' borders is kept for everything, like the choice of dark or light mode.
const BORDERS_KEY = 'print-borders';
const borders = document.getElementById('print-borders');

function setBorders() {
  view.dataset.borders = borders.value;
  heights = new Map();
}

borders.addEventListener('change', () => {
  setBorders();
  commit(undefined, { keep: false });
  say(`Borders: ${borders.selectedOptions[0].textContent.toLowerCase()}.`);
  store(BORDERS_KEY, JSON.stringify(borders.value));
});

const savedBorders = recall(BORDERS_KEY);
if ([...borders.options].some((option) => option.value === savedBorders)) borders.value = savedBorders;
setBorders();

// ---------- Opening and closing ----------

// Stylesheets are marked with the view that they are for, if they aren't for both.
function setView(print) {
  printing = print;
  for (const link of document.querySelectorAll('link[data-view]')) link.media = (link.dataset.view === 'print') === print ? 'all' : 'not all';
  document.querySelector('.layout').hidden = print;
  document.getElementById('sheet-commands').hidden = print;
  document.getElementById('print-commands').hidden = !print;
  view.hidden = !print;
}

export const isPrinting = () => printing;

// Text can only be measured once the styles and font are in.
async function ready() {
  if (document.readyState !== 'complete') await new Promise((resolve) => { window.addEventListener('load', resolve, { once: true }); });
  await document.fonts.load('600 12px "Handjet"').catch(() => {});
}

/**
 * `boxes` are `{ id, group, title, node, size: { w, min, h }, short, flow, whole, credit }`. Widths are in columns, of which there are 24: `w` is where
 * a box starts out and `min` is as narrow as its contents go. `h` gives a box for writing in some room.
 * With `apart` in its size, a box starts on a new page.
 * `short` is a shorter title for the list, where the group is already named.
 * `flow` is the element in `node` whose children can be split between pages, if there is one.
 * With `whole` it is only split if it is longer than a page.
 * `credit` is small print for the foot of any page with that box.
 * `fill`, given the box as drawn, is called whenever its size changes, to use up the room.
 * `rows` are the ids of those that start on the page. The layout is kept under `key` until the tab is closed, once it is changed.
 * `start`, if rows aren't enough, is given LAYOUT to place them with. `rows` then only says which boxes start on the page.
 * `filter` is a tick box at the top of a group, as { group, label, on, change }. `change` is given whether it is on, and gives
 * the new { boxes, message }.
 */
export async function openPrint(options) {
  begin(options);
  const mine = boxes;
  await ready();
  if (!printing || boxes !== mine) return; // closed while waiting
  fitScreen();
  restore();
  commit(undefined, { keep: false });
  say('Arrange the pages, then print.');
}

/** Everything that openPrint would offer, in the starting layout, as one PNG. A layout that was changed is left as it is. */
export async function printPicture(options) {
  await ready();
  // All in one go, so the sheet is back before the screen is next drawn.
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

function setBoxes(them) {
  heights = new Map();
  boxes = new Map(them.map((box) => {
    box.node.id = box.id;
    return [box.id, { ...box, units: box.flow ? [...box.flow.children] : null }];
  }));
}

function begin(options) {
  setBoxes(options.boxes);
  ({ rows, start, key: storageKey } = options);
  filter = options.filter && { ...options.filter };
  setView(true);
  fitScreen(); // before there is a page, as a phone would stay zoomed out to a wide one
  slots = new Map();
  pages.replaceChildren(el('div', { className: 'page new-page' }, el('p', { textContent: 'Drag a box here to start a new page' })));
  drawList();
  window.scrollTo(0, 0);
}

export function closePrint() {
  if (!printing) return;
  if (drag) stopDrag();
  pages.replaceChildren();
  list.replaceChildren();
  setView(false);
  window.scrollTo(0, 0);
}
