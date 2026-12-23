// The page draws what the generator makes. The rules are all in generator/, which the API runs too.
import {
  box, bracketButton, copyLink, createSaved, createTabs, el, facts, lockRow, recall, saveFile, say, section,
  setupMenu, setupMode, setupShortcuts, store, titleField,
} from './kit/kit.js';
import { describeOptions, ParamError, parse } from './generator/params.js';
import { generateOneShot } from './generator/oneshot.js';
import { scripts as templates } from './generator/tables.js';
import { toMarkdown } from './markdown.js';

const FIELDS = ['level', 'partySize', 'danger', 'threat', 'setting', 'faction', 'goal', 'time', 'hazard', 'challenge', 'reward'];
const WORDING_KEY = 'one-shot-wording';
const NEW_LABEL = { guardian: 'New guards', challenge: 'New challenge', setback: 'New setback', climax: 'New fight', reward: 'New ending' };

const form = document.getElementById('options');
const sheet = document.getElementById('sheet');
const tabs = createTabs(['Overview', 'Rooms', 'People', 'Scripts'], 'One-shot');

const options = describeOptions().oneshots;
// The scripts as they come. One outro covers both endings here, with only the outcome changing.
const standard = { intro: templates.intro, outro: templates.outro.success.replace('{{goalSuccess}}', '{{outcomeText}}') };
let shot; // the one-shot on screen
let title = ''; // the DM's own title, if they have typed one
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
  document.getElementById('fields').replaceChildren(...FIELDS.map(field), el('div', { className: 'more' },
    el('button', { type: 'button', id: 'clear', textContent: 'Clear choices' })));
  document.getElementById('clear').addEventListener('click', () => {
    setForm({});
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
  return query;
}

function setForm(query) {
  title = query.title ?? '';
  picks = Object.fromEntries(Object.entries(query).filter(([name]) => name.endsWith('Pick')));
  rerolls = Object.fromEntries((query.rerolls ?? '').split(',').filter(Boolean).map((part) => part.split(':')).map(([part, count]) => [part, Number(count)]));
  for (const name of FIELDS) form.elements[name].value = query[name] ?? options[name].default ?? '';
}

// ---------- Showing a one-shot ----------

/** The address always describes what is on screen, so it can be shared. Returns false if the choices don't work. */
function show(query, { message, replace = false, focus } = {}) {
  const wording = {};
  if (introBox.value.trim() && introBox.value !== standard.intro) wording.introTemplate = introBox.value;
  if (outroBox.value.trim() && outroBox.value !== standard.outro) wording.outroTemplate = outroBox.value;
  try {
    shot = generateOneShot(parse('oneshots', { ...query, ...wording }));
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    // Every allowed value is too much for the status line, so this only names what was wrong.
    say(`Not valid: ${Object.keys(error.fields).map((name) => (options[name]?.label ?? name).toLowerCase()).join(', ')}.`);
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

const lead = (label, text) => el('p', { className: 'lead' }, el('b', { textContent: `${label}: ` }), text);
const readAloud = (text) => el('div', { className: 'read' }, ...text.split(/\n{2,}/).map((part) => el('p', { textContent: part })));

function levelField() {
  const select = el('select', { 'aria-label': 'Party level' }, ...options.level.options.map(({ id }) => new Option(id, id)));
  select.value = String(shot.settings.level);
  select.addEventListener('change', () => changeLevel(select.value, '.level select'));
  return select;
}

function changeLevel(level, focus) {
  form.elements.level.value = level;
  const before = shot.rooms[3].encounter.enemies[0].name;
  show(readForm(shot.seed), {
    focus,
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
        message: locked ? `Unlocked ${label.toLowerCase()}.` : `Locked ${label.toLowerCase()}: ${value}. Roll to change the rest.`,
        focus: `.lock[data-part="${label}"]`,
      });
    },
  });
}

function header() {
  const { setup, rooms } = shot;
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
      lock('Enemies', 'faction', setup.faction.name, setup.faction.id),
      lock('Time', 'time', setup.time.name, setup.time.id),
      lock('Hazard', 'hazard', setup.hazard.category, setup.hazard.id),
      lock('Room 2', 'challenge', optionName('challenge', rooms[1].type), rooms[1].type),
      lock('Room 5', 'reward', optionName('reward', rooms[4].type), rooms[4].type)));
}

