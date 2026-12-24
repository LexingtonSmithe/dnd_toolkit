// The page draws what the generator makes. The rules are all in generator/, which the API runs too.
import {
  box, bracketButton, copyLink, createSaved, createTabs, el, facts, lockRow, recall, saveFile, say, section,
  setupMenu, setupMode, setupShortcuts, store, titleField,
} from './kit/kit.js';
import { describeOptions, ParamError, parse } from './generator/params.js';
import { maxRooms, openMap, REACH } from './generator/map.js';
import { mapKey, toSvg } from './generator/map-svg.js';
import { makeEditable } from './map-editor.js';
import { newSeed } from './generator/random.js';
import { generateOneShot } from './generator/oneshot.js';
import { scripts as templates } from './generator/tables.js';
import { toMarkdown } from './markdown.js';

const FIELDS = ['level', 'partySize', 'danger', 'threat', 'setting', 'faction', 'goal', 'time', 'hazard', 'challenge', 'reward'];
const WORDING_KEY = 'one-shot-wording';
const NEW_LABEL = { guardian: 'New guards', challenge: 'New challenge', setback: 'New setback', climax: 'New fight', reward: 'New ending' };

const form = document.getElementById('options');
const sheet = document.getElementById('sheet');
// Each tab has everything needed to run that room.
const tabs = createTabs({ guardian: '1 Entrance', challenge: '2 Challenge', setback: '3 Setback', climax: '4 Climax', reward: '5 Ending', map: 'Map' }, 'Rooms and map');

const { oneshots: options, maps: mapOptions } = describeOptions();
// The map's own choices, by their names in the address.
const MAP_FIELDS = { mapWidth: 'width', mapHeight: 'height', mapEnvironment: 'environment', mapOrigin: 'origin', mapRooms: 'rooms', mapHatching: 'hatching', mapShadow: 'shadow', mapSeed: 'seed', mapEdits: 'edits' };
// The scripts as they come. One outro covers both endings here, with only the outcome changing.
const standard = { intro: templates.intro, outro: templates.outro.success.replace('{{goalSuccess}}', '{{outcomeText}}') };
let shot; // the one-shot on screen
let title = ''; // the DM's own title, if they have typed one
let picks = {}; // rooms swapped for a particular entry
let rerolls = {}; // how many times each part has been rolled again
let map; // the map on screen
let mapParams; // what it was made from
let mapEditor; // the rules for changing it by hand
let mapVoids = 0; // spaces closed off with no way in
let mapCutOff = 0; // rooms that can't be reached from the way in
let mapTool = 'edit'; // or 'stairs' or 'slope'
let mapQuery = {}; // its choices, as they are in the address

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const optionName = (field, id) => options[field].options.find((option) => option.id === id).name;
const isPinned = (field) => options[field].default === null && form.elements[field].value !== '';

// ---------- Choices ----------

function buildFields() {
  const field = (name) => {
    const { label, type, min, max, options: list, default: usual } = options[name];
    const values = type === 'integer'
      ? Array.from({ length: max - min + 1 }, (_, i) => new Option(min + i, min + i))
      : list.map((entry) => new Option(entry.name, entry.id));
    const select = el('select', { name }, ...(usual === null ? [new Option('Random', '')] : []), ...values);
    if (usual !== null) select.value = usual;
    return el('label', {}, `${label} `, select);
  };
  document.getElementById('fields').replaceChildren(...FIELDS.map(field), el('div', { className: 'more' },
    el('button', { type: 'button', id: 'clear', textContent: 'Clear choices' })));
  document.getElementById('clear').addEventListener('click', () => {
    setForm(mapQuery); // the map has choices of its own
    show(readForm(shot.seed), { message: 'Choices cleared.' });
  });
}

function readForm(seed) {
  const query = {};
  if (seed) query.seed = seed;
  if (title) query.title = title;
  for (const name of FIELDS) {
    const { value } = form.elements[name];
    if (value && value !== String(options[name].default)) query[name] = value;
  }
  Object.assign(query, picks);
  const again = Object.entries(rerolls).map(([part, count]) => `${part}:${count}`).join(',');
  if (again) query.rerolls = again;
  return { ...query, ...mapQuery };
}

