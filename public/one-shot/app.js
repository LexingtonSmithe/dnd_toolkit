// The page draws what the generator makes. The rules are all in generator/, which the API runs too.
import {
  box, bracketButton, copyLink, createSaved, createTabs, el, facts, lockRow, recall, saveFile, say, section,
  setupMenu, setupMode, setupShortcuts, store, titleField,
} from './kit/kit.js';
import { describeOptions, ParamError, parse } from './generator/params.js';
import { generateOneShot } from './generator/oneshot.js';
import { conditionsIn, scripts as templates } from './generator/tables.js';
import { toMarkdown } from './markdown.js';
import { rich } from './dice.js';
import { statBlock } from './statblock.js';
import { tracker } from './tracker.js';

const GROUPS = {
  Party: ['level', 'partySize', 'danger', 'threat'],
  Story: ['goal', 'setting', 'faction', 'villain', 'tone', 'hook', 'time'],
  Rooms: ['challenge', 'hazard', 'reward'],
};
const FIELDS = Object.values(GROUPS).flat();
const WORDING_KEY = 'one-shot-scripts';
const NOTES_KEY = 'one-shot-notes';
const NEW_LABEL = { guardian: 'New guards', challenge: 'New challenge', setback: 'New setback', climax: 'New fight', reward: 'New ending' };

const form = document.getElementById('options');
const sheet = document.getElementById('sheet');
// Each tab has everything needed to run that room.
const tabs = createTabs({ guardian: '1 Entrance', challenge: '2 Challenge', setback: '3 Setback', climax: '4 Climax', reward: '5 Ending' }, 'Rooms');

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
  document.getElementById('fields').replaceChildren(
    ...Object.entries(GROUPS).flatMap(([name, fields]) => [el('p', { className: 'group', textContent: name }), ...fields.map(field)]), el('div', { className: 'more' },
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

/** Two boxes side by side, always the same height. */
const pair = (...boxes) => el('div', { className: 'pair' }, ...boxes);
const stack = (...children) => el('div', { className: 'stack' }, ...children);
const lead = (label, text) => el('p', { className: 'lead' }, el('b', { textContent: label.endsWith('?') ? `${label} ` : `${label}: ` }), rich(text));
const said = (label, text) => el('p', { className: 'lead' }, el('b', { textContent: `${label}: ` }), el('q', { textContent: text }));
const reminders = (text) => conditionsIn(text).map(([name, reminder]) => lead(capital(name), reminder));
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
      lock('Enemies', 'faction', setup.faction.name, setup.faction.id),
      lock('Tone', 'tone', setup.tone.name, setup.tone.id),
      lock('Villain', 'villain', setup.villain.type.name, setup.villain.type.id)),
    numbers());
}

// The numbers behind every room. The first three can be changed on the spot.
function numbers() {
  const { settings, difficulty, rooms } = shot;
  const minutes = rooms.reduce((total, room) => total + room.minutes, 20); // with time for the scripts
  const change = (label, name, value) => {
    const { type, min, max, options: list } = options[name];
    const select = el('select', { name: `quick-${name}`, 'aria-label': label }, ...(type === 'integer'
      ? Array.from({ length: max - min + 1 }, (_, i) => new Option(min + i, min + i))
      : list.map((entry) => new Option(entry.name, entry.id))));
    select.value = value;
    select.addEventListener('change', () => {
      form.elements[name].value = select.value;
      show(readForm(shot.seed), { message: `${label}: ${select.selectedOptions[0].text}.`, focus: `[name="quick-${name}"]` });
    });
    return el('div', { className: 'box' }, el('dt', { textContent: label }), el('dd', {}, select));
  };
  return el('dl', { className: 'boxes' }, change('Players', 'partySize', settings.partySize), change('Danger', 'danger', settings.danger),
    change('Threat', 'threat', settings.threat.id), box('Usual DC', difficulty.dc), box('Hours', Math.ceil(minutes / 30) / 2));
}

