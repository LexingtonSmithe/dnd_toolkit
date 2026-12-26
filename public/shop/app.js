// The page draws what the generator makes. The rules are all in shops/.
import {
  bracketButton, copyLink, createSaved, el, lockRow, recall, saveFile, savePicture, say, section, setupMenu, setupShortcuts, store, titleField,
} from '../kit/kit.js';
import { rich } from '../kit/dice.js';
import { magic, mundane, trade } from '../kit/items/items.js';
import { SOURCE } from '../kit/items/prices.js';
import { closePrint, isPrinting, openPrint, printPicture } from '../kit/print.js';
import { ATTRIBUTION } from '../npc/statblocks.js';
import { printBoxes, rowsFor } from './layout.js';
import { toMarkdown } from './markdown.js';
import { factsOf, keeperLines, priceOf, summary, textOf, TEXTS, WINDOWS } from './sheet.js';
import { CHOICES, ParamError, parseShop, SCHEMA } from './shops/params.js';
import { menu, readToken, rollShop, tokenFor } from './shops/shop.js';

const NOTES_KEY = 'shop-notes';
const SHORTCUTS = { g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' };
const PRINT_SHORTCUTS = { b: 'print-back', r: 'print-reset', p: 'print-now' };
const PRINT_HASH = '#print';
const CREDITS = [`Prices of magic items are from ${SOURCE}.`, ATTRIBUTION];
const WINDOW_IDS = { 'How it does business': 'business', 'What is going on': 'going-on' };

const sheet = document.getElementById('sheet');
let shop; // what is on screen
let raw; // its text before {{they}} and {{last}} are filled in, so that what is locked still follows the shopkeeper
let kept = {}; // what is locked or typed in: the id of a choice, or text
let keep = []; // the stock that is locked
let out = []; // the stock that was swapped for something else
let rerolls = {}; // how many times each part has been rolled again

// ---------- What is kept ----------

function readKept(seed) {
  const pairs = Object.entries(rerolls).map((pair) => pair.join(':')).join(',');
  return Object.fromEntries(Object.entries({ seed, ...kept, keep: keep.join(','), out: out.join(','), rerolls: pairs }).filter(([, value]) => value));
}

function setKept({ seed: _seed, rerolls: again = '', keep: locked = '', out: swapped = '', ...rest }) {
  const list = (text) => text.split(',').filter(Boolean);
  kept = Object.fromEntries(Object.entries(rest).filter(([, value]) => value && value !== 'random'));
  keep = list(locked);
  out = list(swapped);
  rerolls = Object.fromEntries(list(again).map((part) => part.split(':')).map(([part, count]) => [part, Number(count)]));
}

// ---------- Showing a shop ----------

const make = (query) => rollShop(parseShop(query));
function draw(result) {
  ({ shop, raw } = result);
  render();
}

/** The address always describes what is on screen, so it can be shared. Returns false if the options don't work. */
function show(query, { message, replace = false, focus } = {}) {
  try {
    if (!saved.show(query, draw)) draw(make(query));
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    say(`Not valid: ${Object.keys(error.fields).map((name) => (SCHEMA[name]?.label ?? name).toLowerCase()).join(', ')}.`);
    return false;
  }
  const url = `?${new URLSearchParams({ ...query, seed: shop.seed })}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
  say(typeof message === 'function' ? message() : message ?? '');
  if (focus) sheet.querySelector(typeof focus === 'function' ? focus() : focus)?.focus();
  return true;
}
const update = (message, focus) => show(readKept(shop.seed), { message, focus });
const welcome = () => `Welcome to ${shop.name}.`;

/** The address may also be for the print layout. */
function openAddress() {
  const printing = location.hash === PRINT_HASH;
  closePrint();
  showFromAddress();
  if (!printing) return;
  history.replaceState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

function showFromAddress() {
  const query = Object.fromEntries(new URLSearchParams(location.search));
  setKept(query);
  if (show(query, { replace: true, message: welcome })) return;
  const reason = document.getElementById('status').textContent;
  setKept({});
  show({}, { replace: true, message: () => `That link didn’t work (${reason.replace(/\.$/, '')}), so here’s a new shop.` });
}

/** Rolls a part until it changes. */
function reroll(part, shown) {
  delete kept[part];
  const before = JSON.stringify(shown(shop));
  for (let i = 0; i < 50; i++) {
    rerolls[part] = ((rerolls[part] ?? 0) + 1) % 1000;
    if (JSON.stringify(shown(make(readKept(shop.seed)).shop)) !== before) return;
  }
}

const lockButton = (label, locked, onClick, data) => {
  const button = el('button', { type: 'button', className: 'lock', textContent: locked ? 'Locked' : 'Lock', 'aria-label': `Lock ${label}`, 'aria-pressed': locked });
  Object.assign(button.dataset, data);
  button.addEventListener('click', onClick);
  return button;
};
const newButton = (label, name, onClick) => {
  const button = bracketButton('New', onClick, { 'aria-label': `New ${label}` });
  button.dataset.new = name;
  return button;
};

function choiceRow(key) {
  const { label } = CHOICES[key];
  const locked = Object.hasOwn(kept, key);
  const row = lockRow({
    label, value: shop[key].name, locked,
    onToggle: () => {
      if (locked) delete kept[key];
      else kept[key] = shop[key].id;
      update(locked ? `Unlocked ${label.toLowerCase()}.` : `Locked ${label.toLowerCase()}: ${shop[key].name}. Generate to change the rest.`, `.lock[data-part="${label}"]`);
    },
  });
  // Choosing beats rolling again and again for one kind of shop in seventeen.
  const select = el('select', { 'aria-label': label }, ...CHOICES[key].options.map(({ id, name }) => el('option', { value: id, textContent: name, selected: id === shop[key].id })));
  select.dataset.choice = key;
  select.addEventListener('change', () => {
    kept[key] = select.value;
    if (key !== 'prices' && key !== 'magic') out = [];
    update(() => `${label}: ${shop[key].name}.`, `[data-choice="${key}"]`);
  });
  row.querySelector('.on-line').replaceWith(select);
  row.querySelector('.lock').before(newButton(label.toLowerCase(), key, () => {
    reroll(key, (made) => made[key]);
    update(() => `${label}: ${shop[key].name}.`, `[data-new="${key}"]`);
  }));
  return row;
}

/** Only there when something is locked. A name isn't, as Generate always gives a new one. */
function unlockAll() {
  if (!keep.length && !Object.keys(kept).some((key) => key !== 'name')) return null;
  return bracketButton('Unlock all', () => {
    kept = kept.name ? { name: kept.name } : {};
    keep = [];
    update('Everything is unlocked.', '#new-name');
  });
}

function header() {
  const newName = el('button', { type: 'button', id: 'new-name', textContent: 'New name' });
  newName.addEventListener('click', () => {
    reroll('name', ({ name }) => name);
    update(() => `Now called ${shop.name}.`, '#new-name');
  });
  return el('header', { className: 'window' }, el('div', {},
    el('div', { className: 'title' }, el('div', { className: 'naming' }, el('h2', {}, titleField({
      value: shop.name, label: 'Name', max: SCHEMA.name.max,
      onChange: (typed) => {
        if (typed) kept.name = typed;
        else delete kept.name;
        update(() => `Now called ${shop.name}.`);
      },
    })), newName, unlockAll())),
    el('dl', { className: 'locks' }, ...Object.keys(CHOICES).filter((key) => shop[key]).map(choiceRow))));
}

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** One line about it. Click the text to write your own, which locks it. */
function line(key) {
  const label = TEXTS[key];
  const name = label.toLowerCase();
  const locked = Object.hasOwn(kept, key);
  const text = titleField({
    value: capital(shop[key]), label, max: SCHEMA[key].max,
    onChange: (typed) => {
      if (typed) kept[key] = typed;
      else delete kept[key];
      update(typed ? `${label} is now your own.` : `${label}: back to what was rolled.`);
    },
  });
  const again = key === 'buys' ? null : newButton(name, key, () => {
    reroll(key, (made) => made[key]);
    update(`New: ${name}.`, `[data-new="${key}"]`);
  });
  const pin = lockButton(name, locked, () => {
    if (locked) delete kept[key];
    else kept[key] = raw[key];
    update(`${locked ? 'Unlocked' : 'Locked'} ${name}.`, `[data-line="${key}"]`);
  }, { line: key });
  return el('div', { className: 'line' }, el('dt', { textContent: label }), el('dd', {}, text), el('dd', {}, again, pin));
}

const box = (id, title, ...children) => {
  const window = section(title, ...children);
  window.id = id;
  return window;
};

function keeperBox() {
  const locked = Object.hasOwn(kept, 'keeper');
  const { keeper } = shop;
  const all = el('a', { href: `../npc/?${new URLSearchParams(keeper.query)}`, textContent: 'Open in the NPC maker' });
  return box('keeper', `Shopkeeper: ${keeper.name}`,
    el('dl', { className: 'stack' }, ...keeperLines(shop).map(([name, text]) => el('div', { className: 'line' }, el('dt', { textContent: name }), el('dd', { textContent: text })))),
    el('div', { className: 'tools' }, newButton('shopkeeper', 'keeper', () => {
      reroll('keeper', (made) => made.keeper.name);
      update(() => `${shop.keeper.name} runs the shop now.`, '[data-new="keeper"]');
    }), lockButton('shopkeeper', locked, () => {
      if (locked) delete kept.keeper;
      else kept.keeper = keeper.seed;
      update(locked ? 'Unlocked the shopkeeper.' : `Locked ${keeper.name}. Generate to give them another shop.`, '[data-line="keeper"]');
    }, { line: 'keeper' }), all));
}

// ---------- What it sells ----------

/** Rules text: paragraphs, tables, and names in ***bold*** at the start of a line. */
function rules(text) {
  const parts = [];
  for (const row of text.split('\n').filter(Boolean)) {
    const cells = row.startsWith('|') && row.split('|').slice(1, -1).map((cell) => cell.trim());
    const last = parts.at(-1);
    if (!cells) {
      const [, name, rest] = /^\*\*\*(.+?)\*\*\*(.*)$/.exec(row) ?? [];
      parts.push(name ? el('p', {}, el('b', { textContent: name }), rich(rest)) : el('p', {}, rich(row.replace(/^\* /, '– '))));
    } else if (last?.tagName !== 'TABLE') parts.push(el('table', {}, el('thead', {}, el('tr', {}, ...cells.map((cell) => el('th', { textContent: cell })))), el('tbody', {})));
    else if (!cells.every((cell) => /^:?-+:?$/.test(cell))) last.tBodies[0].append(el('tr', {}, ...cells.map((cell) => el('td', {}, rich(cell)))));
  }
  return parts;
}

/** Everything there is to buy, in the order it is on the page. */
const forSale = () => [...(shop.menu ?? []).flatMap(({ lines }) => lines), ...shop.stock, ...shop.treasure];

function itemButtons(item) {
  const locked = keep.some((token) => readToken(token).key === item.key);
  const without = (list) => list.filter((token) => readToken(token).key !== item.key);
  const rowOf = (key) => `[data-item="${key}"]`;
  const swap = newButton(item.name, `item:${item.key}`, () => {
    const before = new Set(forSale().map(({ key }) => key));
    keep = without(keep);
    out = [...without(out), item.key].slice(-60);
    const fresh = () => forSale().find(({ key }) => !before.has(key));
    update(() => (fresh() ? `${fresh().name} instead of ${item.name}.` : `${item.name} is gone.`), () => (fresh() ? `[data-new="item:${fresh().key}"]` : '#add'));
  });
  const pin = lockButton(item.name, locked, () => {
    keep = locked ? without(keep) : [...keep, item.token].slice(-60);
    update(`${locked ? 'Unlocked' : 'Locked'} ${item.name}.`, rowOf(item.key));
  }, { item: item.key });
  return [swap, pin];
}

/** A name to click, and the row it opens. The rules get the whole width, so they are in a row of their own. */
function opener(item, span, ...text) {
  const about = el('tr', { className: 'more', hidden: true }, el('td', { colSpan: span }, el('div', { className: 'about' }, ...text)));
  const name = el('button', { type: 'button', className: 'item', textContent: item.name, 'aria-expanded': false });
  name.addEventListener('click', () => {
    about.hidden = !about.hidden;
    name.setAttribute('aria-expanded', !about.hidden);
  });
  return [name, about];
}

function itemRow(item) {
  const [name, about] = opener(item, 4, el('p', {}, rich(factsOf(item).join(' '))), ...rules(textOf(item)));
  return [el('tr', { className: 'sold' }, el('td', {}, name), el('td', { textContent: item.count ?? '' }), el('td', { textContent: priceOf(item) }), el('td', {}, ...itemButtons(item))), about];
}

/** Something on the menu. What it does is for the DM, so it opens with a click. */
function dishRow(item) {
  const [name, about] = item.effect ? opener(item, 3, el('p', {}, rich(item.effect))) : [el('span', { textContent: item.name }), null];
  return [el('tr', { className: 'dish' }, el('td', {}, el('div', { className: 'called' }, name), el('div', { textContent: item.text })), el('td', { textContent: priceOf(item) }), el('td', {}, ...itemButtons(item))), about].filter(Boolean);
}

const menuBox = () => box('menu', 'Menu', el('table', { className: 'board' }, el('tbody', {}, ...shop.menu.flatMap(({ id, name, lines }) => [
  el('tr', { className: 'part' }, el('th', { colSpan: 2, textContent: name }), el('td', {}, newPart(id, name.toLowerCase()))), ...lines.flatMap(dishRow),
]))));

const goods = (lines) => el('table', { className: 'goods' },
  el('thead', {}, el('tr', {}, ...['Item', 'In stock', 'Price', ''].map((text) => el('th', { textContent: text })))), el('tbody', {}, ...lines.flatMap(itemRow)));

function newPart(part, label) {
  const button = newButton(label, part, () => {
    rerolls[part] = ((rerolls[part] ?? 0) + 1) % 1000;
    out = [];
    update(`New ${label}.`, `[data-new="${part}"]`);
  });
  button.textContent = `New ${label}`;
  return button;
}
const newStock = (...of) => el('div', { className: 'tools' }, newPart(...of));

function addBox() {
  const field = el('input', { type: 'text', id: 'add', maxLength: 80, autocomplete: 'off', 'aria-label': 'Add an item', placeholder: 'Add any item, such as Rapier' });
  field.setAttribute('list', 'items');
  const add = () => {
    if (!field.value.trim()) return;
    const token = tokenFor(field.value, shop.seed);
    const key = token && readToken(token).key;
    if (token && readToken(token).item.section && !shop.menu) say('Only a tavern has that on its menu.');
    else if (token === undefined) say('There is nothing in the library with that name.');
    else if (token === null) say('That has no price, so it can’t be for sale.');
    else if (forSale().some((item) => item.key === key)) say('That is already in stock.');
    else if (keep.length >= 60) say('That is as much as one shop can keep.');
    else {
      keep.push(token);
      out = out.filter((other) => other !== key);
      update(() => `Added ${forSale().find((item) => item.key === key).name}. It is locked, so Generate keeps it.`, '#add');
    }
  };
  field.addEventListener('keydown', (event) => { if (event.key === 'Enter') add(); });
  return el('div', { className: 'add' }, field, bracketButton('Add', add));
}

// ---------- Notes ----------
// They belong to the seed, so every shop keeps its own.

const notes = () => recall(NOTES_KEY)?.[shop.seed] ?? '';
function notesBox() {
  const { seed } = shop;
  const field = el('textarea', { value: notes(), maxLength: 10000, 'aria-label': 'Notes', placeholder: 'Kept in this browser' });
  field.addEventListener('change', () => {
    const { [seed]: _old, ...others } = recall(NOTES_KEY) ?? {};
    const done = store(NOTES_KEY, JSON.stringify(field.value.trim() ? { ...others, [seed]: field.value } : others));
    say(done ? 'Notes kept.' : 'This browser won’t let the page save anything.');
  });
  return box('notes', 'Notes', field);
}

function render() {
  document.title = `${shop.name} - Rapid Shop Maker`;
  const windows = Object.fromEntries(WINDOWS.map(([title, keys]) => [WINDOW_IDS[title], box(WINDOW_IDS[title], title, el('dl', { className: 'stack' }, ...keys.map(line)))]));
  const impression = box('impression', 'First impression', el('div', { className: 'stack' }, ...shop.impression.split('\n\n').map((text) => el('p', { textContent: text }))),
    el('div', { className: 'tools' }, ...['front', 'inside'].map((key) => {
      const button = newButton(TEXTS[key].toLowerCase(), key, () => {
        reroll(key, (made) => made[key]);
        update(`New: ${TEXTS[key].toLowerCase()}.`, `[data-new="${key}"]`);
      });
      button.textContent = `New ${TEXTS[key].toLowerCase()}`;
      return button;
    })));
  const stock = box('stock', shop.menu ? 'Also for sale' : 'Stock', goods(shop.stock), newStock('stock', 'stock'), addBox());
  const treasure = box('magic', 'Magic items', shop.treasure.length ? goods(shop.treasure) : el('p', { className: 'nothing', textContent: 'None for sale.' }), shop.treasure.length ? newStock('treasure', 'magic items') : null);
  sheet.replaceChildren(header(), el('div', { className: 'boxes' },
    el('div', { className: 'column' }, impression, shop.menu ? menuBox() : null, stock, treasure), el('div', { className: 'column' }, keeperBox(), windows.business, windows['going-on'], notesBox())));
}

// ---------- Printing ----------
// The layout has an address of its own, so the browser's Back button returns to the sheet.

const toPrint = () => ({ boxes: printBoxes(shop, sheet, notes(), CREDITS.join(' ')), rows: rowsFor(shop), key: shop.menu ? 'tavern-print-layout' : 'shop-print-layout' });
const showPrint = () => openPrint(toPrint());

function startPrint() {
  history.pushState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

document.getElementById('print-back').addEventListener('click', () => {
  history.replaceState(null, '', location.search);
  closePrint();
  say(`Back to ${shop.name}.`);
  document.getElementById('print').focus();
});

// ---------- Events ----------

document.getElementById('generate').addEventListener('click', () => {
  delete kept.name;
  rerolls = {};
  out = [];
  show(readKept(), { message: welcome });
});

document.getElementById('credits').replaceChildren(...CREDITS.map((text) => el('p', { textContent: text })));
document.getElementById('items').replaceChildren(...[...mundane, ...magic, ...trade, ...menu.flatMap(({ items }) => items)].filter(({ price, prices }) => prices || price !== null).map(({ name }) => el('option', { value: name })));
document.getElementById('copy').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', startPrint);
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify({ ...shop, credits: CREDITS }, null, 2), 'application/json', shop.name, 'json'),
  pdf: startPrint, // the browser makes the PDF, from the same layout as printing
  png: () => savePicture(() => printPicture(toPrint()), shop.name),
  markdown: () => saveFile(toMarkdown(shop, CREDITS, notes()), 'text/markdown', shop.name, 'md'),
});
setupShortcuts(() => (isPrinting() ? PRINT_SHORTCUTS : SHORTCUTS));

const saved = createSaved('saved-shops');
document.getElementById('save').addEventListener('click', () => saved.add({ name: shop.name, summary: summary(shop), query: readKept(shop.seed), result: { shop, raw } }));
window.addEventListener('popstate', openAddress);

openAddress();
saved.fill(make);
