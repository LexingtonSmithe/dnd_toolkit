import { createCharacter, rollName, listOptions, readOptions, CHOICE_NAMES, SPELL_PICKS, MAX_OPTION_LENGTH, COINS, MAX_COINS, OptionError } from './generator/builder.js';
import { createSeed } from './generator/utils.js';
import { openDice, resetDice } from './dice.js';
import { ABILITIES, SKILLS, MAX_LEVEL } from './generator/character.js';
import { fillSpells, describeLevel } from './generator/levelup.js';
import { subclassWord, subclassName, subclassLabel, raceTitle } from './generator/library/titles.js';
import { summariseSpells } from './generator/spellsummary.js';
import { GLOSSARY } from './glossary.js';
import { signed, isSet, weaponProperties, spellDetails } from './format.js';
import { toMarkdown } from './markdown.js';
import { el } from '../kit/kit.js';
import { outstanding, spellProgress } from './outstanding.js';
import { closePrint, isPrinting, openPrint, printPicture, ready } from './print.js';

const SHORTCUTS = { r: 'roll', l: 'level-up', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' };
const PRINT_SHORTCUTS = { b: 'print-back', r: 'print-reset', p: 'print-now' };
const UNKNOWN = '--'; // shown for anything that depends on scores not yet rolled
const SAVED_KEY = 'saved-characters';
const FIELDS = ['race', 'subrace', 'class', 'subclass', 'background', 'alignment', 'stat_generation', 'spells'];
const DEFAULTS = { stat_generation: 'standard_array', spells: 'random' }; // the rest default to blank

const options = listOptions();
const form = document.getElementById('options');
const sheet = document.getElementById('sheet');
const statusLine = document.getElementById('status');

let character;
let level = 1;
let ownName = ''; // the player's own name for the character, if they have typed one
let ownMoney = ''; // 'platinum,gold,silver,copper' once the player has changed any of them
let rolledScores = null; // 'STR,DEX,...' once the player has rolled them
let picks = {}; // options chosen on the sheet, from dropdowns on features or by marking spells
let pressed = false; // whether the mouse is down on the sheet
let onlyPrepared = false; // whether the Spells tab leaves out what isn't prepared

// ---------- Small helpers ----------

// A dotted line to write on, for anything the character doesn't have.
const dots = (count = 14) => el('span', { className: 'dots', 'aria-hidden': 'true', textContent: '.'.repeat(count) });
const none = () => el('span', { className: 'visually-hidden', textContent: 'None' });
const blank = () => el('span', {}, dots(), none());

// A value written on a dotted line, or just the line if there isn't one.
// The line fills the space there is, so there are always more dots than will show.
const onLine = (value) => el('span', { className: 'on-line' }, dots(200),
  isSet(value) ? el('span', { textContent: value }) : none());

function say(message) {
  statusLine.textContent = message;
}

// ---------- Choices form ----------

function fillSelect(name, values, placeholder = 'Random') {
  form.elements[name].replaceChildren(
    new Option(placeholder, ''),
    ...values.map((value) => new Option(name === 'subclass' ? subclassName(value) : value, value)),
  );
}

const isExotic = (name) => options.races.some((race) => race.name === name && race.type === 'exotic');
const isExoticSubrace = (name) => options.races.some((race) => race.exotic_subraces.includes(name));

// Exotic races are only offered once they have been allowed.
function fillRaces() {
  const select = form.elements.race;
  const previous = select.value;
  const values = options.races.map((race) => race.name).filter((name) => form.elements.exotic.checked || !isExotic(name));
  fillSelect('race', values);
  if (values.includes(previous)) select.value = previous;
}

// Subraces and subclasses depend on what is picked above them.
function updateDependents() {
  const link = (parent, child, list) => {
    const select = form.elements[child];
    const previous = select.value;
    const found = list.find((entry) => entry.name === form.elements[parent].value);
    // Some classes choose a subclass at a later level.
    const open = found && (child === 'subrace' || level >= found.subclass_level);
    const values = (open ? found[child === 'subrace' ? 'subraces' : 'subclasses'] : [])
      .filter((name) => child !== 'subrace' || form.elements.exotic.checked || !isExoticSubrace(name));
    fillSelect(child, values, found && !values.length ? 'None' : 'Random');
    if (values.includes(previous)) select.value = previous;
    select.disabled = !values.length;
  };
  link('race', 'subrace', options.races);
  link('class', 'subclass', options.classes);
  document.getElementById('subclass-word').textContent = subclassWord(form.elements.class.value);
  document.getElementById('evil-field').hidden = form.elements.alignment.value !== '';
}

const usesDice = () => form.elements.stat_generation.value !== 'standard_array';
const needsScores = () => usesDice() && !rolledScores;

function clearScores() {
  rolledScores = null;
  resetDice();
}

function setForm(query) {
  clearScores();
  level = Number(query.level) || 1;
  ownName = query.name || '';
  ownMoney = query.money || '';
  rolledScores = query.scores || null;
  picks = Object.fromEntries([...CHOICE_NAMES, ...SPELL_PICKS].filter((name) => query[name]).map((name) => [name, query[name]]));
  form.elements.exotic.checked = query.exotic === 'true' || isExotic(query.race) || isExoticSubrace(query.subrace);
  fillRaces();
  form.elements.race.value = query.race || '';
  form.elements.class.value = query.class || '';
  updateDependents();
  for (const name of FIELDS) {
    form.elements[name].value = query[name] || DEFAULTS[name] || '';
  }
  form.elements.evil.checked = query.no_evil === 'false';
  updateDependents();
}

function readForm(seed) {
  const query = { seed };
  if (ownName) query.name = ownName;
  if (ownMoney) query.money = ownMoney;
  if (level > 1) query.level = String(level);
  for (const name of FIELDS) {
    const { value } = form.elements[name];
    if (value && value !== DEFAULTS[name]) query[name] = value;
  }
  if (usesDice() && rolledScores) query.scores = rolledScores;
  if (form.elements.evil.checked && !query.alignment) query.no_evil = 'false';
  if (form.elements.exotic.checked) query.exotic = 'true';
  addPicks(query);
  addSpellPicks(query);
  return query;
}

const isAllowed = (query) => {
  try {
    createCharacter(readOptions(query));
    return true;
  } catch (err) {
    if (!(err instanceof OptionError)) throw err;
    return false;
  }
};

// Drops any pick that no longer suits the character, such as a fighting style once
// the class has changed.
function addPicks(query) {
  for (const name of CHOICE_NAMES.filter((choice) => picks[choice])) {
    if (isAllowed({ ...query, [name]: picks[name] })) query[name] = picks[name];
    else delete picks[name];
  }
}

const joinNames = (names) => names.join(',') || 'none';

// Spells marked by the player last as long as the class does. Any that stop being allowed
// are dropped, such as when a lower ability score means fewer can be prepared.
function addSpellPicks(query) {
  if (!SPELL_PICKS.some((name) => picks[name])) return;
  if (createCharacter(readOptions(query)).Class.Class !== character.Class.Class) {
    for (const name of SPELL_PICKS) delete picks[name];
  }
  for (const name of SPELL_PICKS.filter((pick) => picks[pick])) {
    if (name === 'prepared' && needsScores()) continue; // not known to fit until the scores are rolled
    if (!isAllowed({ ...query, [name]: picks[name] })) {
      const kept = [];
      for (const spell of picks[name].split(',')) {
        if (isAllowed({ ...query, [name]: joinNames([...kept, spell]) })) kept.push(spell);
      }
      picks[name] = joinNames(kept);
    }
    query[name] = picks[name];
  }
}

// ---------- Showing a character ----------

// Every choice that comes with a new level is made for the player, and can be changed after.
// Goes a level at a time, so that skipping ahead gives the same character as levelling up to there.
function changeLevel(target) {
  // Which scores to raise depends on what they are.
  if (target > level && needsScores()) {
    say('Roll the ability scores before levelling up.');
    return;
  }
  const before = character;
  while (level !== target) {
    level += Math.sign(target - level);
    updateDependents();
    const query = readForm(character.Seed);
    for (const [name, spells] of Object.entries(fillSpells(readOptions(query)))) picks[name] = joinNames(spells);
  }
  show(readForm(character.Seed));
  const gained = level - before.Level;
  if (gained === 1) say(describeLevel(before, character));
  else if (gained > 1) say(`${character.Name} goes from level ${before.Level} to level ${level}. What they gained is on the Features tab.`);
  else say(`${character.Name} goes back to level ${level}.`);
}

function levelUp() {
  if (level < MAX_LEVEL) changeLevel(level + 1);
  else say(`${character.Name} is already level ${MAX_LEVEL}, the highest there is.`);
}

function levelField() {
  const input = el('input', { type: 'number', min: 1, max: MAX_LEVEL, value: level, 'aria-label': 'Level', title: 'Type a level' });
  input.addEventListener('click', () => input.select());
  const apply = () => {
    const target = Number(input.value);
    const inUse = input.matches(':focus');
    if (!Number.isInteger(target) || target < 1 || target > MAX_LEVEL) say(`Levels go from 1 to ${MAX_LEVEL}.`);
    else if (target !== level) changeLevel(target);
    input.value = level;
    if (inUse) sheet.querySelector('.level input').focus();
  };
  // Redrawing the sheet partway through a click on it, such as on a tab, would lose the click.
  input.addEventListener('change', () => {
    if (pressed) document.addEventListener('mouseup', () => setTimeout(apply), { once: true });
    else apply();
  });
  return input;
}

// The name can be typed over. Leaving it blank brings back the one that was rolled.
function nameField() {
  const field = el('span', {
    className: 'name', contenteditable: 'plaintext-only', role: 'textbox', 'aria-label': 'Name', title: 'Type a name', spellcheck: false,
    textContent: character.Name,
  });
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') field.textContent = character.Name;
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    field.blur();
  });
  field.addEventListener('blur', () => {
    const typed = field.textContent.replace(/\s+/g, ' ').trim().slice(0, MAX_OPTION_LENGTH).trim();
    if (typed !== character.Name) rename(typed);
    else field.textContent = character.Name;
  });
  return field;
}

