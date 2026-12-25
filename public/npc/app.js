// The page draws who the generator makes. The rules are all in npcs/.
import {
  bracketButton, copyLink, createSaved, el, lockRow, recall, saveFile, savePicture, say, section, setupMenu, setupShortcuts, store, titleField,
} from '../kit/kit.js';
import { rollNpc, TEXTS } from './npcs/npc.js';
import { CHOICES, ParamError, parseNpc, SCHEMA } from './npcs/params.js';
import { capital, summary, WINDOWS } from './sheet.js';
import { ATTRIBUTION } from './statblocks.js';
import { blockFor } from './equip.js';
import { statBlock } from './statblock.js';
import { toMarkdown } from './markdown.js';
import { closePrint, isPrinting, openPrint, printPicture } from '../kit/print.js';
import { printBoxes, ROWS as PRINT_ROWS } from './layout.js';

// The rows beside the name. What they work in follows from their profession.
const ROWS = ['ancestry', 'pronouns', 'age', 'origin', 'occupation', 'mood', 'disposition', 'power'];
const NOTES_KEY = 'npc-notes';
const SHORTCUTS = { g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' };
const PRINT_SHORTCUTS = { b: 'print-back', r: 'print-reset', p: 'print-now' };
const PRINT_HASH = '#print';
const DRIVE = ['want', 'secret', 'fear'];

const sheet = document.getElementById('sheet');
let npc; // who is on screen
let block; // their stat block
let raw; // their text before {{they}} and so on are filled in, so that what is locked still follows the pronouns
let kept = {}; // what is locked or typed in: the id of a choice, or text
let rerolls = {}; // how many times each part has been rolled again

// ---------- What is kept ----------

function readKept(seed) {
  const pairs = (entries) => Object.entries(entries).map((pair) => pair.join(':')).join(',');
  const query = { seed, ...kept, rerolls: pairs(rerolls) };
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value));
}

function setKept({ seed: _seed, rerolls: again = '', ...rest }) {
  const pairs = (text) => text.split(',').filter(Boolean).map((part) => part.split(':'));
  kept = Object.fromEntries(Object.entries(rest).filter(([, value]) => value && value !== 'random'));
  rerolls = Object.fromEntries(pairs(again).map(([part, count]) => [part, Number(count)]));
}

function unlock(key) {
  delete kept[key];
  if (key === 'occupation') delete kept.trade; // only from an old link
}

// ---------- Showing somebody ----------

/** Everything needed to show somebody again. */
function make(query) {
  const rolled = rollNpc(parseNpc(query));
  return { ...rolled, block: blockFor(rolled.npc) };
}

/** Anybody saved before there was money gets what their seed and work would roll. */
function withMoney({ npc: who, raw: texts, ...rest }) {
  if (who.money) return { npc: who, raw: texts, ...rest };
  const { money } = rollNpc({ seed: who.seed, trade: who.trade.id }).npc;
  return { npc: { ...who, money }, raw: { ...texts, money }, ...rest };
}

function draw(result) {
  ({ npc, raw, block } = withMoney(result));
  render();
}

