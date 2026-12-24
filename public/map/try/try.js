// The page for trying out a map maker with a toolbox. What each tool does to the map is in floor.js.
import { bracketButton, el, say, setupMode, setupShortcuts } from '../kit/kit.js';
import { newSeed } from '../maps/random.js';
import { toSvg } from './draw.js';
import { addThing, at, blank, canOpen, changeThing, changeWalls, drawFloor, eraseFloor, fits, generated, GROUNDS, isBarrier, keyOf, levelOf, linesAlong, objectAt, objectOver, OBJECTS, paint, removeThing, roomAt, squaresIn, toggleOpening, TRAPS, turnThing } from './floor.js';

const NS = 'http://www.w3.org/2000/svg';
const S = 20; // units to a square, with a margin of one square, as draw.js draws it
const INK = { fore: 'var(--fore)', back: 'var(--back)' };
const TOOLS = {
  room: { name: 'Make room', hint: 'Drag out a room. Overlap another to join it. One square wide makes a passage, which opens into the rooms it is drawn through.', options: { shape: ['Room shape', ['square', 'round']], walls: ['Wall type', ['smooth', 'rough']] } },
  wall: { name: 'Add wall', hint: 'Drag along the grid to add a wall across some floor. Click a wall between two floors to take it away.' },
  door: { name: 'Add door', hint: 'Click a wall for a door, and click the door to take it away.' },
  window: { name: 'Add window', hint: 'Click a wall for a window, and click the window to take it away.' },
  paint: { name: 'Paint floor', hint: 'Drag to paint. On empty rock, outdoor, water and path make open ground with no walls. Paint stays on the side of a wall it starts on.', options: { ground: ['Floor', GROUNDS], brush: ['Paint', ['squares', 'area', 'whole room']] } },
  object: { name: 'Add object', hint: 'Click where the object goes, or drag to make it any size.', options: { object: ['Object', Object.keys(OBJECTS)] } },
  trap: { name: 'Add trap', hint: 'Click where the trap goes, or drag to make it any size. Objects can stand on it.', options: { trap: ['Trap', Object.keys(TRAPS)] } },
  label: { name: 'Add label', hint: 'Type a name, then click where it goes.' },
  select: { name: 'Move', hint: 'Drag an object, trap or label to move it. R turns the selected one and Delete removes it.' },
  erase: { name: 'Erase', hint: 'Drag over floor to take it away.' },
};
/** What is chosen for each tool, which it keeps while others are in use. */
const chosen = { shape: 'square', walls: 'smooth', ground: 'outdoor', brush: 'squares', object: 'pillar', trap: 'spike' };
const holder = document.getElementById('map');
const toolbox = document.getElementById('tools');
let state;
let past = [];
let tool = 'room';
let selected = null; // the id of an object or label
let drag = null; // { from, latest, and what is being dragged: thing, area, lines or squares }
let hover = null;
let waiting = 0;

// ---------- Drawing ----------

const svgEl = (tag, props, ...children) => {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};
const rect = (x, y, width, height, more) => svgEl('rect', { x, y, width, height, ...more });
const fine = (d) => svgEl('path', { class: 'fine', d });

