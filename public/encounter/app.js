// The page draws the fight that the generator makes. The rules are all in encounters/, which the API runs too.
import {
  bracketButton, copyLink, createSaved, el, saveFile, savePicture, say, section, setupMenu, setupMode, setupShortcuts, titleField,
} from './kit/kit.js';
import { creatures, factions, generateEncounter, membersOf, plural, themes } from './encounters/encounter.js';
import { MOST_KINDS, MOST_OF_ONE, ParamError, parseEncounter, RETIRED, SCHEMA } from './encounters/params.js';
import { rich } from './dice.js';
import { statBlock } from './statblock.js';
import { balanceText, fightLines, partyText, toMarkdown, xpText } from './markdown.js';
import { closePrint, isPrinting, openPrint, printPicture } from './kit/print.js';
import { printLayout } from './layout.js';

const MIXED = 'mixed'; // in the list of levels, for a party that isn't all the same
const SHORTCUTS = { g: 'generate', s: 'save', c: 'copy', d: 'download', p: 'print', m: 'mode' };
const PRINT_SHORTCUTS = { b: 'print-back', r: 'print-reset', p: 'print-now' };
const PRINT_HASH = '#print';

const sheet = document.getElementById('sheet');
let fight; // the one on screen
let kept = {}; // what was asked for, as in the address

// ---------- What is kept ----------

const readKept = (seed) => Object.fromEntries(Object.entries({ seed, ...kept }).filter(([key, value]) => value && value !== String(SCHEMA[key].fallback)));

function setKept({ seed: _seed, ...rest }) {
  kept = Object.fromEntries(Object.entries(rest).filter(([, value]) => value && value !== 'random'));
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
const begins = () => `${fight.group}. ${fight.risk ? `Risky for level ${Math.min(...fight.party.levels)}. ` : ''}Roll initiative.`;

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
  // A theme used to be called a faction.
  const query = Object.fromEntries([...new URLSearchParams(location.search)].filter(([key]) => !RETIRED.includes(key)).map(([key, value]) => [key === 'faction' ? 'theme' : key, value]));
  setKept(query);
  if (show(query, { replace: true, message: begins })) return;
  const reason = document.getElementById('status').textContent;
  setKept({});
  show({}, { replace: true, message: () => `That link didn’t work (${reason.replace(/\.$/, '')}), so here’s a new fight.` });
}

// ---------- What is asked for ----------

const range = ({ min, max }) => Array.from({ length: max - min + 1 }, (_, i) => new Option(min + i, min + i));
function rated() {
  if (fight.custom) return `Your enemies are now ${balanceText(fight)}.`;
  const isOther = kept.mix && kept.mix !== fight.mix.id;
  return `${isOther ? `That mix can’t make a fight of this size, so here is ${fight.mix.name.toLowerCase()}. ` : ''}${begins()}`;
}

function field(id, label, options, value, onChange) {
  const select = el('select', { id, 'aria-label': label }, ...options);
  select.value = value;
  select.addEventListener('change', () => {
    onChange(select.value);
    update(rated, `#${id}`);
  });
  return el('div', {}, el('dt', { textContent: label }), el('dd', {}, select));
}

function setLevels(levels) {
  delete kept.level;
  delete kept.partySize;
  kept.levels = levels.join(',');
}

function choices() {
  const { levels, partySize } = fight.party;
  const isMixed = Object.hasOwn(kept, 'levels');
  // Asking for another danger, theme or mix is asking for other enemies.
  const choose = (key) => (value) => {
    unlockEnemies();
    if (value) kept[key] = value;
    else delete kept[key];
  };
  const named = (key) => SCHEMA[key].options.map(({ id, name }) => new Option(name, id));
  const any = (key) => new Option(kept[key] ? 'Any' : `Any (${fight[key].name})`, '');
  const group = (label, list) => el('optgroup', { label }, ...list.map(({ id, name }) => new Option(name, id)));
  return [
    el('dl', { className: 'asked' },
      field('party-size', SCHEMA.partySize.label, range(SCHEMA.partySize), partySize, (value) => {
        // Anybody new is the same level as the last one.
        if (isMixed) setLevels(Array.from({ length: Number(value) }, (_, i) => levels[i] ?? levels.at(-1)));
        else kept.partySize = value;
      }),
      field('level', SCHEMA.level.label, [...range(SCHEMA.level), new Option('Mixed', MIXED)], isMixed ? MIXED : levels[0], (value) => {
        if (value === MIXED) setLevels(levels);
        else {
          Object.assign(kept, { level: value, partySize: String(partySize) });
          delete kept.levels;
        }
      }),
      field('danger', SCHEMA.danger.label, named('danger'), fight.danger.id, choose('danger')),
      field('theme', SCHEMA.theme.label, [any('theme'), group('Themes', themes.filter((theme) => !factions.includes(theme))), group('Creatures', [...factions].sort((a, b) => a.name.localeCompare(b.name)))], kept.theme ?? '', choose('theme')),
      field('mix', SCHEMA.mix.label, [any('mix'), ...named('mix')], kept.mix ?? '', choose('mix'))),
    isMixed ? el('dl', { className: 'asked levels' }, ...levels.map((level, i) => field(`level-${i + 1}`, `Player ${i + 1} level`, range(SCHEMA.level), level,
      (value) => setLevels(levels.map((one, j) => (j === i ? value : one)))))) : null,
  ];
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
    ...choices().filter(Boolean));
}