function overview() {
  const { setup, settings, difficulty, rooms } = shot;
  const minutes = rooms.reduce((total, room) => total + room.minutes, 20); // with time for the scripts
  const map = el('ol', { className: 'map' }, ...rooms.map((room) => {
    const button = el('button', { type: 'button' }, el('b', { textContent: room.number }), room.name);
    button.addEventListener('click', () => {
      tabs.open('Rooms');
      const target = document.getElementById(`room-${room.key}`);
      target.scrollIntoView();
      target.querySelector('select').focus({ preventScroll: true });
    });
    return el('li', {}, button);
  }));
  const rooms5 = section('Five rooms', map);
  rooms5.classList.add('wide');
  const notes = section('Notes');
  notes.classList.add('jotter', 'wide');
  return [
    rooms5,
    section('The job', facts([
      ['What they want', `${setup.goal.name}. ${setup.goal.stakes}`],
      ['Who asks for help', `${setup.patron.name}, ${setup.patron.occupation}`],
      ['Who is behind it', `${setup.villain.name}, ${setup.villain.occupation}`],
    ])),
    section('Threat',
      el('dl', { className: 'boxes' }, box('Players', settings.partySize), box('Usual DC', difficulty.dc),
        box('Hazard', difficulty.damage), box('Hours', Math.ceil(minutes / 30) / 2)),
      facts([
        [`${optionName('danger', settings.danger)} danger, ${settings.threat.name.toLowerCase()}`, settings.threat.summary],
        [capital(setup.hazard.name), capital(setup.hazard.effect)],
      ])),
    notes,
  ];
}

function enemyTable(encounter) {
  return el('table', { className: 'table' },
    el('thead', {}, el('tr', {}, ...['Enemy', 'No.', 'CR', 'Stat block'].map((heading) => el('th', { scope: 'col', textContent: heading })))),
    el('tbody', {}, ...encounter.enemies.map((enemy) => el('tr', {},
      el('th', { scope: 'row', textContent: `${enemy.name}${enemy.leader ? ' (leads)' : ''}` }),
      el('td', { textContent: enemy.count }), el('td', { textContent: enemy.cr }),
      el('td', { textContent: `${enemy.statblock}${enemy.inSrd ? '' : ' (not in SRD)'}` })))));
}

function fight({ encounter }) {
  return [
    enemyTable(encounter),
    lead(encounter.tactic.name, encounter.tactic.text),
    encounter.specialRule ? el('p', { className: 'rule' }, el('b', { textContent: `${encounter.threat.name}: ` }), encounter.specialRule) : null,
    el('p', { textContent: `Uses ${encounter.xp.spent.toLocaleString('en-GB')} of ${encounter.xp.enemyBudget.toLocaleString('en-GB')} XP. ${encounter.notes.join(' ')}` }),
  ];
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

function roomBox(room) {
  const { challenge, setback, reward } = room;
  const parts = [];
  if (room.readAloud) parts.push(readAloud(room.readAloud));
  if (room.encounter) parts.push(...fight(room));
  if (room.villainRole) parts.push(el('p', { textContent: room.villainRole }));
  if (room.clue) parts.push(lead('Clue', room.clue));
  if (challenge) {
    parts.push(el('p', { textContent: challenge.text }), ...(challenge.type === 'puzzle'
      ? [lead('Solution', challenge.solution), lead('Hints', challenge.hints.join(' ')), lead('If they get stuck', challenge.skip)]
      : [lead('Win them over', challenge.approach), lead('If it goes badly', challenge.fail), el('p', { textContent: `${challenge.npc.name} is on the People tab.` })]));
  }
  if (setback) parts.push(el('p', { textContent: setback.text }), lead('Way out', setback.out), lead('Cost', setback.cost));
  if (reward) parts.push(el('p', { textContent: reward.text }), lead('Treasure', reward.treasure), lead('Next adventure', reward.hook));
  const element = section(`${room.number}. ${room.name}`, el('div', { className: 'stack' }, swap(room), ...parts));
  element.id = `room-${room.key}`;
  if (room.key === 'reward') element.classList.add('wide');
  return element;
}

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
    facts([
      ['Looks', `${capital(person.look)}.`],
      ['Mood', `${person.mood.name}. ${person.mood.text}.`],
      ['Play them', `${capital(person.mannerism)}.`],
      [{ villain: 'Why here', patron: 'Their stake' }[part] ?? 'Why they are here', `${capital(person.connection)}.`],
      ['Wants', `${capital(person.want)}.`],
      ['Fears', `${capital(person.fear)}.`],
      ['Secret', `${capital(person.secret)}.`],
    ])));
}