// A lock for something that belongs to one room.
const roomLock = (...args) => el('dl', { className: 'locks' }, lock(...args));

function premiseBox({ time, hook }) {
  const { goal, faction, setting, villain, tone } = shot.setup;
  return section('The premise', stack(
    el('dl', { className: 'locks' }, lock('Hook', 'hook', hook.name, hook.id), lock('Time', 'time', time.name, time.id)),
    lead('What is going on', `${faction.name} have taken over the ${setting.name.toLowerCase()}.`),
    lead('What they want', `${goal.name}. ${goal.stakes}`),
    lead('Who is behind it', `${villain.name}, ${villain.occupation}. They are in room 4.`),
    lead('How to play it', tone.advice)));
}

// How the enemies fight, beside the tracker, then their stat blocks.
function fight({ key, encounter, villainRole }) {
  const { faction, adjust, notes, enemies } = encounter;
  const blocks = enemies.map((enemy) => enemy.statblock);
  const terms = reminders(JSON.stringify(blocks.map(({ traits, actions, reactions, legendary }) => [traits, actions, reactions, legendary])));
  return [
    section('Running the fight', el('div', { className: 'columns' },
        lead('How they fight', faction.style),
        villainRole ? lead('The villain', villainRole) : null,
        lead('If it’s too easy', adjust.harder), lead('If it’s too hard', adjust.easier),
        notes.length ? el('p', { textContent: notes.join(' ') }) : null,
        ...terms)),
    section('Tracker', tracker({ id: `${shot.seed}:${key}`, enemies, players: shot.settings.partySize })),
    ...enemies.map((enemy) => statBlock(enemy.statblock, `${enemy.name} × ${enemy.count}`)),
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
  return el('div', { className: 'swap' }, select, another,
    el('p', {}, el('b', { textContent: 'Time: ' }), `about ${room.minutes} minutes`), el('p', {}, el('b', { textContent: 'Light: ' }), room.light.toLowerCase()));
}

// What to say and what happens.
function eventBox(title, room, ...rest) {
  return section(title, stack(readAloud(room.readAloud), ...rest));
}

function entranceBoxes(room) {
  return pair(eventBox('At the entrance', room, lead(room.encounter.tactic.name, room.encounter.tactic.text)),
    section('Checks and clues', stack(...room.checks.map((check) => lead(check.name, check.text)))));
}

function challengeBoxes(room) {
  const { challenge } = room;
  const what = eventBox(room.name, room, lead(challenge.name, challenge.text));
  return pair(what, challenge.type === 'puzzle'
    ? section('Solving it', stack(lead('Solution', challenge.solution), ...challenge.hints.map((hint, i) => lead(`Hint ${i + 1}`, hint)),
      lead('If they get stuck', challenge.skip), lead('What they gain', challenge.gain)))
    : section('Talking it through', stack(lead('Win them over', challenge.approach), lead('If it goes badly', challenge.fail), lead('What they gain', challenge.gain))));
}

function setbackBoxes(room) {
  const { setback, hazard } = room;
  return pair(eventBox(room.name, room, lead(setback.name, setback.text), lead('Way out', setback.out), lead('Cost', setback.cost)),
    section('Hazard', stack(roomLock('Hazard', 'hazard', hazard.category, hazard.id),
      lead(capital(hazard.name), capital(hazard.effect)), ...reminders(hazard.effect))));
}

function climaxBoxes(room) {
  const { tactic, specialRule, threat } = room.encounter;
  return pair(eventBox(room.name, room, lead(tactic.name, tactic.text),
    specialRule ? el('p', { className: 'rule' }, el('b', { textContent: `${threat.name}: ` }), rich(specialRule)) : null),
  section('Use the room', stack(...room.features.map((feature) => lead(feature.name, feature.text)), lead('What they learned', room.leverage))));
}

function endingBoxes(room) {
  const { reward, treasure } = room;
  const another = bracketButton('New treasure', () => {
    reroll('treasure');
    show(readForm(shot.seed), { message: 'New treasure.', focus: '[data-new="treasure"]' });
  });
  another.dataset.new = 'treasure';
  return pair(eventBox(room.name, room, lead(reward.name, reward.text), lead('Next adventure', reward.hook)),
    section('Treasure', stack(lead('Payment', treasure.payment),
      ...treasure.items.map((item) => lead(`${item.name} (${item.rarity.toLowerCase()})`, item.text)), el('div', {}, another))));
}

function personBox(role, part, person, name, ...rest) {
  const another = bracketButton(name, () => {
    reroll(part);
    show(readForm(shot.seed), {
      message: () => `Meet ${(part === 'person' ? shot.rooms[1].challenge.npc : shot.setup[part]).name}.`, focus: `[data-new="${part}"]`,
    });
  });
  another.dataset.new = part;
  const details = facts([
    ['Looks', `${capital(person.look)}.`],
    ['Mood', `${person.mood.name}. ${person.mood.text}.`],
    ['Play them', `${capital(person.mannerism)}.`],
    [{ villain: 'Why here', patron: 'Their stake' }[part] ?? 'Why they are here', `${capital(person.connection)}.`],
    ['Wants', `${capital(person.want)}.`],
    ['Fears', `${capital(person.fear)}.`],
    ['Sounds like', el('q', { textContent: person.mood.say })],
    ['Secret', `${capital(person.secret)}.`],
  ]);
  details.classList.add('person');
  return section(role, stack(
    el('div', { className: 'who' }, el('p', {}, el('b', { textContent: person.name }), `, ${person.ancestry} ${person.occupation}`), another), details, ...rest));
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

// Only wording that has been changed is kept, so the standard scripts can improve.
function keepWording() {
  const changed = Object.entries({ intro: introBox.value, outro: outroBox.value }).filter(([name, value]) => value.trim() && value !== standard[name]);
  store(WORDING_KEY, changed.length ? JSON.stringify(Object.fromEntries(changed)) : null);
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

for (const field of [introBox, outroBox]) {
  field.addEventListener('change', () => {
    keepWording();
    show(readForm(shot.seed), { message: 'Script updated.' });
  });
}

// Each room in the order it is played: what to say, what happens, then who is there.
function render() {
  const { setup, scripts, rooms, attribution } = shot;
  const [entrance, challenge, setback, climax, ending] = rooms;
  const talker = challenge.challenge.npc;
  document.title = `${shot.title} - Rapid One-Shot Maker`;
  document.getElementById('attribution').textContent = attribution;
  sheet.replaceChildren(header(), tabs.bar(),
    tabs.panel('guardian', swap(entrance),
      pair(section('Intro script', readAloud(scripts.intro), introWording), premiseBox(entrance)),
      entranceBoxes(entrance), ...fight(entrance),
      personBox('Quest giver', 'patron', setup.patron, 'New quest giver', ...setup.patron.answers.map((answer) => lead(answer.name, answer.text)))),
    tabs.panel('challenge', swap(challenge), challengeBoxes(challenge),
      ...(talker ? [personBox('Who they meet', 'person', talker, 'New character'), statBlock(talker.statblock, `If it comes to a fight: ${talker.name}`)] : [])),
    tabs.panel('setback', swap(setback), setbackBoxes(setback)),
    tabs.panel('climax', swap(climax), climaxBoxes(climax), ...fight(climax),
      personBox('Villain', 'villain', setup.villain, 'New villain',
        said('At half health', climax.speech.bloodied), said('When they fall', climax.speech.end), lead('If the party loses', climax.defeat))),
    tabs.panel('reward', swap(ending), endingBoxes(ending),
      pair(section('Outro if they win', readAloud(scripts.outro.success)), section('Outro if they lose', readAloud(scripts.outro.failure))),
      outroWording, notesBox()));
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