function setForm(query) {
  title = query.title ?? '';
  mapQuery = Object.fromEntries(Object.entries(query).filter(([name]) => Object.hasOwn(MAP_FIELDS, name)));
  picks = Object.fromEntries(Object.entries(query).filter(([name]) => name.endsWith('Pick')));
  rerolls = Object.fromEntries((query.rerolls ?? '').split(',').filter(Boolean).map((part) => part.split(':')).map(([part, count]) => [part, Number(count)]));
  for (const name of FIELDS) form.elements[name].value = query[name] ?? options[name].default ?? '';
}

// ---------- Showing a one-shot ----------

/** The address always describes what is on screen, so it can be shared. Returns false if the choices don't work. */
function show(query, { message, replace = false, focus } = {}) {
  const wording = {};
  const [forShot, forMap] = [{}, {}];
  for (const [name, value] of Object.entries(query)) {
    if (Object.hasOwn(MAP_FIELDS, name)) forMap[MAP_FIELDS[name]] = value;
    else forShot[name] = value;
  }
  if (introBox.value.trim() && introBox.value !== standard.intro) wording.introTemplate = introBox.value;
  if (outroBox.value.trim() && outroBox.value !== standard.outro) wording.outroTemplate = outroBox.value;
  try {
    const nextShot = generateOneShot(parse('oneshots', { ...forShot, ...wording }));
    // Until it is rolled again by itself, the map comes from the same seed as the one-shot.
    mapParams = parse('maps', { seed: nextShot.seed, ...forMap });
    ({ map, editor: mapEditor, voids: mapVoids, cutOff: mapCutOff } = openMap(mapParams));
    shot = nextShot;
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    // Every allowed value is too much for the status line, so this only names what was wrong.
    say(`Not valid: ${Object.keys(error.fields).map((name) => ((options[name] ?? mapOptions[name])?.label ?? name).toLowerCase()).join(', ')}.`);
    return false;
  }
  const url = `?${new URLSearchParams({ ...query, seed: shot.seed })}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
  render();
  say(typeof message === 'function' ? message() : message ?? '');
  if (focus) sheet.querySelector(focus)?.focus();
  return true;
}

const begins = () => `${shot.title} begins. The party is ${shot.setup.patron.name}’s last hope.`;

function openAddress() {
  const query = Object.fromEntries(new URLSearchParams(location.search));
  setForm(query);
  if (show(query, { replace: true, message: begins })) return;
  const reason = document.getElementById('status').textContent;
  setForm({});
  show({}, { replace: true, message: () => `That link didn’t work (${reason.replace(/\.$/, '')}), so here’s a new one-shot.` });
}

function reroll(part) {
  rerolls[part] = ((rerolls[part] ?? 0) + 1) % 1000;
}

const wide = (element) => {
  element.classList.add('wide');
  return element;
};
const lead = (label, text) => el('p', { className: 'lead' }, el('b', { textContent: `${label}: ` }), text);
const readAloud = (text) => el('div', { className: 'read' }, ...text.split(/\n{2,}/).map((part) => el('p', { textContent: part })));

function levelField() {
  const select = el('select', { 'aria-label': 'Party level' }, ...options.level.options.map(({ id }) => new Option(id, id)));
  select.value = String(shot.settings.level);
  select.addEventListener('change', () => changeLevel(select.value));
  return select;
}

function changeLevel(level) {
  form.elements.level.value = level;
  const before = shot.rooms[3].encounter.enemies[0].name;
  show(readForm(shot.seed), {
    focus: '.level select',
    message: () => {
      const now = shot.rooms[3].encounter.enemies.find((enemy) => enemy.leader).name;
      return `Now for level ${level}.${now === before ? '' : ` ${now} leads the last fight.`}`;
    },
  });
}

function lock(label, field, value, id) {
  const locked = isPinned(field);
  return lockRow({
    label, value, locked,
    onToggle: () => {
      form.elements[field].value = locked ? '' : id;
      show(readForm(shot.seed), {
        message: locked ? `Unlocked ${label.toLowerCase()}.` : `Locked ${label.toLowerCase()}: ${value}. Generate to change the rest.`,
        focus: `.lock[data-part="${label}"]`,
      });
    },
  });
}

function header() {
  const { setup } = shot;
  const newTitle = el('button', { type: 'button', id: 'new-name', textContent: 'New title' });
  newTitle.addEventListener('click', () => {
    title = '';
    reroll('title');
    show(readForm(shot.seed), { message: () => `Now called ${shot.title}.`, focus: '#new-name' });
  });
  return el('header', { className: 'window' },
    el('div', { className: 'title' },
      el('dl', { className: 'level' }, el('dt', { textContent: 'Level' }), el('dd', {}, levelField())),
      el('div', { className: 'naming' }, el('h2', {}, titleField({
        value: shot.title, label: 'Title', max: options.title.max,
        onChange: (typed) => {
          title = typed;
          show(readForm(shot.seed), { message: () => `Now called ${shot.title}.` });
        },
      })), newTitle)),
    el('dl', { className: 'locks' },
      lock('Goal', 'goal', setup.goal.name, setup.goal.id),
      lock('Setting', 'setting', setup.setting.name, setup.setting.id),
      lock('Enemies', 'faction', setup.faction.name, setup.faction.id)));
}

// How dangerous it all is, for checking at the table.
function threatBox() {
  const { settings, difficulty, rooms } = shot;
  const minutes = rooms.reduce((total, room) => total + room.minutes, 20); // with time for the scripts
  return section('Threat',
    el('dl', { className: 'boxes' }, box('Players', settings.partySize), box('Usual DC', difficulty.dc),
      box('Hours', Math.ceil(minutes / 30) / 2)),
    facts([[`${optionName('danger', settings.danger)} danger, ${settings.threat.name.toLowerCase()}`, settings.threat.summary]]));
}

// A lock for something that belongs to one room.
const roomLock = (...args) => el('dl', { className: 'locks' }, lock(...args));

function premiseBox({ time }) {
  const { goal, faction, setting, villain } = shot.setup;
  return section('The premise', roomLock('Time', 'time', time.name, time.id), facts([
    ['What is going on', `${faction.name} have taken over the ${setting.name.toLowerCase()}.`],
    ['What they want', `${goal.name}. ${goal.stakes}`],
    ['Who is behind it', `${villain.name}, ${villain.occupation}. They are in room 4.`],
  ]));
}

function enemyTable(encounter) {
  return el('table', { className: 'table' },
    el('thead', {}, el('tr', {}, ...['Enemy', 'No.', 'CR', 'Stat block'].map((heading) => el('th', { scope: 'col', textContent: heading })))),
    el('tbody', {}, ...encounter.enemies.map((enemy) => el('tr', {},
      el('th', { scope: 'row', textContent: `${enemy.name}${enemy.leader ? ' (leads)' : ''}` }),
      el('td', { textContent: enemy.count }), el('td', { textContent: enemy.cr }),
      el('td', { textContent: `${enemy.statblock}${enemy.inSrd ? '' : ' (not in SRD)'}` })))));
}

function enemyBox({ encounter, villainRole }) {
  return wide(section('Enemies', el('div', { className: 'stack' },
    enemyTable(encounter),
    villainRole ? el('p', { textContent: villainRole }) : null,
    encounter.notes.length ? el('p', { textContent: encounter.notes.join(' ') }) : null)));
}

// The dropdown swaps in one particular entry. The button rolls another.
function swap(room) {
  const { name, value, options: list } = room.choice;
  const select = el('select', { name, 'aria-label': `Room ${room.number}: choose` }, ...list.map((entry) => new Option(entry.name, entry.id)));
  select.value = value;
  select.addEventListener('change', () => {
    picks[name] = select.value;
    show(readForm(shot.seed), { message: `Room ${room.number}: ${select.selectedOptions[0].text}.`, focus: `select[name="${name}"]` });
  });
  const another = bracketButton(NEW_LABEL[room.key], () => {
    delete picks[name];
    reroll(room.key);
    // The next roll can be the very one that was swapped in by hand.
    const settings = { message: `Room ${room.number} rolled again.`, focus: `[data-new="${room.key}"]` };
    if (show(readForm(shot.seed), settings) && shot.rooms[room.number - 1].choice.value === value) {
      reroll(room.key);
      show(readForm(shot.seed), { ...settings, replace: true });
    }
  });
  another.dataset.new = room.key;
  return el('div', { className: 'swap' }, select, another);
}

// What happens in the room. Who is there goes in boxes of their own underneath.
function eventBox(room) {
  const { encounter, challenge, setback, reward, hazard } = room;
  const parts = [];
  if (hazard) parts.push(roomLock('Hazard', 'hazard', hazard.category, hazard.id));
  if (room.readAloud) parts.push(readAloud(room.readAloud));
  if (encounter) {
    parts.push(el('p', { textContent: encounter.tactic.text }));
    if (encounter.specialRule) parts.push(el('p', { className: 'rule' }, el('b', { textContent: `${encounter.threat.name}: ` }), encounter.specialRule));
  }
  if (room.clue) parts.push(lead('Clue', room.clue));
  if (challenge) {
    parts.push(el('p', { textContent: challenge.text }), ...(challenge.type === 'puzzle'
      ? [lead('Solution', challenge.solution), lead('Hints', challenge.hints.join(' ')), lead('If they get stuck', challenge.skip)]
      : [lead('Win them over', challenge.approach), lead('If it goes badly', challenge.fail)]));
  }
  if (setback) parts.push(el('p', { textContent: setback.text }), lead('Way out', setback.out), lead('Cost', setback.cost));
  // Most setbacks already say what the hazard does.
  if (hazard && !JSON.stringify(setback).includes(hazard.effect)) parts.push(lead(capital(hazard.name), capital(hazard.effect)));
  if (reward) parts.push(el('p', { textContent: reward.text }), lead('Treasure', reward.treasure), lead('Next adventure', reward.hook));
  return section(room.name, el('div', { className: 'stack' }, swap(room), ...parts));
}

const people = (entries) => {
  const list = facts(entries);
  list.classList.add('person');
  return list;
};

function personBox(role, part, person, name) {
  const another = bracketButton(name, () => {
    reroll(part);
    show(readForm(shot.seed), {
      message: () => `Meet ${(part === 'person' ? shot.rooms[1].challenge.npc : shot.setup[part]).name}.`, focus: `[data-new="${part}"]`,
    });
  });
  another.dataset.new = part;
  return section(role, el('div', { className: 'stack' },
    el('p', { textContent: `${person.name}, ${person.ancestry} ${person.occupation}` }), el('div', {}, another),
    people([
      ['Looks', `${capital(person.look)}.`],
      ['Mood', `${person.mood.name}. ${person.mood.text}.`],
      ['Play them', `${capital(person.mannerism)}.`],
      [{ villain: 'Why here', patron: 'Their stake' }[part] ?? 'Why they are here', `${capital(person.connection)}.`],
      ['Wants', `${capital(person.want)}.`],
      ['Fears', `${capital(person.fear)}.`],
      ['Secret', `${capital(person.secret)}.`],
    ])));
}

// Kept from one drawing of the sheet to the next, so that it stays open.
const introBox = el('textarea', { maxLength: 5000, 'aria-label': 'Intro wording' });
const outroBox = el('textarea', { maxLength: 5000, 'aria-label': 'Outro wording' });
function wordingEditor(label, field, name, help) {
  const reset = bracketButton('Use the standard wording', () => {
    field.value = standard[name];
    keepWording();
    show(readForm(shot.seed), { message: `Back to the standard ${name}.` });
  });
  return el('details', { className: 'trait wording screen-only' }, el('summary', { textContent: label }),
    el('p', { textContent: `Words in {{double braces}} are filled in for you. ${help}Your wording is kept in this browser and isn’t part of the link.` }),
    field, reset);
}

const introWording = wordingEditor('Edit the intro', introBox, 'intro', '');
const outroWording = wordingEditor('Edit the outro', outroBox, 'outro', 'Use {{outcomeText}} where the ending depends on whether they won. ');

function keepWording() {
  store(WORDING_KEY, JSON.stringify({ intro: introBox.value, outro: outroBox.value }));
}

for (const field of [introBox, outroBox]) {
  field.addEventListener('change', () => {
    keepWording();
    show(readForm(shot.seed), { message: 'Script updated.' });
  });
}

// ---------- The map ----------

const INK = { fore: 'var(--fore)', back: 'var(--back)' }; // so that it follows dark mode and print
const drawing = (svg) => document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true);
const mapSummary = () => `${map.name}, ${map.settings.width} by ${map.settings.height}, ${map.rooms.length} ${map.rooms.length === 1 ? 'room' : 'rooms'}`;

function changeMap(name, value) {
  const field = MAP_FIELDS[name];
  const next = { ...mapQuery };
  // Changes made by hand only make sense on the map they were made to.
  const dropped = next.mapEdits && mapOptions[field].type !== 'number';
  if (dropped) delete next.mapEdits;
  if (value === '' || value === String(mapOptions[field].default)) delete next[name];
  else next[name] = value;
  // A smaller map can have too little space for the rooms.
  const size = (key) => Number(next[key] ?? mapOptions[MAP_FIELDS[key]].default);
  const most = Math.min(mapOptions.rooms.max, maxRooms(size('mapWidth'), size('mapHeight')));
  const cut = size('mapRooms') > most;
  if (cut) next.mapRooms = String(most);
  mapQuery = next;
  show(readForm(shot.seed), {
    message: () => (mapOptions[field].type === 'number' ? `${mapOptions[field].label}: ${squares(map.settings[field])}.` : `${mapSummary()}.${cut ? ' That is all the rooms that fit.' : ''}${dropped ? ' Your changes went with the old map.' : ''}`),
    focus: `#panel-map [name="${name}"]`,
  });
}

