// The page draws what the generator makes. The rules are all in generator/, which the API runs too.
import {
  box, bracketButton, copyLink, createSaved, createTabs, el, facts, lockRow, recall, saveFile, say, section,
  setupMenu, setupMode, setupShortcuts, store, titleField,
} from './kit/kit.js';
import { describeOptions, ParamError, parse } from './generator/params.js';
import { generateOneShot } from './generator/oneshot.js';
import { toMarkdown } from './markdown.js';
import { rich } from './dice.js';
import { statBlock } from './statblock.js';

const GROUPS = {
  Party: ['level', 'partySize', 'danger', 'threat'],
  Story: ['goal', 'setting', 'faction', 'villain', 'hazard', 'hook', 'time'],
  Rooms: ['guardian', 'challenge', 'setback', 'climax', 'reward'],
};
const FIELDS = Object.values(GROUPS).flat();
const NOTES_KEY = 'one-shot-notes';
const NEW_LABEL = { guardian: 'New entrance', challenge: 'New challenge', setback: 'New setback', climax: 'New climax', reward: 'New ending' };

const form = document.getElementById('options');
const sheet = document.getElementById('sheet');
// Each tab has everything needed to run that room.
const tabs = createTabs({ script: 'Script', guardian: '1 Entrance', challenge: '2 Challenge', setback: '3 Setback', climax: '4 Climax', reward: '5 Ending' }, 'Script and rooms');

const options = describeOptions().oneshots;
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
  try {
    shot = generateOneShot(parse('oneshots', query));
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
  delete query.tone; // older links can still have one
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

// Who is playing, beside the title.
function partyFields() {
  const { level, partySize } = shot.settings;
  const before = shot.rooms[3].encounter.enemies[0].name;
  const levelMessage = (picked) => {
    const now = shot.rooms[3].encounter.enemies.find((enemy) => enemy.leader).name;
    return `Now for level ${picked}.${now === before ? '' : ` ${now} leads the last fight.`}`;
  };
  const field = (label, select) => el('div', {}, el('dt', { textContent: label }), el('dd', {}, select));
  return el('dl', { className: 'party' }, field('Level', quickSelect('Level', 'level', level, levelMessage)),
    field('Players', quickSelect('Players', 'partySize', partySize)));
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
      el('div', { className: 'naming' }, el('h2', {}, titleField({
        value: shot.title, label: 'Title', max: options.title.max,
        onChange: (typed) => {
          title = typed;
          show(readForm(shot.seed), { message: () => `Now called ${shot.title}.` });
        },
      })), newTitle), partyFields()),
    el('dl', { className: 'locks' },
      lock('Goal', 'goal', setup.goal.name, setup.goal.id),
      lock('Setting', 'setting', setup.setting.name, setup.setting.id),
      lock('Enemies', 'faction', setup.faction.name, setup.faction.id),
      lock('Villain', 'villain', setup.villain.type.name, setup.villain.type.id),
      lock('Hazard', 'hazard', setup.hazard.name, setup.hazard.id)),
    numbers());
}

// The numbers behind every room. The first two can be changed on the spot.
function numbers() {
  const { settings, difficulty } = shot;
  const change = (label, name, value) => el('div', { className: 'box' }, el('dt', { textContent: label }), el('dd', {}, quickSelect(label, name, value)));
  return el('dl', { className: 'boxes' }, change('Danger', 'danger', settings.danger),
    change('Threat', 'threat', settings.threat.id), box('Usual DC', difficulty.dc));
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
  const select = el('select', { name, 'aria-label': `Room ${room.number}: choose` }, ...Object.entries(Object.groupBy(list, (entry) => entry.type)).map(([type, entries]) =>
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
  return el('div', { className: 'swap' }, select, another);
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

function climaxBoxes(room) {
  const { encounter: { specialRule, threat }, contest } = room;
  const how = contest ? waysThrough({ ...room.encounter.tactic, ...contest, costLabel: 'If it goes wrong' }) : [twist(room)];
  return pair(script(room), section(contest ? 'How it ends' : 'The fight', stack(...how,
    specialRule && !contest ? el('p', { className: 'rule' }, el('b', { textContent: `${threat.name}: ` }), rich(specialRule)) : null,
    contest?.ifFight ? lead('If it comes to a fight', contest.ifFight) : null,
    lead('The villain', room.villainRole), fightNotes(room), ...room.features.map((feature) => lead(feature.name, feature.text)), ...dangersIn(room), scene(room))));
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
    ['Wants', `${capital(person.want)}.`],
    ['Secret', `${capital(person.secret)}.`],
  ]);
  details.classList.add('person');
  return section(role, stack(
    el('div', { className: 'who' }, el('p', {}, el('b', { textContent: person.name }), `, ${person.ancestry} ${person.occupation}`), another), details,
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

// The scripts, then each room in the order it is played: what to say, what happens, then who is there.
function render() {
  const { setup, scripts, rooms, attribution } = shot;
  const [entrance, challenge, setback, climax, ending] = rooms;
  const talker = challenge.challenge.npc;
  document.title = `${shot.title} - Rapid One-Shot Maker`;
  document.getElementById('attribution').textContent = attribution;
  sheet.replaceChildren(header(), tabs.bar(),
    tabs.panel('script',
      pair(section('Intro script', readParts(scripts.introParts)), premiseBox()),
      pair(section('Outro if they win', readAloud(scripts.outro.success)), section('Outro if they lose', readAloud(scripts.outro.failure))),
      personBox('Quest giver', 'patron', setup.patron, 'New quest giver')),
    tabs.panel('guardian', swap(entrance), entranceBoxes(entrance), ...(entrance.encounter ? stats(entrance) : [])),
    tabs.panel('challenge', swap(challenge), challengeBoxes(challenge),
      ...(talker ? [personBox('Who they meet', 'person', talker, 'New character')] : [])),
    tabs.panel('setback', swap(setback), setbackBoxes(setback), ...(setback.encounter ? stats(setback) : [])),
    tabs.panel('climax', swap(climax), climaxBoxes(climax), ...stats(climax),
      personBox('Villain', 'villain', setup.villain, 'New villain')),
    tabs.panel('reward', swap(ending), endingBoxes(ending), notesBox()));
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
  // A new type of room can't keep an entry of the old type.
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

buildFields();
openAddress();
