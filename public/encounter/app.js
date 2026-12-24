// The page draws the fight that the generator makes. The rules are all in encounters/, which the API runs too.
import {
  bracketButton, copyLink, createSaved, el, saveFile, say, section, setupMenu, setupMode, setupShortcuts, titleField,
} from './kit/kit.js';
import { creatures, factions, generateEncounter, membersOf, plural } from './encounters/encounter.js';
import { MOST_KINDS, MOST_OF_ONE, ParamError, parseEncounter, SCHEMA } from './encounters/params.js';
import { rich } from './dice.js';
import { statBlock } from './statblock.js';
import { balanceText, fightLines, toMarkdown, xpText } from './markdown.js';
import { closePrint, isPrinting, openPrint } from './kit/print.js';
import { printLayout } from './layout.js';

const PARTY = ['level', 'partySize', 'danger'];
const ROWS = ['faction', 'mix', 'place', 'hazard', 'start', 'aim', 'twist'];
const SHORTCUTS = { g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' };
const PRINT_SHORTCUTS = { b: 'print-back', r: 'print-reset', p: 'print-now' };
const PRINT_HASH = '#print';

const sheet = document.getElementById('sheet');
let fight; // the one on screen
let kept = {}; // the party, and whatever is locked, as in the address
let rerolls = {}; // how many times each part has been rolled again

// ---------- What is kept ----------

function readKept(seed) {
  const again = Object.entries(rerolls).map((pair) => pair.join(':')).join(',');
  return Object.fromEntries(Object.entries({ seed, ...kept, rerolls: again }).filter(([key, value]) => value && value !== String(SCHEMA[key].fallback)));
}

function setKept({ seed: _seed, rerolls: again = '', ...rest }) {
  kept = Object.fromEntries(Object.entries(rest).filter(([, value]) => value && value !== 'random'));
  rerolls = Object.fromEntries(again.split(',').filter(Boolean).map((part) => part.split(':')).map(([part, count]) => [part, Number(count)]));
}

/** Goes back to enemies that are rolled. */
const unlockEnemies = () => { delete kept.enemies; };

// ---------- Showing a fight ----------

/** The address always describes what is on screen, so it can be shared. Returns false if the options don't work. */
function show(query, { message, replace = false, focus } = {}) {
  try {
    fight = generateEncounter(parseEncounter(query));
  } catch (error) {
    if (!(error instanceof ParamError)) throw error;
    say(`Not valid: ${Object.keys(error.fields).map((name) => (SCHEMA[name]?.label ?? name).toLowerCase()).join(', ')}.`);
    return false;
  }
  const url = `?${new URLSearchParams({ ...query, seed: fight.seed })}`;
  if (replace) history.replaceState(null, '', url);
  else if (url !== location.search) history.pushState(null, '', url);
  render();
  say(typeof message === 'function' ? message() : message ?? '');
  if (focus) sheet.querySelector(focus)?.focus();
  return true;
}
const update = (message, focus) => show(readKept(fight.seed), { message, focus });
const begins = () => `${fight.group}. Roll initiative.`;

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
  if (show(query, { replace: true, message: begins })) return;
  const reason = document.getElementById('status').textContent;
  setKept({});
  show({}, { replace: true, message: () => `That link didn’t work (${reason.replace(/\.$/, '')}), so here’s a new fight.` });
}

/** Rolls a part until it changes, as the next one in the list may not suit this fight. */
function reroll(part) {
  delete kept[part];
  if (['faction', 'mix', 'enemies'].includes(part)) unlockEnemies();
  const shown = (one) => JSON.stringify(part === 'enemies' ? one.enemies : one[part].id);
  const before = shown(fight);
  for (let i = 0; i < 50; i++) {
    rerolls[part] = ((rerolls[part] ?? 0) + 1) % 1000;
    if (shown(generateEncounter(parseEncounter(readKept(fight.seed)))) !== before) return true;
  }
  return false;
}

function options(key) {
  const { type, min, max, options: list } = SCHEMA[key];
  return type === 'integer' ? Array.from({ length: max - min + 1 }, (_, i) => new Option(min + i, min + i)) : list.map(({ id, name }) => new Option(name, id));
}