const squares = (count) => (count === 0 ? 'off' : count === REACH.most ? 'full' : `${count} ${count === 1 ? 'square' : 'squares'}`);

/** A slider for how something is drawn. The map follows it while it moves, and the address once it stops. */
function mapSlider(name, field) {
  const { label, min, max } = mapOptions[field];
  const shown = el('span', { textContent: squares(map.settings[field]) });
  const slider = el('input', { type: 'range', name, min, max, step: 0.1, 'aria-label': label });
  slider.value = map.settings[field];
  slider.setAttribute('aria-valuetext', shown.textContent);
  let waiting = 0;
  slider.addEventListener('input', () => {
    shown.textContent = squares(Number(slider.value));
    slider.setAttribute('aria-valuetext', shown.textContent);
    cancelAnimationFrame(waiting);
    waiting = requestAnimationFrame(() => {
      map = { ...map, settings: { ...map.settings, [field]: Number(slider.value) } };
      drawMap();
    });
  });
  slider.addEventListener('change', () => {
    cancelAnimationFrame(waiting);
    changeMap(name, slider.value);
  });
  return el('label', {}, `${label}: `, shown, slider);
}

function mapChoices() {
  const { width, height } = map.settings;
  const fields = Object.entries(MAP_FIELDS).filter(([, field]) => ['integer', 'choice'].includes(mapOptions[field].type)).map(([name, field]) => {
    const { label, type, min, max, options: list } = mapOptions[field];
    const most = field === 'rooms' ? Math.min(max, maxRooms(width, height)) : max;
    const entries = type === 'integer'
      ? Array.from({ length: most - min + 1 }, (_, i) => new Option(min + i, min + i))
      : [new Option('Random', ''), ...list.map((entry) => new Option(entry.name, entry.id))];
    const select = el('select', { name }, ...entries);
    select.value = type === 'integer' ? String(map.settings[field]) : mapQuery[name] ?? '';
    select.addEventListener('change', () => changeMap(name, select.value));
    return el('label', {}, `${label} `, select);
  });
  // Only solid rock has hatching and a shadow.
  if (map.settings.environment === 'indoors') fields.push(mapSlider('mapHatching', 'hatching'), mapSlider('mapShadow', 'shadow'));
  const another = bracketButton('New map', () => {
    mapQuery = { ...mapQuery, mapSeed: newSeed() };
    delete mapQuery.mapEdits;
    show(readForm(shot.seed), { message: () => `New map. ${mapSummary()}.`, focus: '#new-map' });
  }, { id: 'new-map' });
  const download = bracketButton('Download map', () => saveFile(toSvg(map), 'image/svg+xml', `${shot.title} map`, 'svg'));
  const undo = bracketButton('Undo change', undoEdit, { id: 'undo-edit' });
  const reset = bracketButton('Undo all changes', () => setEdits('', 'The map is back to how it was made.'));
  const box = wide(section('Map choices', el('div', { className: 'fields' }, ...fields), el('div', { className: 'map-actions' }, another, download, ...(mapQuery.mapEdits ? [undo, reset] : []))));
  box.classList.add('screen-only');
  return box;
}

