// The page draws who the generator makes. The rules are all in npcs/, which the API runs too.
import {
  bracketButton, copyLink, createSaved, el, lockRow, recall, saveFile, say, section, setupMenu, setupMode, setupShortcuts, store, titleField,
} from './kit/kit.js';
import { rollNpc, TEXTS } from './npcs/npc.js';
import { CHOICES, ParamError, parseNpc, SCHEMA } from './npcs/params.js';
import { capital, labelFor, summary, WINDOWS } from './sheet.js';
import { ATTRIBUTION, statblock } from './statblocks.js';
import { statBlock } from './statblock.js';
import { toMarkdown } from './markdown.js';

const FIELDS = Object.keys(CHOICES);
const NOTES_KEY = 'npc-notes';
const DRIVE = ['want', 'secret', 'fear'];

const form = document.getElementById('options');
const sheet = document.getElementById('sheet');
let npc; // who is on screen
let raw; // their text before {{they}} and so on are filled in, so that what is locked still follows the pronouns
let own = {}; // text that is locked or typed in
let rerolls = {}; // how many times each part has been rolled again

// ---------- Options ----------

function buildFields() {
  const field = (name) => el('label', {}, `${CHOICES[name].label} `,
    el('select', { name }, new Option('Random', ''), ...CHOICES[name].options.map((option) => new Option(option.name, option.id))));
  document.getElementById('fields').replaceChildren(...FIELDS.map(field), el('div', { className: 'more' },
    el('button', { type: 'button', id: 'clear', textContent: 'Clear options' })));
  document.getElementById('clear').addEventListener('click', () => {
    setForm({});
    show(readForm(npc.seed), { message: 'Options cleared.' });
  });
}

// Only a villain has a kind of villain.
function fixType() {
  const { type, role } = form.elements;
  type.disabled = role.value !== 'villain';
  if (type.disabled) type.value = '';
}

function readForm(seed) {
  fixType();
  const again = Object.entries(rerolls).map(([part, count]) => `${part}:${count}`).join(',');
  return {
    ...(seed && { seed }),
    ...Object.fromEntries(FIELDS.map((name) => [name, form.elements[name].value]).filter(([, value]) => value)),
    ...own,
    ...(again && { rerolls: again }),
  };
}

function setForm(query) {
  own = Object.fromEntries(Object.entries(query).filter(([name]) => Object.hasOwn(TEXTS, name)));
  rerolls = Object.fromEntries((query.rerolls ?? '').split(',').filter(Boolean).map((part) => part.split(':')).map(([part, count]) => [part, Number(count)]));
  for (const name of FIELDS) form.elements[name].value = query[name] ?? '';
  fixType();
}

// ---------- Showing somebody ----------