/** Each is drawn to fill a size in units, the way round it starts, and turned from there. */
const LOOKS = {
  pillar: (w, h) => [0.3, 0.175].map((part, i) => svgEl('ellipse', { ...(i && { class: 'fine' }), cx: w / 2, cy: h / 2, rx: w / 2 - Math.min(w, h) * (0.5 - part), ry: h / 2 - Math.min(w, h) * (0.5 - part) })),
  rock: (w, h) => [svgEl('polygon', { points: [[0.2, 0.5], [0.35, 0.24], [0.65, 0.24], [0.8, 0.5], [0.65, 0.76], [0.35, 0.76]].map(([x, y]) => {
    // The gap round it stays the same, however big it is.
    const gap = Math.min(w, h);
    return `${(x - 0.2) / 0.6 * (w - gap * 0.4) + gap * 0.2},${(y - 0.24) / 0.52 * (h - gap * 0.48) + gap * 0.24}`;
  }).join(' ') })],
  table: (w, h) => {
    const gap = Math.min(2, Math.min(w, h) / 8);
    return [rect(gap, gap, w - 2 * gap, h - 2 * gap, { rx: Math.min(3, gap * 1.5) })];
  },
  spike: (w, h) => {
    const [across, down] = [Math.max(1, Math.round((w - 4) / 8)), Math.max(1, Math.round((h - 4) / 8))];
    const [dx, dy] = [(w - 4) / across, (h - 4) / down];
    const spikes = Array.from({ length: across * down }, (_, i) => `M${2 + dx * ((i % across) + 0.2)} ${2 + dy * (Math.floor(i / across) + 0.85)}l${dx * 0.3} ${-dy * 0.7}l${dx * 0.3} ${dy * 0.7}z`);
    return [rect(1, 1, w - 2, h - 2), svgEl('path', { class: 'solid', d: spikes.join('') })];
  },
  pit: (w, h) => {
    const gap = Math.min(w, h) * 0.25;
    return [rect(1, 1, w - 2, h - 2), svgEl('rect', { class: 'solid', x: gap, y: gap, width: w - 2 * gap, height: h - 2 * gap }), fine(`M1 1L${gap} ${gap}M${w - 1} 1L${w - gap} ${gap}M1 ${h - 1}L${gap} ${h - gap}M${w - 1} ${h - 1}L${w - gap} ${h - gap}`)];
  },
  ward: (w, h) => {
    const [rx, ry] = [w / 2 - 1.5, h / 2 - 1.5];
    const star = [0, 2, 4, 1, 3].map((n) => (n * 2 * Math.PI) / 5 - Math.PI / 2).map((angle) => `${w / 2 + Math.cos(angle) * rx * 0.78},${h / 2 + Math.sin(angle) * ry * 0.78}`);
    return [svgEl('ellipse', { cx: w / 2, cy: h / 2, rx, ry }), svgEl('ellipse', { class: 'fine', cx: w / 2, cy: h / 2, rx: rx * 0.78, ry: ry * 0.78 }), svgEl('polygon', { class: 'fine', points: star.join(' ') })];
  },
  plate: (w, h) => {
    const gap = Math.min(w, h) * 0.24;
    return [rect(1, 1, w - 2, h - 2, { 'stroke-dasharray': '2.5 1.5' }), rect(gap, gap, w - 2 * gap, h - 2 * gap, { rx: 1 })];
  },
  chair: (w, h) => [rect(1.5, 1.5, w - 3, h - 3, { rx: 1.5 }), fine(`M1.5 ${1.5 + (h - 3) * 0.3}H${w - 1.5}`)],
};

function drawThing(thing) {
  const [cx, cy] = [(thing.x + thing.width / 2 + 1) * S, (thing.y + thing.height / 2 + 1) * S];
  if (thing.kind === 'label') {
    const text = svgEl('text', { class: 'name-text', x: (thing.x + 1) * S, y: (thing.y + 1) * S });
    text.textContent = thing.text;
    return text;
  }
  const [width, height] = (thing.turn ?? 0) % 2 ? [thing.height, thing.width] : [thing.width, thing.height];
  return svgEl('g', { class: 'thing', transform: `translate(${cx} ${cy}) rotate(${(thing.turn ?? 0) * 90}) translate(${(-width * S) / 2} ${(-height * S) / 2})` }, ...LOOKS[thing.kind](width * S, height * S));
}

function draw(shown = state) {
  const svg = document.importNode(new DOMParser().parseFromString(toSvg(shown, INK), 'image/svg+xml').documentElement, true);
  for (const thing of [...shown.things].sort((a, b) => levelOf(a) - levelOf(b))) {
    const node = drawThing(thing);
    node.dataset.id = thing.id;
    svg.append(node);
  }
  holder.replaceChildren(svg);
  mark(shown);
}

const stroke = (lines) => svgEl('path', { class: 'aim line', d: lines.map((line) => `M${(line.x + 1) * S} ${(line.y + 1) * S}${line.side === 'west' ? 'v' : 'h'}${S}`).join('') });
const outline = ({ x, y, width, height }, name = '') => rect((x + 1) * S, (y + 1) * S, width * S, height * S, { class: `aim ${name}` });