const drawMap = () => sheet.querySelector('.map').replaceChildren(drawing(toSvg(map, INK)));
let mapHand; // whatever is being dragged

const withStep = (step) => [mapQuery.mapEdits, step].filter(Boolean).join('_');

/** Draws the map as it would be after one more step, without keeping it. Returns how far a wall moved. */
function previewEdit(step) {
  const edits = withStep(step);
  const next = openMap({ ...mapParams, ...map.settings, seed: map.seed, edits: edits || undefined });
  map = next.map;
  drawMap();
  return step ? next.last : 0;
}

/** Keeps one more step, or says why nothing happened. */
function commitEdit(step, { type, moved }) {
  if (!step) {
    if (type !== 'same') say({ stuck: 'That wall can’t go any further that way.', hint: 'Drag downhill across the squares to fill.' }[type] ?? 'Drag this wall to move it.');
    return;
  }
  const edits = withStep(step);
  if (edits.length > mapOptions.edits.max) {
    previewEdit(null);
    say('That is as many changes as a link can hold.');
    return;
  }
  const before = openMap(mapParams).map.rooms.length;
  const [voidsBefore, cutBefore] = [mapVoids, mapCutOff];
  const flights = () => map.stairs.length + map.slopes.length;
  const flightsBefore = openMap(mapParams).map; // as the map on screen may be a preview
  setEdits(edits, () => {
    const after = map.rooms.length;
    if (mapVoids > voidsBefore) return 'Closed off. Click one of its walls to add a door and make it a room.';
    if (type === 'number') return 'Number moved.';
    if (type === 'lay') return mapTool === 'stairs' ? 'Stairs added.' : 'Slope added.';
    if (type === 'flight') return flights() < flightsBefore.stairs.length + flightsBefore.slopes.length ? 'Removed.' : 'Turned round. Click it again to remove it.';
    if (after > before) return `Room ${after} added.`;
    const cut = mapCutOff - cutBefore;
    if (cut > 0) return `${cut} ${cut === 1 ? 'room' : 'rooms'} can’t be reached now, unless that wall is a secret door.`;
    if (after < before) return `${after} ${after === 1 ? 'room' : 'rooms'} left.`;
    return type === 'move' ? `Wall moved ${Math.abs(moved)} ${Math.abs(moved) === 1 ? 'square' : 'squares'}.` : 'Map changed.';
  });
}