// Nothing else on the sheet has the name in it, and redrawing would lose a click elsewhere on it.
function rename(name) {
  ownName = name;
  show(readForm(character.Seed), { redraw: false });
  nameTab();
  sheet.querySelector('.name').textContent = character.Name;
  say(`Now called ${character.Name}.`);
}

function newNameButton() {
  const button = el('button', { type: 'button', id: 'new-name', textContent: 'New name' });
  button.addEventListener('click', () => {
    let name;
    do name = rollName(character.Race.Race); while (name === character.Name);
    rename(name);
  });
  return button;
}

// How many of a coin the character has, written on a dotted line. Clicking anywhere along it starts typing.
function coinField(coin) {
  const input = el('input', { type: 'number', min: 0, max: MAX_COINS, 'aria-label': coin, title: 'Type an amount' });
  const fit = () => { input.style.width = `${Math.max(input.value.length, 1) + 1}ch`; };
  const reset = () => {
    input.value = character.Money[coin];
    fit();
  };
  let added = false; // whether the browser's history has an entry for this visit to the field
  reset();
  input.addEventListener('focus', () => { added = false; });
  input.addEventListener('click', () => input.select());
  input.addEventListener('input', fit);
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    reset();
    input.blur();
  });
  input.addEventListener('change', () => {
    const count = Number(input.value); // nothing typed is none
    if (input.validity.badInput || !Number.isInteger(count) || count < 0 || count > MAX_COINS) {
      say(`${coin} can be a whole number from 0 to ${MAX_COINS}.`);
    } else if (count !== character.Money[coin]) {
      ownMoney = COINS.map((name) => (name === coin ? count : character.Money[name])).join(',');
      // Nothing else on the sheet depends on money, and redrawing would lose a click elsewhere on it.
      // Each press of an arrow key is a change, so only the first is something to go back from.
      show(readForm(character.Seed), { replace: added, redraw: false });
      added = true;
      say(`${coin}: ${count}.`);
    }
    reset();
  });
  return el('label', { className: 'on-line' }, dots(200), input);
}

const nameTab = () => { document.title = `${character.Name}, ${raceTitle(character.Race)} ${character.Class.Class}`; };