/** Shows what a click would do, or what is selected. */
function mark(shown = state) {
  const svg = holder.querySelector('svg');
  svg.querySelectorAll('.aim').forEach((node) => node.remove());
  const thing = shown.things.find(({ id }) => id === selected);
  if (tool === 'select' && thing) {
    if (thing.kind !== 'label') svg.append(outline(thing));
    else {
      const { x, y, width, height } = svg.querySelector(`[data-id="${thing.id}"]`).getBBox();
      svg.append(rect(x - 3, y - 2, width + 6, height + 4, { class: 'aim' }));
    }
  }
  if (drag?.area) svg.append(outline(drag.area, tool));
  else if (drag?.lines) svg.append(stroke(drag.lines));
  else if (hover && !drag) {
    const [px, py] = hover;
    if (['room', 'erase', 'paint'].includes(tool)) svg.append(outline({ x: Math.floor(px), y: Math.floor(py), width: 1, height: 1 }, tool));
    if (tool === 'wall' || isOpening()) {
      const line = lineNear(hover);
      if (line) svg.append(stroke([line]));
    }
    if (isPlacing()) {
      const ghost = objectAt(chosen[tool], px, py);
      if (fits(state, ghost)) svg.append(outline(ghost));
    }
  }
}

const isPlacing = () => tool === 'object' || tool === 'trap';
const isOpening = () => tool === 'door' || tool === 'window';
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// ---------- Changes ----------

function keep(next, message) {
  if (next === state) return false;
  past = [...past, state].slice(-200);
  state = next;
  draw();
  say(message);
  return true;
}

function start(next, message) {
  past = [];
  selected = null;
  state = next;
  draw();
  say(message);
}

function undo() {
  if (!past.length) return say('Nothing to undo.');
  state = past.pop();
  draw();
  say('Change undone.');
}

const rooms = (one) => Object.values(one.spaces).filter((space) => !space.passage && !space.open).length;
function describe(before, after) {
  const [was, now] = [rooms(before), rooms(after)];
  if (isPlacing()) return `${capital(chosen[tool])}${tool === 'trap' ? ' trap' : ''} added.`;
  if (tool === 'paint') return `Painted as ${chosen.ground}.`;
  if (tool === 'wall' && now === was) return [...before.walls].some((line) => !isBarrier(after, line)) || after.opens.size > before.opens.size ? 'Wall removed.' : 'Wall added.';
  if (tool === 'room' && now === was + 1) return 'Room added.';
  if (now < was) return `${now} ${now === 1 ? 'room' : 'rooms'} now.`;
  if (now > was) return `${now} rooms now.`;
  return tool === 'erase' ? 'Floor erased.' : 'Floor added.';
}

// ---------- Pointer ----------

const locate = (event) => {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(holder.querySelector('svg').getScreenCTM().inverse());
  return [point.x / S - 1, point.y / S - 1];
};

const isInside = (line) => Boolean(at(state, [line.x, line.y]) && at(state, line.side === 'west' ? [line.x - 1, line.y] : [line.x, line.y - 1]));

/** The nearest line to a point that the tool can change, if it is close enough. */
function lineNear([px, py]) {
  return [
    { x: Math.round(px), y: Math.floor(py), side: 'west', off: Math.abs(px - Math.round(px)) },
    { x: Math.floor(px), y: Math.round(py), side: 'north', off: Math.abs(py - Math.round(py)) },
  ].sort((a, b) => a.off - b.off).find((line) => line.off < 0.4 && (tool === 'wall' ? isInside(line) : canOpen(state, line))) ?? null;
}

const thingUnder = (event) => {
  const id = Number(event.target.closest?.('[data-id]')?.dataset.id);
  return state.things.find((thing) => thing.id === id) ?? null;
};

/** The whole squares between two points, within the map. */
function areaTo([ax, ay], [bx, by]) {
  const clamp = (n, most) => Math.max(0, Math.min(most - 1, Math.floor(n)));
  const [x1, x2, y1, y2] = [clamp(ax, state.width), clamp(bx, state.width), clamp(ay, state.height), clamp(by, state.height)];
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x1 - x2) + 1, height: Math.abs(y1 - y2) + 1 };
}