/** Changes the steps and draws the map again, leaving the rest of the page alone. */
function setEdits(edits, message) {
  const { mapEdits, ...rest } = mapQuery;
  mapQuery = edits ? { ...rest, mapEdits: edits } : rest;
  mapParams = { ...mapParams, edits: edits || undefined };
  ({ map, editor: mapEditor, voids: mapVoids, cutOff: mapCutOff } = openMap(mapParams));
  history.pushState(null, '', `?${new URLSearchParams({ ...readForm(shot.seed), seed: shot.seed })}`);
  const focused = document.activeElement?.id;
  document.getElementById('panel-map').replaceChildren(mapChoices(), mapBox());
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
  say(typeof message === 'function' ? message() : message);
}

function undoEdit() {
  if (mapQuery.mapEdits) setEdits(mapQuery.mapEdits.split('_').slice(0, -1).join('_'), 'Change undone.');
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') mapHand?.abandon();
  const onMap = !document.getElementById('panel-map')?.hidden && !event.target.closest?.('input, textarea, [contenteditable]');
  if (onMap && event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && mapQuery.mapEdits) {
    event.preventDefault();
    undoEdit();
  }
});

const TOOLS = {
  edit: { name: 'Edit', hint: 'Drag a wall or a room’s number to move it. Click a dotted line for a wall, then a door. Click a square for a pillar, then a boulder.' },
  stairs: { name: 'Stairs', hint: 'Drag downhill across the squares to fill, then sideways to make the stairs wider. Click stairs or a slope to turn them round, and again to remove them.' },
  slope: { name: 'Slope', hint: 'Drag downhill across the squares to fill, then sideways to make the slope wider. Click stairs or a slope to turn them round, and again to remove them.' },
};

