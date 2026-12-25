// The page draws what the generator makes. The rules are all in generator/.
import {
  bracketButton, copyLink, createSaved, createTabs, el, facts, lockRow, recall, saveFile, savePicture, say, section,
  setupMenu, setupShortcuts, store, titleField,
} from '../kit/kit.js';
import { describeOptions, ParamError, parse } from './generator/params.js';
import { generateOneShot } from './generator/oneshot.js';
import { groupBy } from './generator/tables.js';
import { countMaps, generatedMap, readText, readyMap } from './shot-map.js';
import { toSvg } from '../map/toolbox/draw.js';
import { writeLink } from '../map/toolbox/map-file.js';
import { toMarkdown } from './markdown.js';
import { rich } from '../kit/dice.js';
import { statBlock } from '../encounter/statblock.js';
import { closePrint, isPrinting, openPrint, printPicture } from '../kit/print.js';
import { printLayout } from './layout.js';
import { PARTS, rollAgain } from './again.js';
import { findFile, findMap, findPerson, savedFights, savedMaps, savedPeople, sameMap } from './saved.js';

const GROUPS = {
  Party: ['level', 'partySize', 'danger', 'threat'],
  Story: ['goal', 'setting', 'faction', 'villain', 'hazard', 'hook', 'time'],
  Rooms: ['guardian', 'challenge', 'setback', 'climax', 'reward'],
};
const FIELDS = Object.values(GROUPS).flat();
const SHORTCUTS = { g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' };
const PRINT_SHORTCUTS = { b: 'print-back', r: 'print-reset', p: 'print-now' };
const PRINT_HASH = '#print';
const NOTES_KEY = 'one-shot-notes';
const MAP_MAKER = '/map/';
const NEW_LABEL = { guardian: 'New entrance', challenge: 'New challenge', setback: 'New setback', climax: 'New climax', reward: 'New ending' };
// What can be brought in from the other tools, by its name in the address.
const USES = ['patronNpc', 'villainNpc', 'personNpc', 'guardianFight', 'setbackFight', 'climaxFight', 'mapSaved'];
const FOR_ROOM = { guardian: ['guardianFight', 'fight'], setback: ['setbackFight', 'fight'], challenge: ['personNpc', 'roleplay'] };

const form = document.getElementById('options');
const sheet = document.getElementById('sheet');
// Each tab has everything needed to run that room.
const tabs = createTabs({ setup: 'Setup', guardian: '1 Entrance', challenge: '2 Challenge', setback: '3 Setback', climax: '4 Climax', reward: '5 Ending', map: 'Map' }, 'Setup, rooms and map');

const { oneshots: options, maps: mapOptions } = describeOptions();
// The choices for a map from the map generator, by their names in the address. `file` is a map file opened in this browser.
const MAP_NAMES = Object.fromEntries([...Object.keys(mapOptions), 'file'].map((field) => [`map${field[0].toUpperCase()}${field.slice(1)}`, field]));
const inAddress = (query) => Object.fromEntries(Object.entries(MAP_NAMES).filter(([, field]) => query[field] !== undefined).map(([name, field]) => [name, query[field]]));
let shot; // the one-shot on screen
let map; // the map on screen, as in shot-map.js
let generated = {}; // the choices it was made from, if it is from the map generator
let mapTurn = 0; // how many times another map for the setting has been asked for
let title = ''; // the DM's own title, if they have typed one
let uses = {}; // people, fights and a map from the other tools
let picks = {}; // rooms swapped for a particular entry
let rerolls = {}; // how many times each part has been rolled again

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
  document.getElementById('fields').replaceChildren(
    ...Object.entries(GROUPS).flatMap(([name, fields]) => [el('p', { className: 'group', textContent: name }), ...fields.map(field)]), el('div', { className: 'more' },
    el('button', { type: 'button', id: 'clear', textContent: 'Clear options' })));
  document.getElementById('clear').addEventListener('click', () => {
    setForm({});
    show(readForm(shot.seed), { message: 'Options cleared.' });
  });
}

function readForm(seed, forMap = generated) {
  const query = {};
  if (seed) query.seed = seed;
  if (title) query.title = title;
  for (const name of FIELDS) {
    const { value } = form.elements[name];
    if (value && value !== String(options[name].default)) query[name] = value;
  }
  Object.assign(query, uses, picks);
  const again = Object.entries(rerolls).map(([part, count]) => `${part}:${count}`).join(',');
  if (again) query.rerolls = again;
  if (mapTurn) query.mapTurn = mapTurn;
  return { ...query, ...inAddress(forMap) };
}

