// Initiative and hit points for one fight. Kept in the browser, so a refresh in the middle of a fight loses nothing.
import { bracketButton, el, recall, say, store } from './kit/kit.js';
import { modifier } from './statblock.js';

const KEY = 'one-shot-tracker';
const NAMES_KEY = 'one-shot-players';
const FIGHTS_KEPT = 10;

/** `id` names the fight. The same id with different enemies starts afresh. */
export function tracker({ id, enemies, players }) {
  const names = recall(NAMES_KEY) ?? [];
  const makeup = `${players}|${enemies.map((e) => `${e.name}×${e.count}`).join()}`;
  const fresh = () => ({
    makeup, round: 0, turn: 0,
    rows: [
      ...Array.from({ length: players }, (_, i) => ({ player: i })),
      ...enemies.flatMap((enemy, kind) => Array.from({ length: enemy.count }, (_, i) => ({
        kind, name: enemy.count > 1 ? `${enemy.name} ${i + 1}` : enemy.name, ac: enemy.statblock.ac, hp: enemy.statblock.hp, max: enemy.statblock.hp,
      }))),
    ],
  });
  const kept = recall(KEY)?.[id];
  let state = kept?.makeup === makeup ? kept : fresh();
  const root = el('div', { className: 'stack' });

  const keep = () => {
    const { [id]: _old, ...others } = recall(KEY) ?? {};
    store(KEY, JSON.stringify(Object.fromEntries([...Object.entries(others).slice(1 - FIGHTS_KEPT), [id, state]])));
  };
  const nameOf = (row) => (row.player === undefined ? row.name : names[row.player] || `Player ${row.player + 1}`);
  const sort = () => state.rows.sort((a, b) => (b.initiative ?? -99) - (a.initiative ?? -99));
  const isDown = (row) => row.max !== undefined && row.hp === 0;

  const change = (message) => {
    keep();
    draw();
    if (message) say(message);
  };

  function field(row, label, value, onChange, props = {}) {
    const input = el('input', { type: 'text', value: value ?? '', autocomplete: 'off', 'aria-label': `${label}, ${nameOf(row)}`, ...props });
    input.addEventListener('change', () => onChange(input.value.trim()));
    input.addEventListener('keydown', (event) => { if (event.key === 'Enter') input.blur(); });
    return input;
  }

  function setInitiative(row, typed) {
    const acting = state.rows[state.turn];
    row.initiative = typed === '' || Number.isNaN(Number(typed)) ? undefined : Number(typed);
    sort();
    if (state.round) state.turn = state.rows.indexOf(acting);
    change();
  }

  // 12 sets hit points to 12, while -5 takes off 5 and +5 heals 5.
  function setHitPoints(row, typed) {
    const value = Number(typed.replace('−', '-'));
    if (typed === '' || Number.isNaN(value)) return draw();
    const before = row.hp;
    row.hp = Math.round(Math.min(row.max, Math.max(0, /^[+−-]/.test(typed) ? row.hp + value : value)));
    const half = row.hp > 0 && row.hp <= row.max / 2 && before > row.max / 2;
    return change(isDown(row) ? `${row.name} is down.` : `${row.name} is on ${row.hp} of ${row.max}${half ? ', at half or less' : ''}.`);
  }

  function line(row, index) {
    const acting = state.round > 0 && index === state.turn;
    const player = row.player !== undefined;
    return el('tr', { className: [acting && 'acting', isDown(row) && 'down'].filter(Boolean).join(' '), ...(acting && { 'aria-current': 'true' }) },
      el('td', {}, field(row, 'Initiative', row.initiative, (typed) => setInitiative(row, typed), { inputMode: 'numeric', maxLength: 3 })),
      el('th', { scope: 'row' }, player ? field(row, 'Name', names[row.player], (typed) => {
        names[row.player] = typed.slice(0, 30);
        store(NAMES_KEY, JSON.stringify(names));
        draw();
      }, { placeholder: `Player ${row.player + 1}`, maxLength: 30 }) : row.name),
      el('td', { textContent: row.ac ?? '' }),
      el('td', {}, player ? null : el('span', { className: 'hp' },
        field(row, 'Hit points', row.hp, (typed) => setHitPoints(row, typed), { maxLength: 4 }), `/ ${row.max}`)),
      el('td', {}, field(row, 'Notes', row.note, (typed) => { row.note = typed; keep(); }, { maxLength: 60, placeholder: 'Notes' })));
  }

  function rollInitiative() {
    const rolled = enemies.map((enemy) => 1 + Math.floor(Math.random() * 20) + modifier(enemy.statblock.scores[1]));
    for (const row of state.rows) if (row.kind !== undefined) row.initiative = rolled[row.kind];
    sort();
    Object.assign(state, { round: 0, turn: 0 });
    change('Initiative rolled for the enemies. Type in what the players rolled.');
  }

  function nextTurn() {
    if (!state.round) Object.assign(state, { round: 1, turn: 0 });
    else {
      for (let i = 0; i < state.rows.length; i++) {
        state.turn = (state.turn + 1) % state.rows.length;
        if (state.turn === 0) state.round++;
        if (!isDown(state.rows[state.turn])) break;
      }
    }
    change(`Round ${state.round}: ${nameOf(state.rows[state.turn])}.`);
  }

  function button(label, onClick) {
    return bracketButton(label, () => {
      onClick();
      [...root.querySelectorAll('button')].find((other) => other.textContent === label)?.focus();
    });
  }

  function draw() {
    root.replaceChildren(
      el('div', { className: 'turns' }, button('Roll initiative', rollInitiative), button('Next turn', nextTurn),
        button('Reset', () => { state = fresh(); change('Tracker reset.'); }), el('p', { textContent: state.round ? `Round ${state.round}` : 'Not started' })),
      el('table', { className: 'table tracker' },
        el('thead', {}, el('tr', {}, ...['Init', 'Who', 'AC', 'HP', 'Notes'].map((name) => el('th', { scope: 'col', textContent: name })))),
        el('tbody', {}, ...state.rows.map(line))),
      el('p', { className: 'screen-only', textContent: 'In HP, type −5 for damage or +5 to heal.' }));
  }

  draw();
  return root;
}