/** The address always describes who is on screen, so it can be shared. Returns false if the options don't work. */
function show(query, { message, replace = false, focus } = {}) {
  try {
    if (!saved.show(query, draw)) draw(make(query));
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    say(`Not valid: ${Object.keys(error.fields).map((name) => (SCHEMA[name]?.label ?? name).toLowerCase()).join(', ')}.`);
    return false;
  }
  const url = `?${new URLSearchParams({ ...query, seed: npc.seed })}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
  say(typeof message === 'function' ? message() : message ?? '');
  if (focus) sheet.querySelector(focus)?.focus();
  return true;
}

const meet = () => `Meet ${npc.name}.`;

/** The address may also be for the print layout. */
function openAddress() {
  const printing = location.hash === PRINT_HASH;
  closePrint();
  showFromAddress();
  if (!printing) return;
  history.replaceState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

/** Older links have a place, a role and two lines that are gone. */
function modern({ place, knows: _knows, offers: _offers, role: _role, type: _type, rolledFor: _rolledFor, ...query }) {
  if (place) query.origin ??= place;
  if (query.rerolls) query.rerolls = query.rerolls.replace(/\bplace:/, 'origin:').split(',').filter((part) => !/^(knows|offers|role|type):/.test(part)).join();
  return query;
}

function showFromAddress() {
  const query = modern(Object.fromEntries(new URLSearchParams(location.search)));
  setKept(query);
  if (show(query, { replace: true, message: meet })) return;
  const reason = document.getElementById('status').textContent;
  setKept({});
  show({}, { replace: true, message: () => `That link didn’t work (${reason.replace(/\.$/, '')}), so here’s somebody new.` });
}

/** Rolls a part until it changes, as the next one in the list may not suit them. */
function reroll(part, keys = [part]) {
  for (const key of keys) unlock(key);
  const shown = (who) => JSON.stringify(keys.map((key) => who[key]));
  const before = shown(npc);
  for (let i = 0; i < 100; i++) {
    rerolls[part] = ((rerolls[part] ?? 0) + 1) % 1000;
    const next = rollNpc(parseNpc(readKept(npc.seed))).npc;
    if (shown(next) !== before) return;
  }
}

/** A choice or their profession, with buttons to roll it again and to keep it. */
function choiceRow(key) {
  const label = CHOICES[key]?.label ?? TEXTS[key];
  const value = () => npc[key].name ?? capital(npc[key]);
  const locked = Object.hasOwn(kept, key);
  const row = lockRow({
    label, value: value(), locked,
    onToggle: () => {
      if (locked) unlock(key);
      else kept[key] = npc[key].id ?? raw[key];
      show(readKept(npc.seed), {
        message: locked ? `Unlocked ${label.toLowerCase()}.` : `Locked ${label.toLowerCase()}: ${value()}. Generate to change the rest.`,
        focus: `.lock[data-part="${label}"]`,
      });
    },
  });
  const again = bracketButton('New', () => {
    // They keep their name, unless they choose a new one.
    if (key === 'pronouns') kept.name ??= raw.name;
    reroll(key);
    show(readKept(npc.seed), { message: () => `${label}: ${value()}.`, focus: `[data-new="${key}"]` });
  }, { 'aria-label': `New ${label.toLowerCase()}` });
  again.dataset.new = key;
  row.querySelector('.lock').before(again);
  return row;
}

/** Only there when something is locked. A name isn't, as Generate always gives a new one. */
function unlockAll() {
  const locked = Object.keys(kept).filter((key) => key !== 'name');
  if (!locked.length) return null;
  return bracketButton('Unlock all', () => {
    locked.forEach(unlock);
    show(readKept(npc.seed), { message: 'Everything is unlocked.', focus: '#new-name' });
  });
}

function header() {
  const newName = el('button', { type: 'button', id: 'new-name', textContent: 'New name' });
  newName.addEventListener('click', () => {
    reroll('name');
    show(readKept(npc.seed), { message: () => `Now called ${npc.name}.`, focus: '#new-name' });
  });
  return el('header', { className: 'window' }, el('div', {},
    el('div', { className: 'title' }, el('div', { className: 'naming' }, el('h2', {}, titleField({
      value: npc.name, label: 'Name', max: SCHEMA.name.max,
      onChange: (typed) => {
        if (typed) kept.name = typed;
        else delete kept.name;
        show(readKept(npc.seed), { message: () => `Now called ${npc.name}.` });
      },
    })), newName, unlockAll())),
    el('dl', { className: 'locks' }, ...ROWS.map(choiceRow))));
}

/** One line about them. Click the text to write your kept, which locks it. */
function line(key) {
  const label = TEXTS[key];
  const locked = Object.hasOwn(kept, key);
  const update = (message, focus) => show(readKept(npc.seed), { message, focus });
  const text = titleField({
    value: capital(npc[key]), label, max: SCHEMA[key].max,
    onChange: (typed) => {
      if (typed) kept[key] = typed;
      else delete kept[key];
      update(typed ? `${label} is now your own.` : `${label}: back to what was rolled.`);
    },
  });
  const pin = el('button', { type: 'button', className: 'lock', textContent: locked ? 'Locked' : 'Lock', 'aria-label': `Lock ${label.toLowerCase()}`, 'aria-pressed': locked });
  pin.dataset.line = key;
  pin.addEventListener('click', () => {
    if (locked) delete kept[key];
    else kept[key] = raw[key];
    update(`${locked ? 'Unlocked' : 'Locked'} ${label.toLowerCase()}.`, `[data-line="${key}"]`);
  });
  const again = DRIVE.includes(key) ? null
    : bracketButton('New', () => {
      reroll(key);
      update(`New: ${label.toLowerCase()}.`, `[data-new="${key}"]`);
    }, { 'aria-label': `New ${label.toLowerCase()}` });
  if (again) again.dataset.new = key;
  return el('div', { className: 'line' }, el('dt', { textContent: label }), el('dd', {}, text), el('dd', {}, again, pin));
}

function motiveButton() {
  const button = bracketButton('New motive', () => {
    reroll('drive', DRIVE);
    show(readKept(npc.seed), { message: 'A new motive: what they want, hide and fear go together.', focus: '[data-new="drive"]' });
  });
  button.dataset.new = 'drive';
  return el('div', { className: 'drive' }, button);
}

// Notes belong to the seed, so everybody keeps their kept.
const notes = () => recall(NOTES_KEY)?.[npc.seed] ?? '';
function notesBox() {
  const { seed } = npc;
  const field = el('textarea', { value: notes(), maxLength: 10000, 'aria-label': 'Notes', placeholder: 'Kept in this browser' });
  field.addEventListener('change', () => {
    const { [seed]: _old, ...others } = recall(NOTES_KEY) ?? {};
    const kept = store(NOTES_KEY, JSON.stringify(field.value.trim() ? { ...others, [seed]: field.value } : others));
    say(kept ? 'Notes kept.' : 'This browser won’t let the page save anything.');
  });
  const window = section('Notes', field);
  window.classList.add('notes');
  return window;
}

function render() {
  document.title = `${npc.name} - Rapid NPC Maker`;
  document.getElementById('attribution').textContent = ATTRIBUTION;
  const windows = WINDOWS.map(([title, keys, wide = false]) => {
    const box = section(title, el('div', { className: 'stack' },
      keys.includes('greeting') ? el('div', { className: 'read' }, ...npc.impression.split('\n\n').map((text) => el('p', { textContent: text }))) : null,
      keys.includes('voice') ? el('p', { textContent: `${npc.mood.name}. ${npc.mood.text}. ${npc.disposition.name}. ${npc.disposition.text}.` }) : null,
      el('dl', { className: 'stack' }, ...keys.map(line)),
      keys.includes('want') ? motiveButton() : null));
    box.classList.toggle('wide', wide);
    return box;
  });
  sheet.replaceChildren(header(), el('div', { className: 'boxes' }, ...windows, statBlock(block, `In a fight: ${block.name}`), notesBox()));
}

// ---------- Printing ----------
// The layout has an address of its own, so the browser's Back button returns to the sheet.

const toPrint = () => ({ boxes: printBoxes(sheet, notes()), rows: PRINT_ROWS, key: 'print-layout' });
const showPrint = () => openPrint(toPrint());

function startPrint() {
  history.pushState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

document.getElementById('print-back').addEventListener('click', () => {
  history.replaceState(null, '', location.search);
  closePrint();
  say(`Back to ${npc.name}.`);
  document.getElementById('print').focus();
});

// ---------- Events ----------

document.getElementById('generate').addEventListener('click', () => {
  delete kept.name;
  delete kept.trade;
  rerolls = {};
  show(readKept(), { message: meet });
});

document.getElementById('copy').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', startPrint);
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify({ ...npc, statblock: block, attribution: ATTRIBUTION }, null, 2), 'application/json', npc.name, 'json'),
  pdf: startPrint, // the browser makes the PDF, from the same layout as printing
  png: () => savePicture(() => printPicture(toPrint()), npc.name),
  markdown: () => saveFile(toMarkdown(npc, block, ATTRIBUTION, notes()), 'text/markdown', npc.name, 'md'),
});
setupShortcuts(() => (isPrinting() ? PRINT_SHORTCUTS : SHORTCUTS));

const saved = createSaved('saved-npcs', modern);
document.getElementById('save').addEventListener('click', () => saved.add({ name: npc.name, summary: summary(npc), query: readKept(npc.seed), result: { npc, raw, block } }));
window.addEventListener('popstate', openAddress);

openAddress();
saved.fill(make);