function partyField(key) {
  const select = el('select', { 'aria-label': SCHEMA[key].label }, ...options(key));
  select.dataset.party = key;
  select.value = key === 'danger' ? fight.danger.id : fight.party[key];
  select.addEventListener('change', () => {
    kept[key] = select.value;
    // Asking for another danger is asking for other enemies.
    if (key === 'danger') unlockEnemies();
    update(() => (fight.custom ? `Your enemies are now ${balanceText(fight)}.` : begins()), `[data-party="${key}"]`);
  });
  return el('div', {}, el('dt', { textContent: SCHEMA[key].label }), el('dd', {}, select));
}

/** Something about the fight: choose it from the list, roll it again, or keep it for the next one. */
function row(key) {
  const { label } = SCHEMA[key];
  const now = () => fight[key].name;
  const locked = Object.hasOwn(kept, key);
  const select = el('select', { 'aria-label': label }, ...options(key));
  select.dataset.choose = key;
  select.value = fight[key].id;
  select.addEventListener('change', () => {
    kept[key] = select.value;
    if (key === 'faction' || key === 'mix') unlockEnemies();
    update(() => (fight[key].id === kept[key] ? `${label}: ${now()}. Locked.` : `These enemies can’t do that in a fight of this size. ${label}: ${now()}.`), `[data-choose="${key}"]`);
  });
  const again = bracketButton('New', () => {
    const changed = reroll(key);
    update(() => (changed ? `${label}: ${now()}.` : `Nothing else would suit this fight. ${label}: ${now()}.`), `[data-new="${key}"]`);
  }, { 'aria-label': `New ${label.toLowerCase()}` });
  again.dataset.new = key;
  const lock = el('button', { type: 'button', className: 'lock', textContent: locked ? 'Locked' : 'Lock', 'aria-label': `Lock ${label.toLowerCase()}`, 'aria-pressed': locked });
  lock.dataset.lock = key;
  lock.addEventListener('click', () => {
    if (locked) delete kept[key];
    else kept[key] = fight[key].id;
    update(locked ? `Unlocked ${label.toLowerCase()}.` : `Locked ${label.toLowerCase()}: ${now()}. Generate to change the rest.`, `[data-lock="${key}"]`);
  });
  return el('div', {}, el('dt', { textContent: label }), el('dd', {}, select, again, lock));
}

function header() {
  return el('header', { className: 'window' },
    el('div', { className: 'title' }, el('div', { className: 'naming' }, el('h2', {}, titleField({
      value: fight.title, label: 'Title', max: SCHEMA.title.max,
      onChange: (typed) => {
        if (typed) kept.title = typed;
        else delete kept.title;
        update(() => `Now called ${fight.title}.`);
      },
    })))),
    el('dl', { className: 'party' }, ...PARTY.map(partyField)),
    el('dl', { className: 'locks' }, ...ROWS.map(row)));
}

// ---------- The enemies ----------

/** Puts exactly these in the fight, and says what that does to it. */
function setEnemies(enemies, message, focus) {
  kept.enemies = enemies.map(({ id, count }) => `${id}:${count}`).join(',');
  update(() => `${message} Now ${balanceText(fight)}.`, focus);
}

function enemyRow(enemy) {
  const { enemies } = fight;
  const change = (step) => {
    const count = enemy.count + step;
    const next = enemies.map((e) => (e.id === enemy.id ? { ...e, count } : e)).filter((e) => e.count);
    setEnemies(next, `${count || 'No'} ${count === 1 ? enemy.name : plural(enemy.name)}.`, count ? `[data-step="${enemy.id}${step}"]` : '#add-enemy');
  };
  const button = (step, text, label, disabled) => {
    const made = bracketButton(text, () => change(step), { 'aria-label': label, disabled });
    made.dataset.step = `${enemy.id}${step}`;
    return made;
  };
  return el('tr', {},
    el('td', {}, el('span', { className: 'count' },
      button(-1, '−', `One fewer ${enemy.name}`, enemies.length === 1 && enemy.count === 1), el('b', { textContent: enemy.count }),
      button(1, '+', `One more ${enemy.name}`, enemy.count >= MOST_OF_ONE || enemy.unique))),
    el('td', { textContent: `${enemy.name}${enemy.leader ? ' (leader)' : ''}` }), el('td', { textContent: enemy.cr }), el('td', { textContent: enemy.statblock.ac }), el('td', { textContent: enemy.statblock.hp }));
}