const half = (n) => Math.round(n * 2) / 2;

holder.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  event.preventDefault(); // or it would select the numbers
  if (document.activeElement !== document.body) document.activeElement.blur?.();
  const point = locate(event);
  const square = point.map(Math.floor);
  if (tool === 'paint' && chosen.brush === 'whole room') {
    if (!at(state, square)) say('There’s no room there. Choose Squares or Area to paint open ground.');
    else keep(paint(state, roomAt(state, square), chosen.ground), `Painted as ${chosen.ground}.`);
  } else if (isPlacing() || ['room', 'erase', 'wall', 'paint'].includes(tool)) {
    drag = { from: point, latest: state };
    if (tool === 'paint' && chosen.brush === 'squares') drag.squares = [square];
    holder.setPointerCapture(event.pointerId);
    follow(point);
  } else if (tool === 'select') {
    const thing = thingUnder(event);
    selected = thing?.id ?? null;
    if (thing) {
      drag = { from: point, thing, latest: state };
      holder.setPointerCapture(event.pointerId);
    }
    mark();
  } else if (isOpening()) {
    const line = lineNear(point);
    if (!line) say(`A ${tool} goes on a wall.`);
    else keep(toggleOpening(state, line, tool), `${capital(tool)} ${state[`${tool}s`].has(keyOf(line)) ? 'removed' : 'added'}.`);
  } else if (tool === 'label') {
    const input = toolbox.querySelector('input');
    const text = input.value.replace(/\s+/g, ' ').trim();
    if (!text) {
      input.focus();
      say('Type a name first.');
    } else {
      keep(addThing(state, { kind: 'label', text, x: half(point[0]), y: half(point[1]) }), 'Label added.');
      input.value = '';
    }
  }
});

/** Shows the map as it would be if the drag stopped here. */
function follow(point) {
  if (drag.thing) {
    const [x, y] = [half(drag.thing.x + point[0] - drag.from[0]), half(drag.thing.y + point[1] - drag.from[1])];
    if (x === drag.x && y === drag.y) return;
    Object.assign(drag, { x, y });
    const next = changeThing(state, drag.thing.id, { x, y });
    // It waits at the last place it fitted.
    if (next === state) return;
    drag.latest = next;
  } else if (isPlacing()) {
    // A click puts it down at its usual size. If it doesn't fit, it waits at the last size that did.
    drag.isStretched ||= Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) > 0.4;
    const next = addThing(state, drag.isStretched ? objectOver(chosen[tool], drag.from, point) : objectAt(chosen[tool], ...drag.from));
    if (next !== state) drag.latest = next;
  } else if (tool === 'wall') {
    const corners = [drag.from, point].map(([x, y]) => [Math.max(0, Math.min(state.width, Math.round(x))), Math.max(0, Math.min(state.height, Math.round(y)))]);
    const lines = linesAlong(...corners).filter(isInside);
    // A click is on one line. A drag goes from corner to corner.
    const moved = Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) > 0.5;
    drag.lines = moved ? lines : [lineNear(drag.from)].filter(Boolean);
    drag.latest = changeWalls(state, drag.lines);
  } else if (tool === 'paint' && chosen.brush === 'area') {
    drag.area = areaTo(drag.from, point);
    // The square it starts on comes first, as that settles which side of the walls it is for.
    drag.latest = paint(state, [drag.from.map(Math.floor), ...squaresIn(drag.area)], chosen.ground);
  } else if (tool === 'paint') {
    // Fills in the squares between here and the last one, as a quick drag skips some.
    const [lastX, lastY] = drag.squares.at(-1);
    const [x, y] = point.map(Math.floor);
    const steps = Math.max(Math.abs(x - lastX), Math.abs(y - lastY));
    for (let i = 1; i <= steps; i++) {
      const next = [Math.round(lastX + ((x - lastX) * i) / steps), Math.round(lastY + ((y - lastY) * i) / steps)];
      // Goes round a corner rather than across it, so that a river stays in one piece.
      drag.squares.push([next[0], drag.squares.at(-1)[1]], next);
    }
    drag.latest = paint(state, drag.squares, chosen.ground);
  } else {
    drag.area = areaTo(drag.from, point);
    drag.latest = tool === 'room' ? drawFloor(state, drag.area, { shape: chosen.shape, rough: chosen.walls === 'rough' }) : eraseFloor(state, drag.area);
  }
  cancelAnimationFrame(waiting);
  const shown = drag.latest;
  waiting = requestAnimationFrame(() => draw(shown));
}