function mapBox() {
  const key = mapKey(map, INK).map(({ name, svg }) => {
    const sample = drawing(svg);
    sample.setAttribute('aria-hidden', 'true');
    return el('li', {}, sample, name);
  });
  const holder = el('div', { className: 'map' }, drawing(toSvg(map, INK)));
  mapHand = makeEditable(holder, { getEditor: () => mapEditor, getTool: () => mapTool, preview: previewEdit, cancel: () => previewEdit(null), commit: commitEdit });
  // Stairs and slopes are only for indoors.
  const indoors = map.settings.environment === 'indoors';
  if (!indoors) mapTool = 'edit';
  const hint = el('p', { className: 'screen-only', textContent: TOOLS[mapTool].hint });
  const tools = el('div', { className: 'map-tools screen-only', role: 'group', 'aria-label': 'Tool' }, ...Object.entries(TOOLS).map(([id, { name }]) => {
    const button = bracketButton(name, () => {
      mapTool = id;
      for (const other of tools.children) other.setAttribute('aria-pressed', other === button);
      hint.textContent = TOOLS[id].hint;
    }, { id: `tool-${id}`, 'aria-pressed': id === mapTool });
    return button;
  }));
  return wide(section(map.name, ...(indoors ? [tools] : []), holder,
    hint,
    el('ul', { className: 'key' }, ...key, el('li', { textContent: `1 square = ${map.feetPerSquare} ft` }))));
}