const turnIn = ({ mapTurn: turn }) => (/^\d{1,3}$/.test(turn) ? Number(turn) : 0);

function setForm(query) {
  title = query.title ?? '';
  mapTurn = turnIn(query);
  uses = Object.fromEntries(USES.filter((name) => query[name]).map((name) => [name, query[name]]));
  picks = Object.fromEntries(Object.entries(query).filter(([name]) => name.endsWith('Pick')));
  rerolls = Object.fromEntries((query.rerolls ?? '').split(',').filter(Boolean).map((part) => part.split(':')).map(([part, count]) => [part, Number(count)]));
  for (const name of FIELDS) form.elements[name].value = query[name] ?? options[name].default ?? '';
}

// ---------- Showing a one-shot ----------

/** The address always describes what is on screen, so it can be shared. */
function setAddress(query, replace) {
  const url = `?${new URLSearchParams({ ...query, seed: shot.seed })}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
}

/** Makes the one-shot and map that some choices describe. `missing` is what is wrong if the map isn't in this browser, and `query` leaves it out. */
function make(query) {
  const [forShot, forMap] = [{}, {}];
  const { mapSaved, mapTurn: _turn, ...rest } = query;
  const isGone = Boolean(mapSaved) && !findMap(mapSaved);
  for (const [name, value] of Object.entries(rest)) {
    const field = MAP_NAMES[name];
    if (field) forMap[field] = value;
    else forShot[name] = value;
  }
  const file = forMap.file ? findFile(forMap.file) : null;
  const isLost = Boolean(forMap.file) && !file;
  const next = isLost ? {} : forMap;
  // Somebody saved in the NPC maker is as they were then.
  const people = Object.fromEntries(USES.filter((name) => name.endsWith('Npc') && query[name]).map((name) => [name, findPerson(query[name])]));
  const made = generateOneShot({ ...parse('oneshots', forShot), people });
  const { seed, setup: { setting } } = made;
  const drawn = mapSaved && !isGone ? findMap(mapSaved) : Object.keys(next).length ? generatedMap(next, seed, file) : readyMap(setting.id, seed, turnIn(query));
  return {
    shot: made, map: drawn, generated: next, missing: isGone ? 'saved' : isLost ? 'file' : null,
    query: isGone || isLost ? { ...forShot, ...(mapSaved && !isGone && { mapSaved }), ...inAddress(next) } : query,
  };
}

function draw(result) {
  ({ shot, map, generated } = result);
  render();
}

/** What to keep of a one-shot. The text of its map is enough to draw it again. */
const keep = (made) => ({ shot: made.shot, map: { title: made.map.title, text: made.map.text } });

/** Shows a one-shot as it was saved. If the map was drawn by hand and is still here, any changes to it since are shown. */
const drawSaved = (query) => (result) => draw({
  shot: result.shot,
  map: (query.mapSaved && findMap(query.mapSaved)) || { ...readText(result.map.text), title: result.map.title },
  generated: Object.fromEntries(Object.entries(MAP_NAMES).filter(([name]) => query[name] !== undefined).map(([name, field]) => [field, query[name]])),
});

/** Shows the one-shot and map that some choices describe. Returns false if the choices don't work. */
function show(query, { message, replace = false, focus } = {}) {
  let made = null; // unless it was saved
  try {
    if (!saved.show(query, drawSaved(query))) {
      made = make(query);
      // The choices left out of the address aren't in use either.
      if (made.missing === 'saved') delete uses.mapSaved;
      draw(made);
    }
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    // Every allowed value is too much for the status line, so this only names what was wrong.
    say(`Not valid: ${Object.keys(error.fields).map((name) => ((options[name] ?? mapOptions[name])?.label ?? name).toLowerCase()).join(', ')}.`);
    return false;
  }
  setAddress(made?.query ?? query, replace);
  if (made?.missing === 'saved') say('The map in this link is saved in another browser, so here’s one for the setting.');
  else if (made?.missing) say('The map in this link came from a file this browser hasn’t opened, so here’s one for the setting.');
  else say(typeof message === 'function' ? message() : message ?? '');
  if (focus) sheet.querySelector(focus)?.focus();
  return true;
}

const begins = () => `${shot.title} begins. The party is ${shot.setup.patron.name}’s last hope.`;

/** The address may also be for the print layout. */
function openAddress() {
  const printing = location.hash === PRINT_HASH;
  closePrint();
  showFromAddress();
  if (!printing) return;
  history.replaceState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

/** Older links can still have a tone. */
const modern = ({ tone: _tone, ...query }) => query;

function showFromAddress() {
  const query = modern(Object.fromEntries(new URLSearchParams(location.search)));
  setForm(query);
  if (show(query, { replace: true, message: begins })) return;
  const reason = document.getElementById('status').textContent;
  setForm({});
  show({}, { replace: true, message: () => `That link didn’t work (${reason.replace(/\.$/, '')}), so here’s a new one-shot.` });
}

function reroll(part) {
  rerolls[part] = ((rerolls[part] ?? 0) + 1) % 1000;
}

/** Two boxes side by side, always the same height. */
const pair = (...boxes) => el('div', { className: 'pair' }, ...boxes);
const stack = (...children) => el('div', { className: 'stack' }, ...children);
const lead = (label, text) => el('p', { className: 'lead' }, el('b', { textContent: label.endsWith('?') ? `${label} ` : `${label}: ` }), rich(text));
const readAloud = (text) => el('div', { className: 'read' }, ...text.split(/\n{2,}/).map((part) => el('p', { textContent: part })));
// The same, with the filled-in details underlined.
function readParts(parts) {
  const paragraphs = [el('p')];
  for (const { text, fact } of parts) {
    text.split(/\n{2,}/).forEach((piece, i) => {
      if (i) paragraphs.push(el('p'));
      if (piece) paragraphs.at(-1).append(fact ? el('u', { textContent: piece }) : piece);
    });
  }
  return el('div', { className: 'read' }, ...paragraphs);
}

/** A dropdown on the sheet that changes one of the choices on the spot. */
function quickSelect(label, name, value, message = (text) => `${label}: ${text}.`) {
  const { type, min, max, options: list } = options[name];
  const select = el('select', { name: `quick-${name}`, 'aria-label': label }, ...(type === 'integer'
    ? Array.from({ length: max - min + 1 }, (_, i) => new Option(min + i, min + i))
    : list.map((entry) => new Option(name === 'level' ? entry.id : entry.name, entry.id))));
  select.value = value;
  select.addEventListener('change', () => {
    form.elements[name].value = select.value;
    const text = select.selectedOptions[0].text;
    show(readForm(shot.seed), { message: () => message(text), focus: `[name="quick-${name}"]` });
  });
  return select;
}

// Who is playing and how hard it is, beside the title. All but the DC can be changed on the spot.
function partyFields() {
  const { level, partySize, danger, threat } = shot.settings;
  const before = shot.rooms[3].encounter.enemies[0].name;
  const levelMessage = (picked) => {
    const now = shot.rooms[3].encounter.enemies.find((enemy) => enemy.leader).name;
    return `Now for level ${picked}.${now === before ? '' : ` ${now} leads the last fight.`}`;
  };
  const field = (label, value) => el('div', {}, el('dt', { textContent: label }), el('dd', {}, value));
  return el('dl', { className: 'party' }, field('Level', quickSelect('Level', 'level', level, levelMessage)),
    field('Players', quickSelect('Players', 'partySize', partySize)), field('Usual DC', el('span', { className: 'fixed', textContent: shot.difficulty.dc })),
    field('Danger', quickSelect('Danger', 'danger', danger)), field('Threat', quickSelect('Threat', 'threat', threat.id)));
}

/** Swaps the quest, setting, enemies, villain or hazard for another, and leaves the rest alone wherever it can. */
function rollPart(label, field) {
  const before = shot.setup;
  const turns = rerolls;
  const { value: pinned } = form.elements[field];
  form.elements[field].value = '';
  const next = rollAgain(field, {
    before, rerolls: turns, most: (key) => options[key].options.length,
    roll: (tried) => {
      rerolls = tried;
      return make(readForm(shot.seed)).shot.setup;
    },
  });
  if (!next) {
    form.elements[field].value = pinned;
    rerolls = turns;
    say(`No other ${label.toLowerCase()} suits what is locked.`);
    return;
  }
  rerolls = next;
  if (field === 'villain') dropUse('villainNpc');
  show(readForm(shot.seed), {
    focus: `.locks [data-new="${field}"]`,
    message: () => {
      const { setup } = shot;
      const also = [['faction', 'enemies'], ['hazard', 'hazard']].filter(([key]) => key !== field && PARTS[key](setup).id !== PARTS[key](before).id)
        .map(([key, name]) => ` To suit it, the ${name} changed to ${PARTS[key](setup).name}.`);
      return `New ${label.toLowerCase()}: ${field === 'villain' ? `${setup.villain.name}, ${setup.villain.type.name}` : PARTS[field](setup).name}.${also.join('')}`;
    },
  });
}

function lock(label, field) {
  const { id, name: value } = PARTS[field](shot.setup);
  const locked = isPinned(field);
  const row = lockRow({
    label, value, locked,
    onToggle: () => {
      form.elements[field].value = locked ? '' : id;
      show(readForm(shot.seed), {
        message: locked ? `Unlocked ${label.toLowerCase()}.` : `Locked ${label.toLowerCase()}: ${value}. Generate to change the rest.`,
        focus: `.lock[data-part="${label}"]`,
      });
    },
  });
  const another = bracketButton('New', () => rollPart(label, field), { 'aria-label': `New ${label.toLowerCase()}` });
  another.dataset.new = field;
  row.querySelector('.lock').before(another);
  return row;
}

// ---------- From the other tools ----------

const NOT_SAVED = 'Made for this one-shot';
const FROM_LINK = 'link';

/** A dropdown of what is saved, or nothing if there isn't anything. `value` is what is in use. */
function savedSelect({ name, label, list, value, current, usual = NOT_SAVED, onPick }) {
  if (!list.length && !value) return null;
  const select = el('select', { name: `use-${name}`, 'aria-label': `${label}: use a saved one` }, new Option(usual, ''),
    ...list.map((entry) => new Option(entry.summary ? `${entry.name} (${entry.summary})` : entry.name, entry.value)));
  // From a link, or no longer saved.
  if (value && !list.some((entry) => entry.value === value)) select.add(new Option(current, value));
  select.value = value ?? '';
  select.addEventListener('change', () => onPick(select.value, list.find((entry) => entry.value === select.value)?.name, `[name="use-${name}"]`));
  return el('label', { className: 'use screen-only' }, `${label} `, select);
}

/** Stops using somebody or something. The scene in room 2 stays, as it is still about meeting somebody. */
function dropUse(name) {
  if (name === 'personNpc' && uses.personNpc) picks.challengePick = shot.rooms[1].choice.value;
  delete uses[name];
}

/** Puts somebody or some enemies in a room, which has to be the right kind for them. */
function startUse(name, value) {
  // Nobody can be two people in the same story, so they leave the part they had.
  if (name.endsWith('Npc')) for (const other of USES) if (other !== name && uses[other] === value) dropUse(other);
  uses[name] = value;
  const [room, [, kind]] = Object.entries(FOR_ROOM).find(([, [use]]) => use === name) ?? [null, []];
  if (!room) return;
  if (form.elements[room].value !== kind) form.elements[room].value = '';
  const now = shot.rooms.find(({ key }) => key === room);
  if (now.type !== kind || (name === 'personNpc' && !now.challenge.npc)) delete picks[`${room}Pick`];
}

const usePerson = (name, role, current) => savedSelect({
  name, label: 'Use', list: savedPeople(), value: uses[name], current,
  onPick: (value, who, focus) => {
    if (value) startUse(name, value);
    else dropUse(name);
    show(readForm(shot.seed), { message: value ? `${who} is now ${role}. Generate keeps them.` : `Back to ${role} made for this one-shot.`, focus });
  },
});

const useFight = (room) => savedSelect({
  name: `${room.key}Fight`, label: 'Enemies', list: savedFights(), value: uses[`${room.key}Fight`], current: room.encounter?.group,
  onPick: (value, fight, focus) => {
    if (value) startUse(`${room.key}Fight`, value);
    else dropUse(`${room.key}Fight`);
    show(readForm(shot.seed), { message: value ? `Room ${room.number} now has the enemies from ${fight}. Generate keeps them.` : `Room ${room.number}: back to what was rolled.`, focus });
  },
});

/** The saved map in use, if any. */
const mapInUse = () => (uses.mapSaved ? `drawn:${uses.mapSaved}` : savedMaps().find((entry) => entry.query && sameMap(entry.query, generated))?.value);

function useMap() {
  const isFromLink = Object.keys(generated).length > 0;
  return savedSelect({
    name: 'map', label: 'Map', list: savedMaps(), value: mapInUse() ?? (isFromLink ? FROM_LINK : undefined), current: isFromLink ? 'From the link' : 'Saved map', usual: 'Made for this setting',
    onPick: (value, name, focus) => {
      const entry = savedMaps().find((one) => one.value === value);
      if (entry?.id) uses.mapSaved = entry.id;
      else delete uses.mapSaved;
      show(readForm(shot.seed, entry?.query ?? {}), { message: value ? `Now using ${name}. Generate keeps it.` : 'Back to a map made for this setting.', focus });
    },
  });
}

function mapBox() {
  const { title: name, state, look, text } = map;
  const svg = toSvg(state, { fore: 'var(--fore)', back: 'var(--back)', ...look, name: 'shot' }); // so that it follows dark mode and print
  const drawing = document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true);
  const link = el('a', { href: MAP_MAKER, target: '_blank', rel: 'noopener', textContent: 'Change it in Rapid Map Maker' });
  writeLink(text).then((hash) => { link.href = MAP_MAKER + hash; });
  const { setting } = shot.setup;
  const isReady = !uses.mapSaved && !Object.keys(generated).length;
  const another = isReady && countMaps(setting.id) > 1 ? bracketButton('Another map', () => {
    mapTurn = (mapTurn + 1) % countMaps(setting.id);
    show(readForm(shot.seed), { message: `Another map for ${setting.name}.`, focus: '#another-map' });
  }, { id: 'another-map' }) : null;
  return section(name || 'Map', el('div', { className: 'map' }, drawing), el('p', { textContent: '1 square = 5 ft' }), el('div', { className: 'map-actions screen-only' }, another, link));
}

function header() {
  const newTitle = el('button', { type: 'button', id: 'new-name', textContent: 'New title' });
  newTitle.addEventListener('click', () => {
    title = '';
    reroll('title');
    show(readForm(shot.seed), { message: () => `Now called ${shot.title}.`, focus: '#new-name' });
  });
  return el('header', { className: 'window' }, el('div', {},
    el('div', { className: 'title' },
      el('div', { className: 'naming' }, el('h2', {}, titleField({
        value: shot.title, label: 'Title', max: options.title.max,
        onChange: (typed) => {
          title = typed;
          show(readForm(shot.seed), { message: () => `Now called ${shot.title}.` });
        },
      })), newTitle)),
    el('dl', { className: 'locks' },
      lock('Quest', 'goal'), lock('Setting', 'setting'), lock('Enemies', 'faction'), lock('Villain', 'villain'), lock('Hazard', 'hazard'))),
    partyFields());
}

function premiseBox() {
  const { premise } = shot.setup;
  return section('The premise', stack(
    lead('The plot', premise.plot), lead('How it starts', premise.start), lead('Where', premise.route), lead('The reward', premise.reward)));
}

const twist = ({ encounter: { tactic } }) => lead(tactic.name, tactic.text);
const fightNotes = ({ encounter: { notes } }) => (notes.length ? el('p', { textContent: notes.join(' ') }) : null);
const stats = ({ encounter }) => encounter.enemies.map((enemy) => statBlock(enemy.statblock, enemy.name, enemy.description));

// The dropdown swaps in one particular entry. The button rolls another.
function swap(room) {
  const { name, value, options: list } = room.choice;
  const select = el('select', { name, 'aria-label': `Room ${room.number}: choose` }, ...Object.entries(groupBy(list, (entry) => entry.type)).map(([type, entries]) =>
    el('optgroup', { label: optionName(room.key, type) }, ...entries.map((entry) => new Option(entry.name, entry.id)))));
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
  return el('div', { className: 'swap' }, select, another,
    room.key === 'challenge' ? usePerson('personNpc', 'who they meet', room.challenge.npc?.name) : room.key === 'reward' ? null : useFight(room));
}

// What to say goes on the left, and everything else about the room on the right.
const script = (room) => section('Read aloud', readParts(room.readAloudParts));
const dangersIn = (room) => room.hazards.map(({ name, trap, effect }) => lead(capital(name), trap ? `Whoever walks into it sets it off. ${capital(effect)}` : capital(effect)));
const scene = (room) => (room.scene ? lead(room.scene.name, room.scene.text) : null);

// What is in the way when it isn't a fight, some ways through, and what it costs.
const waysThrough = ({ name, text, ways, costLabel, cost }) => [lead(name, text), ...ways.map((way) => lead(way.name, way.text)),
  el('p', { className: 'rule' }, el('b', { textContent: `${costLabel}: ` }), rich(cost))];

function entranceBoxes(room) {
  const { area, hidden, encounter, entrance } = room;
  const guards = encounter ? [twist(room), hidden ? lead('Enemies', `${encounter.group}.`) : null, fightNotes(room)] : waysThrough(entrance);
  return pair(script(room), section(encounter ? 'The area' : 'Getting in', stack(...guards,
    el('p', { textContent: area.text }), lead('Search the area', area.search), ...dangersIn(room), scene(room))));
}

function challengeBoxes(room) {
  return pair(script(room), section('Ways through', stack(...waysThrough(room.challenge), ...dangersIn(room), scene(room))));
}

function setbackBoxes(room) {
  const { setback } = room;
  return pair(script(room), section('The setback', stack(lead(setback.name, setback.text), lead('Way out', setback.out), lead('Cost', setback.cost),
    room.encounter ? fightNotes(room) : null, ...dangersIn(room), scene(room))));
}

// One-shots saved before villains had these have none.
const spokenLines = ({ lines = [] }) => lines.map(({ name, text }) => lead(name, `“${text}”`));

function climaxBoxes(room) {
  const { encounter: { specialRule, threat }, contest } = room;
  const how = contest ? waysThrough({ ...room.encounter.tactic, ...contest, costLabel: 'If it goes wrong' }) : [twist(room)];
  return pair(script(room), section(contest ? 'How it ends' : 'The fight', stack(...how,
    specialRule && !contest ? el('p', { className: 'rule' }, el('b', { textContent: `${threat.name}: ` }), rich(specialRule)) : null,
    contest?.ifFight ? lead('If it comes to a fight', contest.ifFight) : null,
    lead('The villain', room.villainRole), ...spokenLines(room), fightNotes(room), ...room.features.map((feature) => lead(feature.name, feature.text)), ...dangersIn(room), scene(room))));
}

function endingBoxes(room) {
  const { reward, treasure } = room;
  const another = bracketButton('New treasure', () => {
    reroll('treasure');
    show(readForm(shot.seed), { message: 'New treasure.', focus: '[data-new="treasure"]' });
  });
  another.dataset.new = 'treasure';
  return pair(script(room), section('What they find', stack(lead(reward.name, reward.text), lead('Next adventure', reward.hook),
    lead('Payment', treasure.payment), ...treasure.items.map((item) => lead(`${item.name} (${item.rarity.toLowerCase()})`, item.text)),
    el('div', {}, another), scene(room))));
}

function personBox(role, part, person, name) {
  const use = { patron: 'patronNpc', villain: 'villainNpc', person: 'personNpc' }[part];
  const another = bracketButton(name, () => {
    dropUse(use);
    reroll(part);
    show(readForm(shot.seed), {
      message: () => `Meet ${(part === 'person' ? shot.rooms[1].challenge.npc : shot.setup[part]).name}.`, focus: `.who [data-new="${part}"]`,
    });
  });
  another.dataset.new = part;
  const details = facts([
    ['Looks', `${capital(person.look)}.`],
    ['Mood', `${person.mood.name}. ${person.mood.text}.`],
    ['Voice', `${person.voice}.`],
    ['Habit', `${person.habit}.`],
    ['Wants', `${capital(person.want)}.`],
    ['Secret', `${capital(person.secret)}.`],
    ...(person.own ? [['Also wants', `${capital(person.own.want)}.`], ['Also hides', `${capital(person.own.secret)}.`]] : []),
  ]);
  details.classList.add('person');
  return section(role, stack(
    el('div', { className: 'who' }, el('p', {}, el('b', { textContent: person.name }), `, ${person.ancestry} ${person.occupation}`), another),
    part === 'person' ? null : usePerson(use, part === 'patron' ? 'the quest giver' : 'the villain', person.name), details,
    person.scene ? lead(person.scene.name, `This comes up in room ${person.scene.room}.`) : null));
}

// Notes belong to the seed, so each one-shot keeps its own.
function notesBox() {
  const { seed } = shot;
  const field = el('textarea', { value: recall(NOTES_KEY)?.[seed] ?? '', maxLength: 10000, 'aria-label': 'Notes', placeholder: 'Kept in this browser' });
  field.addEventListener('change', () => {
    const { [seed]: _old, ...others } = recall(NOTES_KEY) ?? {};
    const kept = store(NOTES_KEY, JSON.stringify(field.value.trim() ? { ...others, [seed]: field.value } : others));
    say(kept ? 'Notes kept.' : 'This browser won’t let the page save anything.');
  });
  return section('Notes', field);
}

// The setup, then each room in the order it is played: what to say, what happens, then who is there.
function render() {
  const { setup, scripts, rooms, attribution } = shot;
  const [entrance, challenge, setback, climax, ending] = rooms;
  const talker = challenge.challenge.npc;
  document.title = `${shot.title} - Rapid One-Shot Maker`;
  document.getElementById('attribution').textContent = attribution;
  sheet.replaceChildren(header(), tabs.bar(),
    tabs.panel('setup',
      pair(section('Intro script', readParts(scripts.introParts)), premiseBox()),
      personBox('Quest giver', 'patron', setup.patron, 'New quest giver')),
    tabs.panel('guardian', swap(entrance), entranceBoxes(entrance), ...(entrance.encounter ? stats(entrance) : [])),
    tabs.panel('challenge', swap(challenge), challengeBoxes(challenge),
      ...(talker ? [personBox('Who they meet', 'person', talker, 'New character')] : [])),
    tabs.panel('setback', swap(setback), setbackBoxes(setback), ...(setback.encounter ? stats(setback) : [])),
    tabs.panel('climax', swap(climax), climaxBoxes(climax), ...stats(climax),
      personBox('Villain', 'villain', setup.villain, 'New villain')),
    tabs.panel('reward', swap(ending), endingBoxes(ending),
      pair(section('Outro if they win', readAloud(scripts.outro.success)), section('Outro if they lose', readAloud(scripts.outro.failure))), notesBox()),
    tabs.panel('map', useMap(), mapBox()));
}

// ---------- Printing ----------
// The layout has an address of its own, so the browser's Back button returns to the sheet.

const toPrint = () => ({ ...printLayout(sheet, shot.attribution), key: `print-layout:${shot.seed}` });
const showPrint = () => openPrint(toPrint());

function startPrint() {
  history.pushState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

document.getElementById('print-back').addEventListener('click', () => {
  history.replaceState(null, '', location.search);
  closePrint();
  say(`Back to ${shot.title}.`);
  document.getElementById('print').focus();
});

// ---------- Events ----------

form.addEventListener('submit', (event) => {
  event.preventDefault();
  title = '';
  picks = {};
  rerolls = {};
  mapTurn = 0;
  // A saved map was chosen for this party, so it stays.
  show(readForm(undefined, mapInUse() ? generated : {}), { message: begins });
});

// Changing a choice adjusts the current one-shot rather than rolling a new one.
form.addEventListener('change', (event) => {
  // A new type of room can't keep an entry of the old type.
  delete picks[`${event.target.name}Pick`];
  const [use, kind] = FOR_ROOM[event.target.name] ?? [];
  if (use && event.target.value && event.target.value !== kind) delete uses[use];
  show(readForm(shot.seed), { message: 'Updated. Everything else stays as it was.' });
});

document.getElementById('copy').addEventListener('click', async () => {
  await copyLink();
  const status = document.getElementById('status');
  if ((uses.mapSaved || generated.file) && status.textContent.startsWith('Link copied')) say('Link copied, but the map is only in this browser. Open it in Rapid Map Maker to get a link to send too.');
});
document.getElementById('print').addEventListener('click', startPrint);
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify(shot, null, 2), 'application/json', shot.title, 'json'),
  pdf: startPrint, // the browser makes the PDF, from the same layout as printing
  png: () => savePicture(() => printPicture(toPrint()), shot.title),
  markdown: () => saveFile(toMarkdown(shot), 'text/markdown', shot.title, 'md'),
});
setupShortcuts(() => (isPrinting() ? PRINT_SHORTCUTS : SHORTCUTS));

const saved = createSaved('saved-one-shots', modern);
document.getElementById('save').addEventListener('click', () => saved.add({
  name: shot.title,
  summary: `${shot.setup.faction.name}, ${shot.setup.setting.name}, level ${shot.settings.level}`,
  query: readForm(shot.seed),
  result: keep({ shot, map }),
}));
window.addEventListener('popstate', openAddress);

buildFields();
openAddress();
saved.fill((query) => {
  const made = make(query);
  return made.missing ? null : keep(made);
});