// The address always describes the character on screen, so it can be shared.
function show(query, { replace = false, redraw = true } = {}) {
  character = createCharacter(readOptions(query));
  const url = `?${new URLSearchParams(query)}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
  if (redraw) render();
}

function loadFromAddress() {
  const query = Object.fromEntries(new URLSearchParams(location.search));
  if (!query.seed) query.seed = createSeed();
  try {
    createCharacter(readOptions(query));
    setForm(query);
    show(query, { replace: true });
    greet();
  } catch (err) {
    if (!(err instanceof OptionError)) throw err;
    setForm({});
    show(readForm(createSeed()), { replace: true });
    say(`That link didn’t work (${err.message}), so here’s a new character.`);
  }
}

// The address may also be for the print layout.
function openAddress() {
  const printing = location.hash === PRINT_HASH;
  closePrint();
  loadFromAddress();
  if (!printing) return;
  history.replaceState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

function greet() {
  say(`${character.Name} enters the tavern.${needsScores() ? ' Roll the ability scores to finish.' : ''}`);
}

function section(title, ...children) {
  return el('section', { id: `box-${title.toLowerCase().replaceAll(' ', '-')}`, className: 'window' }, el('h3', { textContent: title }), ...children);
}

// Layout is 'stacked' (label above) or 'row' (label and colon beside, all on one line where they fit).
function facts(entries, layout = 'stacked') {
  return el('dl', { className: `facts ${layout}` }, ...entries.map(([term, value]) => el('div', {},
    el('dt', { textContent: layout === 'row' ? `${term}:` : term }), el('dd', {}, value))));
}

// A dropdown for each thing a feature asks the player to choose. The label is hidden
// when it would only repeat the feature's name.
function choiceField({ name, label, value, options: values }, title) {
  const select = el('select', { name }, ...values.map((option) => new Option(option, option, false, option === value)));
  select.addEventListener('change', () => {
    picks[name] = select.value;
    show(readForm(character.Seed));
    say(`${title}: ${select.value}.`);
    sheet.querySelector(`select[name="${name}"]`).focus();
  });
  return el('label', {}, el('span', { className: label === title ? 'visually-hidden' : '', textContent: label }), select);
}

// Each line of a description is a paragraph, or part of a list if it starts with "* ".
function describe(description) {
  const text = el('div', { className: 'trait-text' });
  for (const line of description.split('\n')) {
    if (!line.startsWith('* ')) {
      text.append(el('p', { textContent: line }));
      continue;
    }
    if (text.lastChild?.tagName !== 'UL') text.append(el('ul'));
    text.lastChild.append(el('li', { textContent: line.slice(2) }));
  }
  return text;
}

function traitList(traits, { open = false } = {}) {
  return traits.flatMap((trait) => {
    // The dropdown already says which one, so "Fighting Style: Archery" loses its ending.
    const title = trait.choices ? trait.name.split(':')[0] : trait.name;
    const choices = trait.choices
      ? el('div', { className: 'trait-choices' }, ...trait.choices.map((choice) => choiceField(choice, title))) : null;
    // An improvement is described by what was picked for it, so its dropdowns come first.
    const choicesFirst = trait.choices?.[0].name.startsWith('improvement_');
    const details = el('details', { className: 'trait', open },
      el('summary', { textContent: title }), choicesFirst ? choices : null, describe(trait.description));
    return choices && !choicesFirst ? [details, choices] : [details];
  });
}

function bonusList(bonuses, proficient, { note, expert = [] } = {}) {
  return el('ul', { className: 'bonuses' }, ...Object.entries(bonuses).map(([name, value]) => {
    const trained = proficient.includes(name);
    const doubled = expert.includes(name);
    return el('li', {},
      el('span', { className: 'mark', 'aria-hidden': 'true', textContent: doubled ? 'E' : trained ? 'X' : '' }),
      el('b', { textContent: needsScores() ? UNKNOWN : signed(value) }),
      el('span', { textContent: name }),
      trained ? el('span', { className: 'visually-hidden', textContent: doubled ? ' (expertise)' : ' (proficient)' }) : null,
      note ? el('small', { textContent: note(name) }) : null);
  }));
}

// Shows that the armour class includes a shield.
function shieldMark() {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'path');
  svg.setAttribute('viewBox', '0 0 12 14');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', 'M0 0h12v8h-1v2h-1v1h-1v1h-1v1h-1v1h-2v-1h-1v-1h-1v-1h-1v-1h-1v-2h-1zM6 2h4v6h-1v2h-1v1h-1v1h-1z');
  svg.append(path);
  return el('span', { className: 'shield-mark', title: 'Includes a shield' },
    svg, el('span', { className: 'visually-hidden', textContent: ' with a shield' }));
}

function rollScores() {
  if (rolledScores) resetDice();
  const { name, ability_priority: priority } = options.classes.find((entry) => entry.name === character.Class.Class);
  openDice({
    inOrder: form.elements.stat_generation.value === 'roll_in_order',
    className: name,
    priority,
    onDone: (scores) => {
      rolledScores = scores.join(',');
      show(readForm(character.Seed));
      say(`${character.Name} is ready.`);
      document.getElementById('roll-scores').focus();
    },
  });
}

// Until the scores are rolled, only the weapon's own dice are known.
function weaponTable(list) {
  // Phones only have room for how far a weapon can be thrown. Its properties already say that it is thrown.
  const range = (text) => (text.startsWith('Melee or ')
    ? [el('span', { className: 'melee-or', textContent: 'Melee or ' }), text.slice('Melee or '.length)] : [text]);
  const row = (weapon) => (
    el('tbody', {},
      el('tr', {},
        el('th', { scope: 'row', textContent: weapon.Name }),
        el('td', {}, ...range(weapon.Range)),
        el('td', { textContent: needsScores() ? UNKNOWN : signed(weapon['To Hit']) }),
        el('td', { textContent: needsScores() ? weapon.Dice : weapon.Damage }),
        el('td', {}, el('abbr', { title: weapon['Damage Type'], textContent: weapon['Damage Code'] })),
        el('td', { textContent: weaponProperties(weapon) }))));
  return el('table', { className: 'weapons' },
    el('thead', {}, el('tr', {}, ...['Weapon', 'Range', 'Hit', 'Damage', 'Type', 'Properties'].map((heading) => (
      el('th', { scope: 'col', textContent: heading }))))),
    ...list.map(row));
}

// A few prepared spells at a glance. The Spells tab has them all in full.
function spellSummary(spells, list) {
  const modifier = needsScores() ? null : spells['Spell attack modifier'] - character.Stats['Proficiency Bonus'];
  const row = ({ level, name, range, effect, targets }) => el('tr', {},
    el('td', {}, level ? String(level) : el('abbr', { title: 'Cantrip', textContent: 'C' })),
    el('th', { scope: 'row', textContent: name }),
    ...[range, effect, targets].map((text) => el('td', { textContent: text })));
  const rows = summariseSpells(list.filter((spell) => isReady(spells, spell)), modifier, character.Level).map(row);
  // Nothing chosen yet, so leave a line to write on.
  if (!rows.length) rows.push(el('tr', {}, el('td'), el('th', { scope: 'row' }, blank()), el('td'), el('td'), el('td')));
  const box = section('Spells', el('table', { className: 'weapons' },
    el('thead', {}, el('tr', {}, ...['Level', 'Name', 'Range', 'Effect', 'Targets'].map((heading) => (
      el('th', { scope: 'col', textContent: heading }))))),
    el('tbody', {}, ...rows)));
  box.id = 'box-spell-summary'; // the full list has the same title
  return box;
}

// What is worn or held ready. The attuned box stays blank for mundane items.
// Read down three columns: protection, weapons, then magic items.
const EQUIPPED_ORDER = ['Armour', 'Shield', 'Weapon 1', 'Weapon 2', 'Magic item 1', 'Magic item 2'];

function equippedList(slots) {
  const ordered = EQUIPPED_ORDER.map((name) => slots.find((entry) => entry.Slot === name));
  return el('dl', { className: 'equipped' }, ...ordered.map(({ Slot: slot, Item: item, Attuned: attuned }) => el('div', {},
    el('dt', { textContent: slot }),
    el('dd', {},
      onLine(item),
      el('span', { className: 'attuned' },
        el('span', { className: 'mark', 'aria-hidden': 'true', textContent: attuned ? 'X' : '' }),
        attuned ? null : el('span', { className: 'visually-hidden', textContent: 'Not ' }),
        'Attuned')))));
}

// One aspect of the character, with a button that stops rerolls changing it.
// Locking sets the matching choice in the form, so the two always agree.
// `choices` are the fields to set, ending with the one that unlocking clears.
// A row with nothing to lock stays, left blank, so the box keeps its size from one roll to the next.
function lockRow(name, value, choices, label = name) {
  if (!isSet(value)) return el('div', {}, el('dt', { textContent: label }), el('dd', {}, onLine(value)));
  const locked = Object.entries(choices).every(([field, choice]) => form.elements[field].value === choice);
  const part = label.toLowerCase().replace(/ of( the)?$/, ''); // "circle" from "Circle of the"
  const button = el('button', {
    type: 'button',
    className: 'lock',
    textContent: locked ? 'Locked' : 'Lock',
    'aria-label': `Lock ${part}`,
    'aria-pressed': locked,
  });
  button.dataset.part = name;
  button.addEventListener('click', () => {
    const changes = locked ? { [name]: '' } : choices;
    for (const [field, choice] of Object.entries(changes)) {
      form.elements[field].value = choice;
      updateDependents();
    }
    show(readForm(character.Seed));
    say(locked ? `Unlocked ${part}.` : `Locked ${part}: ${value}. Roll to change the rest.`);
    sheet.querySelector(`.lock[data-part="${name}"]`).focus();
  });
  return el('div', {}, el('dt', { textContent: label }), el('dd', {}, onLine(value), button));
}

const highestSlot = (spells) => Math.max(...Object.keys(spells.Slots));

// How many cantrips and other spells there are.
function spellCounts(cantrips, others) {
  const columns = [['Cantrips', cantrips], [highestSlot(character['Spell Casting']) > 1 ? 'Spells' : 'Level 1', others]];
  return el('table', { className: 'spell-counts' },
    el('thead', {}, el('tr', {}, ...columns.map(([title]) => el('th', { scope: 'col', textContent: title })))),
    el('tbody', {}, el('tr', {}, ...columns.map(([, count]) => el('td', { textContent: count })))));
}

// A circle to fill in as each slot is spent, under each spell level the character has slots for.
// A chef's depend on an ability score, so `waiting` says when that is still to be rolled.
function slotTable(slots, waiting) {
  const levels = Object.entries(slots);
  const row = (title, cell) => el('tr', {}, el('th', { scope: 'row', textContent: title }), ...levels.map(cell));
  return el('table', { className: 'slots' },
    el('thead', {}, row('Level', ([level]) => el('th', { scope: 'col', textContent: level }))),
    el('tbody', {},
      row('Slots', ([, count]) => (waiting ? el('td', { textContent: UNKNOWN }) : el('td', {},
        el('span', { className: 'visually-hidden', textContent: count }),
        el('div', { className: count > 4 ? 'circles many' : 'circles', 'aria-hidden': 'true' }, ...Array.from({ length: count }, () => el('span'))))))));
}

function spellcasting(spells, known) {
  const attack = spells['Spell attack modifier'];
  const modifier = attack - character.Stats['Proficiency Bonus'];
  return section('Spellcasting', facts([
    ['Ability modifier', known(`${spells.Modifier} ${signed(modifier)}`)],
    ['Attack bonus', known(signed(attack))],
    ['Save DC', known(spells['Spell save DC'])],
  ], 'row'));
}

function spellBoxes(known, list) {
  const free = (test) => list.filter((spell) => spell.granted_by && test(spell)).length;
  // Just the number once they are all chosen. Free spells are extra to what can be chosen.
  const progress = ({ chosen, most }, extra = 0) => (chosen < most ? `${chosen + extra}/${most + extra}` : most + extra);
  const { cantrips: chosenCantrips, learned, prepared } = spellProgress(character);
  const cantrips = progress(chosenCantrips, free((spell) => spell.level === 0));
  return [
    // A wizard knows what is in their book. Others who prepare spells choose from their class's whole list.
    section('Spells known', spellCounts(cantrips, learned ? progress(learned) : 'All')),
    // Cantrips never need preparing, so they are always ready.
    prepared ? section('Spells prepared', spellCounts(cantrips, known(progress(prepared, free((spell) => spell.level > 0))))) : null,
  ];
}

// How many can be prepared depends on an ability score, so before rolling only cantrips and free spells are certain.
function isReady(spells, spell) {
  return 'Prepared' in spells && needsScores() ? spell.known && (spell.level === 0 || Boolean(spell.granted_by)) : spell.prepared;
}

// Clerics, druids and artificers know every levelled spell their class has, so they only learn cantrips.
const learnsSpell = (spells, spell) => spell.level === 0 || !('Prepared' in spells) || 'Spellbook' in spells;

// Marks or unmarks a spell as known or prepared. The new lists go in the address with every other choice.
function toggleSpell(spells, spell, kind) {
  const chosen = character['Spell List'].filter((entry) => !entry.granted_by && !entry.once_a_day);
  const lists = {
    known: chosen.filter((entry) => entry.known && learnsSpell(spells, entry)),
    prepared: chosen.filter((entry) => entry.prepared && entry.level > 0),
  };
  const adding = !lists[kind].includes(spell);
  if (adding) {
    const most = kind === 'prepared' ? spells.Prepared
      : spell.level === 0 ? spells.Cantrips : spells.Known ?? spells.Spellbook;
    if (lists[kind].filter((entry) => !entry.level === !spell.level).length >= most) {
      say(`Already at ${most} ${spell.level === 0 ? 'cantrips' : highestSlot(spells) > 1 ? 'spells' : 'level 1 spells'} ${kind}. Unmark one to swap it.`);
      return;
    }
    lists[kind].push(spell);
  } else {
    lists[kind] = lists[kind].filter((entry) => entry !== spell);
    // A spell that isn't known can't be prepared either.
    if (kind === 'known') lists.prepared = lists.prepared.filter((entry) => entry !== spell);
  }
  picks.known = joinNames(lists.known.map((entry) => entry.name));
  if ('Prepared' in spells && !needsScores()) picks.prepared = joinNames(lists.prepared.map((entry) => entry.name));
  show(readForm(character.Seed), { replace: true });
  say(`${spell.name}: ${adding ? '' : 'not '}${kind}.`);
  // The card may have moved, or gone if only prepared spells are showing.
  const button = [...sheet.querySelectorAll('.toggle')].find((entry) => entry.dataset.toggle === `${kind} ${spell.name}`)
    ?? document.getElementById('show-prepared');
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: 'nearest' });
}

const mark = (on) => el('span', { className: 'mark', 'aria-hidden': 'true', textContent: on ? 'X' : '' });

function spellToggle(spells, spell, kind) {
  const button = el('button', {
    type: 'button',
    className: 'toggle',
    'aria-label': `${kind === 'known' ? 'Known' : 'Prepared'}: ${spell.name}`,
    'aria-pressed': spell[kind],
  }, kind === 'known' ? 'Known' : 'Prepared', mark(spell[kind]));
  button.dataset.toggle = `${kind} ${spell.name}`;
  button.addEventListener('click', () => toggleSpell(spells, spell, kind));
  return button;
}

// What the player can mark on a spell. Known cantrips are always prepared, and so is
// everything a class that doesn't prepare spells knows, so those only say Known.
function spellMarks(spells, spell) {
  if (!spells.Modifier) return null;
  const marks = [];
  if (spell.granted_by) {
    marks.push(el('span', { textContent: spell.level && 'Prepared' in spells ? 'Always prepared' : 'Always known' }));
  } else if (spell.once_a_day) {
    marks.push(el('span', { textContent: 'Once a day' }));
  } else {
    if (learnsSpell(spells, spell)) marks.push(spellToggle(spells, spell, 'known'));
    if (spell.level && spell.known && 'Prepared' in spells) {
      // How many can be prepared isn't known until the scores are rolled.
      marks.push(needsScores() ? el('span', { className: 'waiting' }, 'Prepared', mark(false)) : spellToggle(spells, spell, 'prepared'));
    }
  }
  return el('div', { className: 'marks' }, ...marks);
}

function spellCard(spells, spell) {
  const card = el('li', { className: 'spell-card' },
    el('div', { className: 'card-head' }, el('h5', { textContent: spell.name }), spellMarks(spells, spell)),
    el('dl', {}, ...spellDetails(spells, spell).map(([term, value]) => el('div', {}, el('dt', { textContent: term }), el('dd', { textContent: value })))),
    el('p', { textContent: spell.description }),
    spell.granted_by || spell.from_subclass
      ? el('p', { className: 'origin', textContent: `From ${spell.granted_by || character.Class['Sub-Class']}` }) : null);
  // Printing leaves out spells that aren't known, and can leave out those that aren't prepared.
  card.dataset.known = spell.known;
  card.dataset.ready = isReady(spells, spell);
  return card;
}

// Set into the frame opposite the title.
function preparedFilter() {
  const button = el('button', { type: 'button', id: 'show-prepared', 'aria-pressed': onlyPrepared }, 'Show prepared', mark(onlyPrepared));
  button.addEventListener('click', () => {
    onlyPrepared = !onlyPrepared;
    render();
    say(onlyPrepared ? 'Showing only prepared spells.' : 'Showing every spell.');
    document.getElementById('show-prepared').focus({ preventScroll: true });
  });
  return button;
}

// Every spell under a heading for its level. The list is already in order of level, then name.
function spellList(spells, list) {
  const prepares = 'Prepared' in spells;
  // How many can be prepared depends on an ability score, so nothing is marked before rolling.
  const waiting = prepares && needsScores();
  const notes = [];
  if (character.Class.Class === 'Chef') notes.push('Each spell slot is one recipe to make during a long rest. Choose any you know, more than once if you like.');
  else if (spells.Modifier && !prepares) notes.push(`Every spell a ${character.Class.Class} knows is always prepared.`);
  if (waiting) notes.push('Roll the ability scores to see which spells are prepared.');
  if ('Spellbook' in spells) notes.push('Rituals can be cast from the spellbook without being prepared.');
  const filtered = Boolean(spells.Modifier) && onlyPrepared;
  const shown = filtered ? list.filter((spell) => isReady(spells, spell)) : list;
  if (!shown.length) notes.push('Nothing is prepared yet.');
  const levels = [...new Set(shown.map((spell) => spell.level))];
  const box = section('Spells',
    spells.Modifier ? preparedFilter() : null,
    notes.length ? el('p', { className: 'spell-note', textContent: notes.join(' ') }) : null,
    ...levels.flatMap((level) => [
      el('h4', { textContent: level ? `Level ${level}` : 'Cantrips' }),
      el('ul', { className: 'spell-cards' }, ...shown.filter((spell) => spell.level === level)
        .map((spell) => spellCard(spells, spell))),
    ]));
  box.classList.add('spell-list');
  return box;
}

// Groups start closed. The trait class keeps them as the player left them when the sheet is redrawn.
function glossary() {
  return section('Glossary', ...Object.entries(GLOSSARY).map(([group, terms]) => el('details', { className: 'trait' },
    el('summary', { textContent: group }), facts(Object.entries(terms)))));
}

// ---------- Tabs ----------
// Every panel stays in the page, so that printing can include them all.
const TABS = ['Core', 'Equipment', 'Features', 'Spells', 'Character', 'About'];
let currentTab = TABS[0];

function panel(name, ...children) {
  const id = name.toLowerCase();
  const element = el('div', { id: `panel-${id}`, className: 'panel', hidden: name !== currentTab }, ...children);
  element.setAttribute('role', 'tabpanel');
  element.setAttribute('aria-labelledby', `tab-${id}`);
  return element;
}

function openTab(name) {
  currentTab = name;
  for (const tab of sheet.querySelectorAll('[role="tab"]')) {
    const selected = tab.textContent === name;
    tab.setAttribute('aria-selected', selected);
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
  }
}

function tabBar() {
  const tabs = TABS.map((name) => {
    const id = name.toLowerCase();
    const tab = el('button', { type: 'button', id: `tab-${id}`, textContent: name, tabIndex: name === currentTab ? 0 : -1 });
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', name === currentTab);
    tab.setAttribute('aria-controls', `panel-${id}`);
    tab.addEventListener('click', () => openTab(name));
    return tab;
  });
  const bar = el('div', { className: 'tabs' }, ...tabs);
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Character sheet');
  bar.addEventListener('keydown', (event) => {
    const from = tabs.indexOf(event.target);
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (from < 0 || to === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    openTab(next.textContent);
    next.focus();
  });
  return bar;
}

function render() {
  const c = character;
  const { Race: race, 'Sub-Race': subrace } = c.Race;
  const { Class: charClass, 'Sub-Class': subclass } = c.Class;
  const spells = c['Spell Casting'];
  nameTab();

  // Blanks a value that can't be known until the scores are rolled.
  const known = (value) => (needsScores() ? UNKNOWN : value);

  const rollButton = usesDice() ? el('button', {
    type: 'button',
    id: 'roll-scores',
    className: needsScores() ? 'wanted' : '',
    textContent: needsScores() ? 'Roll scores' : 'Reroll scores',
  }) : null;
  rollButton?.addEventListener('click', rollScores);

  const abilities = el('ul', { className: 'abilities' }, ...ABILITIES.map((name) => {
    const score = c['Ability Scores'][name];
    return el('li', {},
      el('div', { className: 'score' }, el('span', { textContent: name }), ' ', el('span', { textContent: known(score) })),
      el('b', { className: 'octagon' }, el('span', { className: 'octagon', textContent: known(signed(Math.floor((score - 10) / 2))) })));
  }));

  const stats = c.Stats;
  const hasShield = c.Equipped.some(({ Slot: slot, Item: item }) => slot === 'Shield' && isSet(item));
  const vitals = el('dl', { className: 'vitals' }, ...[
    [el('abbr', { title: 'Armour class', textContent: 'AC' }), known(stats['Armour Class']), hasShield ? shieldMark() : null],
    ['Initiative', known(signed(stats.Initiative))],
    ['Speed', known(`${stats.Speed}ft`)],
  ].map(([term, value, mark = null]) => el('div', { className: 'box' },
    el('dt', {}, term), el('dd', {}, String(value), mark))),
  // The first half of each is left empty to write in.
  ...[
    ['Hit points', 'Current', 'Max', known(stats['Max Health'])],
    [`Hit dice d${stats['Hit Die']}`, 'Used', 'Total', c.Level],
  ].map(([term, now, most, value]) => el('div', { className: 'box tally' },
    el('dt', { textContent: term }),
    el('dd', {}, el('span', { className: 'visually-hidden', textContent: 'Blank' }), el('small', { textContent: now })),
    el('dd', {}, el('span', { textContent: value }), el('small', { textContent: most })))));

  const look = Object.entries(c.Appearance).filter(([, value]) => isSet(value));

  const appearance = section('Appearance', facts(look));
  appearance.classList.add('appearance');

  const proficiencies = section('Proficiencies', facts([
    ['Weapons and armour', c.Proficiencies.join(', ') || blank()],
    ['Tools', c['Tool Proficiencies'].join(', ') || blank()],
    ['Languages', c.Languages.join(', ')],
  ]));

  // A spellcaster's first printed page has no room for this across the right, so it is printed under the skills.
  const printedProficiencies = proficiencies.cloneNode(true);
  printedProficiencies.id = 'printed-proficiencies';

  // An empty box in whatever space is left under the proficiencies, on screen and in print.
  const notes = el('div', { className: 'notes' }, section('Notes'));
  const printedNotes = notes.cloneNode(true);
  printedNotes.firstChild.id = 'printed-notes';

  // Kept in their own wrapper so that printing can start them on the second page.
  const features = (...groups) => el('div', { className: 'features' }, ...groups
    .filter(([, traits]) => traits.length)
    .map(([title, traits]) => section(title, ...traitList(traits, { open: true }))));

  const about = section('About', ...traitList([
    { name: raceTitle(c.Race), description: c.Race.Description },
    { name: charClass, description: c.Class.Description },
    { name: c.Background.Name, description: c.Background.Description },
    { name: c.Alignment.Alignment, description: c.Alignment.Description },
  ], { open: true }));
  about.classList.add('about');

  // Changing something shouldn't open or close descriptions the player has already set.
  const wasOpen = new Map([...sheet.querySelectorAll('.trait')].map((trait) => [trait.firstChild.textContent, trait.open]));

  sheet.replaceChildren(
    el('header', { className: 'window' },
      el('div', { className: 'title' },
        el('dl', { className: 'level' }, el('dt', { textContent: 'Level' }), el('dd', {}, levelField())),
        el('div', { className: 'naming' }, el('h2', {}, nameField()), newNameButton())),
      el('dl', { className: 'locks' },
        // A subrace is part of the race's name, so the two are locked together.
        lockRow('race', raceTitle(c.Race), { race, ...(isSet(subrace) && { subrace }) }, 'Race'),
        lockRow('class', charClass, { class: charClass }, 'Class'),
        lockRow('subclass', subclassName(subclass), { class: charClass, subclass }, subclassLabel(charClass, subclass)),
        lockRow('background', c.Background.Name, { background: c.Background.Name }, 'Background'),
        lockRow('alignment', c.Alignment.Alignment, { alignment: c.Alignment.Alignment }, 'Alignment'))),
    tabBar(),
    panel('Core',
      el('div', { className: 'numbers' },
        el('h3', { className: 'visually-hidden', textContent: 'Ability scores' }),
        el('div', { className: 'ability-side' }, rollButton, abilities),
        section('Saving throws', bonusList(c['Saving Throws'], c['Proficient Saves'])),
        section('Skills', bonusList(c.Skills, c['Proficient Skills'], {
          note: (skill) => SKILLS[skill].slice(0, 3),
          expert: c['Expert Skills'],
        })),
        printedProficiencies,
        printedNotes),
      el('div', { className: 'beside' },
        el('div', { className: 'combat-row' },
          section('Combat', vitals),
          section('Other stats', facts([
            ['Proficiency bonus', signed(stats['Proficiency Bonus'])],
            ['Passive Perception', known(stats['Passive Perception'])],
            ['Passive Insight', known(stats['Passive Insight'])],
          ], 'pairs'))),
        section('Weapons', weaponTable(c.Weapons)),
        spells.Modifier ? spellcasting(spells, known) : null,
        spells.Modifier ? spellSummary(spells, c['Spell List']) : null,
        spells.Modifier ? section('Spell slots', slotTable(spells.Slots, charClass === 'Chef' && needsScores())) : null,
        proficiencies,
        notes)),
    panel('Equipment',
      section('Equipped', equippedList(c.Equipped)),
      section('Money', el('dl', { className: 'money' }, ...COINS.map((coin) => (
        el('div', {}, el('dt', { textContent: `${coin}:` }), el('dd', {}, coinField(coin))))))),
      section('Backpack', el('ul', { className: 'items' },
        ...c.Backpack.map((item) => el('li', { textContent: item }))))),
    panel('Features',
      features(['Racial traits', c['Racial Abilities']], ['Background features', [c['Background Feature']]]),
      features(['Class features', c['Class Abilities']])),
    panel('Spells',
      ...(spells.Modifier ? [...spellBoxes(known, c['Spell List']), spellList(spells, c['Spell List'])] : [
        el('p', {
          className: 'no-spells',
          textContent: `A level ${c.Level} ${charClass} doesn’t cast spells${c['Spell List'].length ? ', but does get this from their race' : ''}.`,
        }),
        c['Spell List'].length ? spellList(spells, c['Spell List']) : null,
      ])),
    panel('Character',
      appearance,
      section('Personality', facts([
        ['Trait', c.Personality['Personality Trait']],
        ['Ideal', c.Personality.Ideals],
        ['Bond', c.Personality.Bond],
        ['Flaw', c.Personality.Flaws],
      ])),
      section('Portrait')),
    panel('About', about, glossary()),
  );
  for (const trait of sheet.querySelectorAll('.trait')) {
    trait.open = wasOpen.get(trait.firstChild.textContent) ?? trait.open;
  }
}

// ---------- Saved characters ----------

// Leaves out anything damaged, which would stop the whole page.
const isSaved = (entry) => typeof entry?.name === 'string' && Boolean(entry.query) && typeof entry.query === 'object';

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_KEY));
    return Array.isArray(saved) ? saved.filter(isSaved) : [];
  } catch {
    return [];
  }
}

function writeSaved(saved) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    return true;
  } catch {
    say('This browser won’t let the page save characters.');
    return false;
  }
}

function renderSaved() {
  const saved = readSaved();
  document.getElementById('saved').hidden = !saved.length;
  document.getElementById('saved-list').replaceChildren(...saved.map((entry) => {
    const link = el('a', { href: `?${new URLSearchParams(entry.query)}` },
      el('b', { textContent: entry.name }), el('span', { textContent: entry.summary ?? '' }));
    const remove = el('button', { type: 'button', textContent: 'Remove', 'aria-label': `Remove ${entry.name}` });
    remove.addEventListener('click', () => {
      const key = JSON.stringify(entry.query);
      if (writeSaved(readSaved().filter((other) => JSON.stringify(other.query) !== key))) renderSaved();
    });
    return el('li', {}, link, remove);
  }));
}

// ---------- Events ----------

form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearScores();
  picks = {};
  ownName = '';
  ownMoney = '';
  level = 1;
  updateDependents();
  show(readForm(createSeed()));
  if (needsScores()) openTab('Core');
  greet();
});

// Changing a choice adjusts the current character rather than rolling a new one.
form.addEventListener('change', (event) => {
  if (event.target.name === 'stat_generation') clearScores();
  if (event.target.name === 'exotic') fillRaces();
  // A new way of picking spells starts afresh.
  if (event.target.name === 'spells') for (const name of SPELL_PICKS) delete picks[name];
  updateDependents();
  show(readForm(character.Seed));
  if (event.target.name === 'stat_generation' && needsScores()) {
    openTab('Core');
    say('Roll the ability scores to finish.');
  }
});

document.getElementById('clear').addEventListener('click', () => {
  setForm({ level, name: ownName, money: ownMoney });
  show(readForm(character.Seed));
});

document.getElementById('level-up').addEventListener('click', levelUp);
sheet.addEventListener('mousedown', () => { pressed = true; });
document.addEventListener('mouseup', () => { pressed = false; });

document.getElementById('save').addEventListener('click', () => {
  const query = readForm(character.Seed);
  const saved = readSaved();
  if (saved.some((entry) => JSON.stringify(entry.query) === JSON.stringify(query))) {
    say(`${character.Name} is already saved.`);
    return;
  }
  const summary = `${raceTitle(character.Race)} ${character.Class.Class}${level > 1 ? `, level ${level}` : ''}`;
  if (writeSaved([{ name: character.Name, summary, query }, ...saved])) {
    renderSaved();
    say(`Saved ${character.Name} in this browser.`);
  }
});

document.getElementById('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    say('Link copied.');
  } catch {
    say('Couldn’t copy. Copy the address from the address bar instead.');
  }
});

// ---------- Printing ----------
// The layout has an address of its own, so the browser's Back button returns to the sheet.
const PRINT_HASH = '#print';
const printCheck = document.getElementById('print-check');
let unfinished = []; // what the check before printing found

function startPrint() {
  unfinished = outstanding(character, { unrolled: needsScores() });
  if (!unfinished.length) {
    goToPrint();
    return;
  }
  document.getElementById('print-check-list').replaceChildren(...unfinished.map(({ text }) => el('li', { textContent: text })));
  printCheck.showModal();
}

function goToPrint() {
  history.pushState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

// The layout has its own way to leave out what isn't prepared, so it needs every spell.
function renderEverySpell() {
  const filtered = onlyPrepared;
  onlyPrepared = false;
  render();
  onlyPrepared = filtered;
}

function showPrint() {
  renderEverySpell();
  openPrint({ sheet, seed: character.Seed, prepares: 'Prepared' in character['Spell Casting'], onlyPrepared, say });
}

document.getElementById('print-anyway').addEventListener('click', () => {
  printCheck.close();
  goToPrint();
});
document.getElementById('print-fix').addEventListener('click', () => {
  printCheck.close();
  openTab(unfinished[0].tab);
  document.getElementById(`tab-${unfinished[0].tab.toLowerCase()}`).focus();
});
document.getElementById('print-back').addEventListener('click', () => {
  history.replaceState(null, '', location.search);
  closePrint();
  render();
  say(`Back to ${character.Name}.`);
  document.getElementById('print').focus();
});

function saveFile(text, type, extension) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const fileName = `${character.Name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${extension}`;
  el('a', { href: url, download: fileName }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  say(`Downloaded ${fileName}.`);
}

async function savePicture() {
  say('Making the picture.');
  try {
    await ready();
    renderEverySpell();
    const picture = printPicture({ sheet, seed: character.Seed, prepares: 'Prepared' in character['Spell Casting'], onlyPrepared: false, say });
    render();
    saveFile(await picture, 'image/png', 'png');
  } catch (error) {
    console.error(error);
    say('This browser couldn’t make the picture. Try PDF instead.');
  }
}

const DOWNLOADS = {
  json: () => saveFile(JSON.stringify(character, null, 2), 'application/json', 'json'),
  // The browser makes the PDF, from the same layout as printing.
  pdf: startPrint,
  png: savePicture,
  markdown: () => saveFile(toMarkdown(character), 'text/markdown', 'md'),
};

const downloadButton = document.getElementById('download');
const downloadMenu = document.getElementById('download-menu');
const downloadItems = [...downloadMenu.children];

function toggleDownloads(open) {
  downloadMenu.hidden = !open;
  downloadButton.setAttribute('aria-expanded', open);
}

downloadButton.addEventListener('click', () => {
  if (needsScores()) {
    say('Roll the ability scores before downloading.');
    return;
  }
  toggleDownloads(downloadMenu.hidden);
  if (!downloadMenu.hidden) downloadItems[0].focus();
});

for (const item of downloadItems) {
  item.addEventListener('click', () => {
    toggleDownloads(false);
    downloadButton.focus();
    DOWNLOADS[item.dataset.format]();
  });
}

// While the menu is open, its own letters come before the shortcuts for the whole page.
downloadMenu.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const from = downloadItems.indexOf(event.target);
  const to = { ArrowUp: from - 1, ArrowDown: from + 1, Home: 0, End: downloadItems.length - 1 }[event.key];
  const chosen = downloadItems.find((item) => item.textContent[0].toLowerCase() === event.key.toLowerCase());
  if (to !== undefined) downloadItems[(to + downloadItems.length) % downloadItems.length].focus();
  else if (chosen) chosen.click();
  else if (event.key === 'Escape') {
    toggleDownloads(false);
    downloadButton.focus();
  } else return;
  event.preventDefault();
  event.stopPropagation();
});

// Clicking or tabbing away closes it.
document.addEventListener('click', (event) => {
  if (!event.target.closest('.dropdown')) toggleDownloads(false);
});
downloadMenu.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !event.relatedTarget.closest('.dropdown')) toggleDownloads(false);
});

document.getElementById('print').addEventListener('click', startPrint);

// Single-key commands, except while a choice is being made from a list.
document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (document.querySelector('dialog[open]')) return;
  if (event.target.closest('select, input:not([type="checkbox"]), [contenteditable]')) return;
  const id = (isPrinting() ? PRINT_SHORTCUTS : SHORTCUTS)[event.key.toLowerCase()];
  if (id) document.getElementById(id).click();
});

// The button is named after the mode it switches to, not the one in use.
const otherMode = () => (document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
const nameMode = () => { document.getElementById('other-mode').textContent = otherMode() === 'light' ? 'Light' : 'Dark'; };
nameMode();
document.getElementById('mode').addEventListener('click', () => {
  document.documentElement.dataset.theme = otherMode();
  nameMode();
  try {
    localStorage.setItem('theme', document.documentElement.dataset.theme);
  } catch {
    // Storage is blocked, so the choice lasts until the page is closed.
  }
});

window.addEventListener('popstate', openAddress);

fillRaces();
fillSelect('class', options.classes.map((entry) => entry.name));
fillSelect('background', [...options.backgrounds].sort());
fillSelect('alignment', options.alignments);
renderSaved();
openAddress();