/** The address always describes who is on screen, so it can be shared. Returns false if the options don't work. */
function show(query, { message, replace = false, focus } = {}) {
  try {
    ({ npc, raw } = rollNpc(parseNpc(query)));
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    say(`Not valid: ${Object.keys(error.fields).map((name) => (SCHEMA[name]?.label ?? name).toLowerCase()).join(', ')}.`);
    return false;
  }
  const url = `?${new URLSearchParams({ ...query, seed: npc.seed })}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
  render();
  say(typeof message === 'function' ? message() : message ?? '');
  if (focus) sheet.querySelector(focus)?.focus();
  return true;
}

const meet = () => `Meet ${npc.name}.`;

function openAddress() {
  const query = Object.fromEntries(new URLSearchParams(location.search));
  setForm(query);
  if (show(query, { replace: true, message: meet })) return;
  const reason = document.getElementById('status').textContent;
  setForm({});
  show({}, { replace: true, message: () => `That link didn’t work (${reason.replace(/\.$/, '')}), so here’s somebody new.` });
}

/** Rolls a part until it changes, as the next one in the list may not suit them. */
function reroll(part, keys = [part]) {
  for (const key of keys) delete own[key];
  const before = keys.map((key) => npc[key]).join();
  for (let i = 0; i < 100; i++) {
    rerolls[part] = ((rerolls[part] ?? 0) + 1) % 1000;
    const next = rollNpc(parseNpc(readForm(npc.seed))).npc;
    if (keys.map((key) => next[key]).join() !== before) return;
  }
}

function lock(label, field) {
  const { id, name } = npc[field];
  const locked = form.elements[field].value !== '';
  return lockRow({
    label, value: name, locked,
    onToggle: () => {
      // The kind of villain needs the role too.
      if (field === 'type' && !locked) form.elements.role.value = 'villain';
      fixType();
      form.elements[field].value = locked ? '' : id;
      show(readForm(npc.seed), {
        message: locked ? `Unlocked ${label.toLowerCase()}.` : `Locked ${label.toLowerCase()}: ${name}. Generate to change the rest.`,
        focus: `.lock[data-part="${label}"]`,
      });
    },
  });
}

/** A dropdown on the sheet that sets one of the options on the spot. */
function quickSelect(name) {
  const { label, options } = CHOICES[name];
  const select = el('select', { name: `quick-${name}` }, ...options.map((option) => new Option(option.name, option.id)));
  select.value = npc[name].id;
  select.addEventListener('change', () => {
    form.elements[name].value = select.value;
    // They keep their name, unless they choose a new one.
    if (name === 'pronouns') own.name ??= raw.name;
    show(readForm(npc.seed), { message: `${label}: ${select.selectedOptions[0].text}.`, focus: `[name="quick-${name}"]` });
  });
  return el('label', {}, `${label} `, select);
}

function header() {
  const newName = el('button', { type: 'button', id: 'new-name', textContent: 'New name' });
  newName.addEventListener('click', () => {
    reroll('name');
    show(readForm(npc.seed), { message: () => `Now called ${npc.name}.`, focus: '#new-name' });
  });
  return el('header', { className: 'window' }, el('div', {},
    el('div', { className: 'title' }, el('div', { className: 'naming' }, el('h2', {}, titleField({
      value: npc.name, label: 'Name', max: SCHEMA.name.max,
      onChange: (typed) => {
        if (typed) own.name = typed;
        else delete own.name;
        show(readForm(npc.seed), { message: () => `Now called ${npc.name}.` });
      },
    })), newName)),
    el('dl', { className: 'locks' }, lock('Role', 'role'), ...(npc.type ? [lock('Villain', 'type')] : []),
      lock('Ancestry', 'ancestry'), lock('Place', 'place'), lock('Works in', 'trade'), lock('Mood', 'mood'))),
  el('div', { className: 'quick' }, ...['pronouns', 'age', 'power'].map(quickSelect)));
}

/** One line about them. Click the text to write your own, which locks it. */
function line(key) {
  const label = labelFor(key, TEXTS[key], npc);
  const locked = Object.hasOwn(own, key);
  const update = (message, focus) => show(readForm(npc.seed), { message, focus });
  const text = titleField({
    value: capital(npc[key]), label, max: SCHEMA[key].max,
    onChange: (typed) => {
      if (typed) own[key] = typed;
      else delete own[key];
      update(typed ? `${label} is now your own.` : `${label}: back to what was rolled.`);
    },
  });
  const pin = el('button', { type: 'button', className: 'lock', textContent: locked ? 'Locked' : 'Lock', 'aria-label': `Lock ${label.toLowerCase()}`, 'aria-pressed': locked });
  pin.dataset.line = key;
  pin.addEventListener('click', () => {
    if (locked) delete own[key];
    else own[key] = raw[key];
    update(`${locked ? 'Unlocked' : 'Locked'} ${label.toLowerCase()}.`, `[data-line="${key}"]`);
  });
  const again = DRIVE.includes(key) || (key === 'reason' && ['patron', 'villain'].includes(npc.role.id)) || (npc.type && ['past', 'occupation'].includes(key)) || (key === 'years' && npc.type?.id === 'cursed') ? null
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
    show(readForm(npc.seed), { message: 'A new motive: what they want, hide and fear go together.', focus: '[data-new="drive"]' });
  });
  button.dataset.new = 'drive';
  return el('div', { className: 'drive' }, button);
}

// Notes belong to the seed, so everybody keeps their own.
const notes = () => recall(NOTES_KEY)?.[npc.seed] ?? '';
function notesBox() {
  const { seed } = npc;
  const field = el('textarea', { value: notes(), maxLength: 10000, 'aria-label': 'Notes', placeholder: 'Kept in this browser' });
  field.addEventListener('change', () => {
    const { [seed]: _old, ...others } = recall(NOTES_KEY) ?? {};
    const kept = store(NOTES_KEY, JSON.stringify(field.value.trim() ? { ...others, [seed]: field.value } : others));
    say(kept ? 'Notes kept.' : 'This browser won’t let the page save anything.');
  });
  return section('Notes', field);
}

function render() {
  document.title = `${npc.name} - Rapid NPC Maker`;
  document.getElementById('attribution').textContent = ATTRIBUTION;
  const windows = WINDOWS.map(([title, keys]) => {
    const wide = keys.length > 5; // long lists take the whole row, in two columns
    const box = section(title, el('div', { className: 'stack' },
      keys.includes('greeting') ? el('div', { className: 'read' }, ...npc.impression.split('\n\n').map((text) => el('p', { textContent: text }))) : null,
      keys.includes('voice') ? el('p', { textContent: `${npc.mood.name}. ${npc.mood.text}.` }) : null,
      el('dl', { className: 'stack' }, ...keys.map(line)),
      keys.includes('want') ? motiveButton() : null));
    box.classList.toggle('wide', wide);
    return box;
  });
  const block = statblock(npc.statblock);
  sheet.replaceChildren(header(), el('div', { className: 'boxes' }, ...windows, notesBox()),
    statBlock(block, `In a fight: ${block.name}`, `${npc.short} uses the ${block.name} stat block.`));
}

// ---------- Events ----------

form.addEventListener('submit', (event) => {
  event.preventDefault();
  delete own.name;
  rerolls = {};
  show(readForm(), { message: meet });
});
form.addEventListener('change', () => show(readForm(npc.seed), { message: 'Updated. Everything that still fits stays as it was.' }));

document.getElementById('copy').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', () => window.print());
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify({ ...npc, statblock: statblock(npc.statblock), attribution: ATTRIBUTION }, null, 2), 'application/json', npc.name, 'json'),
  pdf: () => window.print(), // the browser makes the PDF
  markdown: () => saveFile(toMarkdown(npc, statblock(npc.statblock), ATTRIBUTION, notes()), 'text/markdown', npc.name, 'md'),
});
setupShortcuts({ g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' });

const saved = createSaved('saved-npcs');
document.getElementById('save').addEventListener('click', () => saved.add({ name: npc.name, summary: summary(npc), query: readForm(npc.seed) }));
window.addEventListener('popstate', openAddress);

buildFields();
openAddress();