// ---------- The enemies ----------

const enemyList = (enemies) => enemies.map(({ id, count }) => `${id}:${count}`).join(',');

/** Puts exactly these in the fight, and says what that does to it. */
function setEnemies(enemies, message, focus) {
  kept.enemies = enemyList(enemies);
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
  const own = membersOf(themes.find(({ id }) => id === fight.theme.id));
  const others = [...creatures.values()].filter((c) => !own.includes(c)).sort((a, b) => a.name.localeCompare(b.name));
  const select = el('select', { id: 'add-enemy', 'aria-label': 'Add an enemy', disabled: here.size >= MOST_KINDS }, new Option('Add an enemy', ''), group(fight.theme.name, own), group('Everything else', others));
  select.addEventListener('change', () => setEnemies([...fight.enemies, { id: select.value, count: 1 }], `Added ${creatures.get(select.value).name}.`, '#add-enemy'));
  return select;
}

function enemiesBox() {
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
    el('p', { className: 'rating' }, el('b', { textContent: rating.name }), ` for ${partyText(fight)}. ${xpText(fight)}`),
    el('table', { className: 'table enemies' },
      el('thead', {}, el('tr', {}, ...['Number', 'Enemy', 'CR', 'AC', 'HP'].map((name) => el('th', { scope: 'col', textContent: name })))),
      el('tbody', {}, ...fight.enemies.map(enemyRow))),
    el('div', { className: 'change' }, addEnemy(), lock),
    ...fightLines(fight).map(line)));
}

// ---------- The rest of the sheet ----------

const line = ([label, text]) => el('p', { className: 'lead' }, label ? el('b', { textContent: `${label}: ` }) : null, rich(text));

function render() {
  document.title = `${fight.title} - Rapid Encounter Maker`;
  document.getElementById('attribution').textContent = fight.attribution;
  sheet.replaceChildren(header(), enemiesBox(),
    ...fight.enemies.map((enemy) => statBlock(enemy.statblock, enemy.name, enemy.description)));
}

// ---------- Printing ----------
// The layout has an address of its own, so the browser's Back button returns to the sheet.

const toPrint = () => ({ ...printLayout(sheet, fight.attribution), key: `print-layout:${fight.seed}` });
const showPrint = () => openPrint(toPrint());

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
  unlockEnemies();
  show(readKept(), { message: begins });
});

document.getElementById('copy').addEventListener('click', copyLink);
document.getElementById('print').addEventListener('click', startPrint);
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  json: () => saveFile(JSON.stringify(fight, null, 2), 'application/json', fight.title, 'json'),
  pdf: startPrint, // the browser makes the PDF, from the same layout as printing
  png: () => savePicture(() => printPicture(toPrint()), fight.title),
  markdown: () => saveFile(toMarkdown(fight), 'text/markdown', fight.title, 'md'),
});
setupShortcuts(() => (isPrinting() ? PRINT_SHORTCUTS : SHORTCUTS));

const saved = createSaved('saved-encounters');
// Saved with its enemies, so that it is still the same fight when the library changes, or in another tool.
document.getElementById('save').addEventListener('click', () => saved.add({
  name: fight.title, summary: `${fight.balance.rating.name} for ${partyText(fight)}, ${fight.group}`, query: { ...readKept(fight.seed), enemies: enemyList(fight.enemies) },
}));
window.addEventListener('popstate', openAddress);

openAddress();