function addEnemy() {
  const here = new Set(fight.enemies.map((e) => e.id));
  const group = (label, list) => el('optgroup', { label }, ...list.filter((c) => !here.has(c.id)).map(({ id, name, cr }) => new Option(`${name} (CR ${cr})`, id)));
  const own = membersOf(factions.find((f) => f.id === fight.faction.id));
  const others = [...creatures.values()].filter((c) => !own.includes(c)).sort((a, b) => a.name.localeCompare(b.name));
  const select = el('select', { id: 'add-enemy', 'aria-label': 'Add an enemy', disabled: here.size >= MOST_KINDS }, new Option('Add an enemy', ''), group(fight.faction.name, own), group('Everything else', others));
  select.addEventListener('change', () => setEnemies([...fight.enemies, { id: select.value, count: 1 }], `Added ${creatures.get(select.value).name}.`, '#add-enemy'));
  return select;
}

function enemiesBox() {
  const again = bracketButton('New enemies', () => {
    const changed = reroll('enemies');
    update(() => (changed ? begins() : 'There is no other way to make this fight.'), '#new-enemies');
  }, { id: 'new-enemies' });
  const locked = Object.hasOwn(kept, 'enemies');
  const lock = el('button', { type: 'button', className: 'lock', id: 'lock-enemies', textContent: locked ? 'Locked' : 'Lock', 'aria-label': 'Lock these enemies', 'aria-pressed': locked });
  lock.addEventListener('click', () => {
    if (locked) {
      unlockEnemies();
      update(begins, '#lock-enemies');
    } else setEnemies(fight.enemies, 'Locked these enemies.', '#lock-enemies');
  });
  const { rating } = fight.balance;
  return section('Enemies', el('div', { className: 'stack' },
    el('p', { className: 'rating' }, el('b', { textContent: rating.name }), ` for ${fight.party.partySize} at level ${fight.party.level}. ${xpText(fight)}`),
    el('table', { className: 'table enemies' },
      el('thead', {}, el('tr', {}, ...['Number', 'Enemy', 'CR', 'AC', 'HP'].map((name) => el('th', { scope: 'col', textContent: name })))),
      el('tbody', {}, ...fight.enemies.map(enemyRow))),
    el('div', { className: 'change' }, addEnemy(), again, lock),
    ...fightLines(fight).balance.map(line)));
}

// ---------- The rest of the sheet ----------

const line = ([label, text]) => el('p', { className: 'lead' }, label ? el('b', { textContent: `${label}: ` }) : null, rich(text));
const readAloud = () => el('div', { className: 'read' }, ...fight.readAloudParts.map((parts) => el('p', {}, ...parts.map(({ text, fact }) => (fact ? el('u', { textContent: text }) : text)))));

function render() {
  document.title = `${fight.title} - Rapid Encounter Maker`;
  document.getElementById('attribution').textContent = fight.attribution;
  const { running, place } = fightLines(fight);
  const stack = (lines) => el('div', { className: 'stack' }, ...lines.map(line));
  sheet.replaceChildren(header(),
    el('div', { className: 'pair' }, section('Read aloud', readAloud()), enemiesBox()),
    el('div', { className: 'pair' }, section('Running the fight', stack(running)), section('Use the place', stack(place))),
    ...fight.enemies.map((enemy) => statBlock(enemy.statblock, enemy.name, enemy.description)));
}

// ---------- Printing ----------
// The layout has an address of its own, so the browser's Back button returns to the sheet.

function showPrint() {
  openPrint({ ...printLayout(sheet, fight.attribution), key: `print-layout:${fight.seed}` });
}

function startPrint() {
  history.pushState(null, '', `${location.search}${PRINT_HASH}`);
  showPrint();
}

document.getElementById('print-back').addEventListener('click', () => {
  history.replaceState(null, '', location.search);
  closePrint();
  say(`Back to ${fight.title}.`);
  document.getElementById('print').focus();
});

// ---------- Events ----------

document.getElementById('generate').addEventListener('click', () => {
  delete kept.title;
  rerolls = {};
  show(readKept(), { message: begins });
});

document.getElementById('copy').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', startPrint);
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify(fight, null, 2), 'application/json', fight.title, 'json'),
  pdf: startPrint, // the browser makes the PDF, from the same layout as printing
  markdown: () => saveFile(toMarkdown(fight), 'text/markdown', fight.title, 'md'),
});
setupShortcuts(() => (isPrinting() ? PRINT_SHORTCUTS : SHORTCUTS));

const saved = createSaved('saved-encounters');
document.getElementById('save').addEventListener('click', () => saved.add({
  name: fight.title, summary: `${fight.balance.rating.name}, level ${fight.party.level}, ${fight.group}`, query: readKept(fight.seed),
}));
window.addEventListener('popstate', openAddress);

openAddress();