function people() {
  const { patron, villain } = shot.setup;
  const talker = shot.rooms[1].challenge.npc;
  return [
    personBox('Quest giver', 'patron', patron, 'New quest giver'),
    personBox('Villain', 'villain', villain, 'New villain'),
    talker ? personBox('Room 2', 'person', talker, 'New character') : null,
  ].filter(Boolean);
}

// Kept from one drawing of the sheet to the next, so that it stays open.
const introBox = el('textarea', { maxLength: 5000 });
const outroBox = el('textarea', { maxLength: 5000 });
const standardButton = bracketButton('Use the standard wording', () => {
  introBox.value = standard.intro;
  outroBox.value = standard.outro;
  store(WORDING_KEY, null);
  show(readForm(shot.seed), { message: 'Back to the standard wording.' });
});
const wording = el('details', { className: 'trait wording' }, el('summary', { textContent: 'Edit the wording' }),
  el('p', { textContent: 'Words in {{double braces}} are filled in for you. Use {{outcomeText}} where the ending depends on whether they won. Your wording is kept in this browser and isn’t part of the link.' }),
  el('label', {}, 'Intro', introBox), el('label', {}, 'Outro', outroBox), standardButton);
for (const field of [introBox, outroBox]) {
  field.addEventListener('change', () => {
    store(WORDING_KEY, JSON.stringify({ intro: introBox.value, outro: outroBox.value }));
    show(readForm(shot.seed), { message: 'Scripts updated.' });
  });
}

function scripts() {
  const { intro, outro } = shot.scripts;
  const introduction = section('Intro', readAloud(intro));
  introduction.classList.add('wide');
  const editor = section('Wording', wording);
  editor.classList.add('wide', 'screen-only');
  return [introduction, section('Outro if they win', readAloud(outro.success)), section('Outro if they lose', readAloud(outro.failure)), editor];
}

function render() {
  document.title = `${shot.title} - Rapid One-Shot Maker`;
  sheet.replaceChildren(header(), tabs.bar(),
    tabs.panel('Overview', ...overview()), tabs.panel('Rooms', ...shot.rooms.map(roomBox)),
    tabs.panel('People', ...people()), tabs.panel('Scripts', ...scripts()));
}

// ---------- Events ----------

form.addEventListener('submit', (event) => {
  event.preventDefault();
  title = '';
  picks = {};
  rerolls = {};
  show(readForm(), { message: begins });
});

// Changing a choice adjusts the current one-shot rather than rolling a new one.
form.addEventListener('change', (event) => {
  // A new type of room 2 or 5 can't keep an entry of the old type.
  delete picks[`${event.target.name}Pick`];
  show(readForm(shot.seed), { message: 'Updated. Everything else stays as it was.' });
});

document.getElementById('level-up').addEventListener('click', () => {
  const levels = options.level.options.map(({ id }) => id);
  const next = levels[levels.indexOf(String(shot.settings.level)) + 1];
  if (next) changeLevel(next);
  else say(`Already at level ${shot.settings.level}, the highest there is.`);
});

document.getElementById('copy').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', () => window.print());
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify(shot, null, 2), 'application/json', shot.title, 'json'),
  pdf: () => window.print(), // the browser makes the PDF
  markdown: () => saveFile(toMarkdown(shot), 'text/markdown', shot.title, 'md'),
});
setupShortcuts({ r: 'roll', l: 'level-up', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' });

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