// Each room in the order it is played: what to say, what happens, then who is there.
function render() {
  const { setup, scripts, rooms } = shot;
  const [entrance, challenge, setback, climax, ending] = rooms;
  const talker = challenge.challenge.npc;
  const notes = wide(section('Notes'));
  notes.classList.add('jotter');
  document.title = `${shot.title} - Rapid One-Shot Maker`;
  sheet.replaceChildren(header(), tabs.bar(),
    tabs.panel('guardian',
      wide(section('Intro script', readAloud(scripts.intro), introWording)),
      premiseBox(entrance), eventBox(entrance),
      enemyBox(entrance), wide(personBox('Quest giver', 'patron', setup.patron, 'New quest giver'))),
    tabs.panel('challenge', wide(eventBox(challenge)),
      ...(talker ? [wide(personBox('Who they meet', 'person', talker, 'New character'))] : [])),
    tabs.panel('setback', wide(eventBox(setback))),
    tabs.panel('climax', wide(eventBox(climax)), enemyBox(climax), wide(personBox('Villain', 'villain', setup.villain, 'New villain'))),
    tabs.panel('reward', wide(eventBox(ending)),
      section('Outro if they win', readAloud(scripts.outro.success)), section('Outro if they lose', readAloud(scripts.outro.failure)),
      wide(el('div', {}, outroWording)), wide(threatBox()), notes),
    tabs.panel('map', mapChoices(), mapBox()));
}

// ---------- Events ----------

form.addEventListener('submit', (event) => {
  event.preventDefault();
  title = '';
  picks = {};
  rerolls = {};
  delete mapQuery.mapSeed;
  delete mapQuery.mapEdits;
  show(readForm(), { message: begins });
});

// Changing a choice adjusts the current one-shot rather than rolling a new one.
form.addEventListener('change', (event) => {
  // A new type of room 2 or 5 can't keep an entry of the old type.
  delete picks[`${event.target.name}Pick`];
  show(readForm(shot.seed), { message: 'Updated. Everything else stays as it was.' });
});

document.getElementById('copy').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', () => window.print());
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify(shot, null, 2), 'application/json', shot.title, 'json'),
  pdf: () => window.print(), // the browser makes the PDF
  markdown: () => saveFile(toMarkdown(shot), 'text/markdown', shot.title, 'md'),
});
setupShortcuts({ g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' });

const saved = createSaved('saved-one-shots');
document.getElementById('save').addEventListener('click', () => saved.add({
  name: shot.title,
  summary: `${shot.setup.faction.name}, ${shot.setup.setting.name}, level ${shot.settings.level}`,
  query: readForm(shot.seed),
}));
window.addEventListener('popstate', openAddress);

const kept = recall(WORDING_KEY) ?? {};
introBox.value = kept.intro ?? standard.intro;
outroBox.value = kept.outro ?? standard.outro;
buildFields();
openAddress();