holder.addEventListener('pointermove', (event) => {
  hover = event.pointerType === 'mouse' ? locate(event) : null;
  if (drag) follow(locate(event));
  else mark();
});

holder.addEventListener('pointerup', (event) => {
  if (!drag) return;
  follow(locate(event));
  cancelAnimationFrame(waiting);
  const { latest, thing } = drag;
  drag = null;
  if (thing) {
    const { x, y } = latest.things.find(({ id }) => id === thing.id);
    if (x !== thing.x || y !== thing.y) keep(latest, 'Moved.');
    else draw();
  } else if (!keep(latest, describe(state, latest))) {
    draw();
    if (tool === 'wall') say('A wall goes across floor. Rooms already have walls round them.');
    if (isPlacing()) say('There’s no space for that there.');
    if (tool === 'paint') say(chosen.ground === 'indoor' ? 'Indoor floor goes in a room. Make one first.' : 'Nothing to change there.');
  }
});

function abandon() {
  if (!drag) return;
  cancelAnimationFrame(waiting);
  drag = null;
  draw();
}
holder.addEventListener('pointercancel', abandon);
holder.addEventListener('pointerleave', () => {
  hover = null;
  if (!drag) mark();
});

// ---------- Tools and keys ----------

function pick(id) {
  abandon();
  tool = id;
  if (id !== 'select') selected = null;
  for (const item of toolbox.children) {
    const isOn = item.dataset.tool === id;
    item.firstChild.setAttribute('aria-pressed', isOn);
    if (item.children[1]) item.children[1].hidden = !isOn;
  }
  document.getElementById('hint').textContent = TOOLS[id].hint;
  if (id === 'label') toolbox.querySelector('input').focus();
  mark();
}

/** One choice, as a name and a button for each thing it can be. */
function choice(key, [name, values]) {
  const buttons = values.map((value) => bracketButton(capital(value), () => {
    chosen[key] = value;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', values[i] === value));
  }, { 'aria-pressed': value === chosen[key] }));
  return el('div', { role: 'group', 'aria-label': name }, el('span', { textContent: `${name}:` }), ...buttons);
}

function toolItem([id, { name, options = {} }]) {
  const choices = Object.entries(options).map(([key, about]) => choice(key, about));
  if (id === 'label') choices.push(el('input', { type: 'text', maxLength: 40, 'aria-label': 'Name for the label', placeholder: 'Name' }));
  const item = el('li', {}, el('button', { type: 'button', textContent: name }), choices.length ? el('div', { className: 'choices' }, ...choices) : null);
  item.dataset.tool = id;
  item.firstChild.addEventListener('click', () => pick(id));
  return item;
}

document.addEventListener('keydown', (event) => {
  if (event.target.closest?.('input')) return;
  const key = event.key.toLowerCase();
  if (key === 'escape') abandon();
  if (key === 'z' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    abandon();
    undo();
  }
  const thing = !drag && tool === 'select' && !event.ctrlKey && !event.metaKey && state.things.find(({ id }) => id === selected);
  if (!thing) return;
  if (key === 'delete' || key === 'backspace') keep(removeThing(state, thing.id), 'Removed.');
  if (key === 'r' && thing.kind !== 'label' && !keep(turnThing(state, thing.id), 'Turned.')) say('There’s no space to turn it.');
});

toolbox.append(...Object.entries(TOOLS).map(toolItem));
document.getElementById('generate').addEventListener('click', () => start(generated(newSeed()), 'New map.'));
document.getElementById('blank').addEventListener('click', () => start(blank(), 'Blank map. Make a room to begin.'));
document.getElementById('undo').addEventListener('click', undo);
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupShortcuts({ g: 'generate', b: 'blank', m: 'mode' });
start(generated(newSeed()), 'Choose a tool from the toolbox.');
pick('room');
