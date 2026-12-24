// The page: the toolbox, what the mouse does with each tool, and keeping maps. What each tool does to a map is in floor.js.
import { bracketButton, el, recall, saveFile, say, setupMenu, setupMode, setupShortcuts, store, titleField } from '../kit/kit.js';
import { newSeed } from '../maps/random.js';
import { PATTERNS, REACH, toSvg } from './draw.js';
import { LABEL_MOST, MapFileError, readMapText, TITLE_MOST, writeMap } from './map-file.js';
import { pictureOf, printed } from './paper.js';
import { drawThing } from './things.js';
import { addThing, at, blank, boxOfRoom, canEnter, canOpen, changeEntrance, changeOpening, changeThing, changeWalls, DOORS, drawFloor, edgeOf, entranceLine, eraseFloor, fill, fits, fittingOn, generated, GROUNDS, isBarrier, isPassage, keyOf, linesAlong, moveNumber, moveRoom, objectAt, objectOver, OBJECTS, paint, readLine, removeRoom, removeThing, resize, resizeRoom, roomAt, runAlong, SIZE, snap, squaresIn, STEPS, stretch, TRAPS, turnThing } from './floor.js';

const NS = 'http://www.w3.org/2000/svg';
const S = 20; // units to a square, with a margin of one square, as draw.js draws it
const INK = { fore: 'var(--fore)', back: 'var(--back)' };
const TOOLS = {
  room: { name: 'Make room', hint: 'Drag out a room. Overlap another to join it. One square wide makes a passage, which opens into the rooms it is drawn through.', options: { shape: ['Room shape', ['square', 'round']], walls: ['Wall type', ['smooth', 'rough']], floor: ['Floor type', GROUNDS] } },
  wall: { name: 'Wall', hint: 'Drag along the grid to add a wall across some floor. Click a wall between two floors to take it away, or to change it to the other type.', options: { wall: ['Wall type', ['smooth', 'rough']] } },
  door: { name: 'Door', hint: 'Click a wall for a door, or drag along it for a wider one. Click a door to take it away, or to change it to another type.', options: { door: ['Door type', DOORS] } },
  window: { name: 'Window', hint: 'Click a wall for a window, or drag along it for a wider one. Click a window to take it away.' },
  paint: { name: 'Paint floor', hint: 'Drag to paint. On empty rock, this makes open ground with no walls. Stone is plain floor. None takes paint away, which leaves stone in a room. Fill spreads from where you click until it meets a wall, door, window or a different floor.', options: { ground: ['Floor', [...GROUNDS, 'none']], brush: ['Paint', ['squares', 'area', 'fill']] } },
  steps: { name: 'Stairs or slope', hint: 'Drag the way it goes down, over as many squares as you like. Click one to take it away, or to change it to the other type. R turns the one under the mouse.', options: { steps: ['Type', Object.keys(STEPS)] } },
  object: { name: 'Object', hint: 'Click where the object goes, or drag to make it any size. Click an object to take it away, or to change it to another type. R turns the one under the mouse.', options: { object: ['Object', Object.keys(OBJECTS)], facing: ['Chair faces', ['up', 'right', 'down', 'left']] } },
  trap: { name: 'Trap', hint: 'Click where the trap goes, or drag to make it any size. Click a trap to take it away, or to change it to another type. Objects can stand on traps.', options: { trap: ['Trap', Object.keys(TRAPS)] } },
  label: { name: 'Label', hint: 'Type a name, then click where it goes. Click a label to take it away.' },
  entrance: { name: 'Entrance', hint: 'Click the outside of a wall for the way in, or drag the arrow along to another. Click the arrow to take it away.' },
  select: { name: 'Move', hint: 'Drag a room, an object, a room’s number or a label to move it. Click a room or object, then drag a square at its corner or side to resize it. R turns the selected object, and Delete removes what is selected.' },
  erase: { name: 'Erase', hint: 'Drag over floor to take it away.' },
  background: { name: 'Background', hint: 'Choose a pattern for the rock, and set how far it and the shadow reach from the walls. At the far right, they fill all the rock.', options: { pattern: ['Background type', Object.keys(PATTERNS)] }, sliders: { background: 'Background distance', shadow: 'Shadow distance' } },
  size: { name: 'Map size', hint: `From ${SIZE.least} to ${SIZE.most} squares each way. The right and bottom edges move, and anything past them is cut off. New maps are made this size too.`, sizes: { width: 'Width (squares)', height: 'Height (squares)' } },
};
/** The way a chair faces, for each quarter turn. */
const FACINGS = ['down', 'left', 'up', 'right'];
/** What is chosen for each tool, which it keeps while others are in use. */
const chosen = { pattern: 'crosshatch', wall: 'smooth', steps: 'stairs', door: 'door', shape: 'square', walls: 'smooth', floor: 'stone', ground: 'grass', brush: 'squares', object: 'pillar', facing: 'down', trap: 'spike' };
/** How far the background and shadow reach, which stays the same from one new map to the next. */
const reach = { background: REACH.background, shadow: REACH.shadow };
const holder = document.getElementById('map');
const toolbox = document.getElementById('tools');
let state;
let past = [];
let tool = null; // none, until one is picked
let selected = null; // the id of an object, label or room, which never share one
let drag = null; // { from, latest, and what is being dragged: thing, room, number, handle, area, lines or squares }
let title = ''; // typed by hand
let savedAs = null; // the id of the saved map that this is, if any
let forPlayers = false; // whether what is secret is hidden
let hover = null;
let hoverLabel = null; // the label under the mouse, for the label tool
let waiting = 0;

// ---------- Drawing ----------

const svgEl = (tag, props, ...children) => {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};
const rect = (x, y, width, height, more) => svgEl('rect', { x, y, width, height, ...more });
const parse = (svg) => document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true);
const look = () => ({ pattern: chosen.pattern, ...reach });

function draw(shown = state) {
  holder.replaceChildren(parse(toSvg(shown, { ...INK, ...look(), forPlayers })));
  for (const [key, input] of Object.entries(sizeInputs)) input.value = shown[key];
  mark(shown);
}

const stroke = (lines) => svgEl('path', { class: 'aim line', d: lines.map((line) => `M${(line.x + 1) * S} ${(line.y + 1) * S}${line.side === 'west' ? 'v' : 'h'}${S}`).join('') });
const outline = ({ x, y, width, height }, name = '') => rect((x + 1) * S, (y + 1) * S, width * S, height * S, { class: `aim ${name}` });

const outlineOf = (label) => {
  const { x, y, width, height } = label.getBBox(); // without the margin of the map
  return rect(x + S - 3, y + S - 2, width + 6, height + 4, { class: 'aim' });
};

const HANDLES = { nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5] };
/** Squares to drag at the corners of a box, and at its sides if they are `all` wanted. They stand clear of anything small. */
function handles({ x, y, width, height }, all) {
  const gap = Math.min(width, height) < 1.5 ? 4 : 0;
  return Object.entries(HANDLES).filter(([name]) => all || name.length === 2).map(([name, [across, down]]) => {
    const [cx, cy] = [(x + 1 + width * across) * S + gap * (2 * across - 1), (y + 1 + height * down) * S + gap * (2 * down - 1)];
    return svgEl('g', { class: `aim handle ${name}`, 'data-handle': name }, rect(cx - 6, cy - 6, 12, 12, { class: 'hold' }), rect(cx - 3, cy - 3, 6, 6));
  });
}

/** Marks what is selected with the Move tool, with something to resize it by. */
function markSelected(shown, svg) {
  const thing = shown.things.find(({ id }) => id === selected);
  if (thing?.kind === 'label') svg.append(outlineOf(svg.querySelector(`[data-id="${thing.id}"]`)));
  else if (thing) svg.append(outline(thing), ...handles(thing, false));
  else if (shown.spaces[selected]) {
    const edge = stroke(edgeOf(shown, selected));
    edge.setAttribute('class', 'aim edge');
    svg.append(edge);
    const box = boxOfRoom(shown, selected);
    if (box) svg.append(...handles(box, true));
  }
}

/** Shows what a click would do, or what is selected. */
function mark(shown = state) {
  const svg = holder.querySelector('svg');
  svg.querySelectorAll('.aim').forEach((node) => node.remove());
  if (tool === 'select') markSelected(shown, svg);
  if (drag?.area) svg.append(outline(drag.area, tool));
  else if (drag?.lines) svg.append(stroke(drag.lines));
  else if (hover && !drag) {
    const [px, py] = hover;
    if (['room', 'erase', 'paint'].includes(tool)) svg.append(outline({ x: Math.floor(px), y: Math.floor(py), width: 1, height: 1 }, tool));
    if (tool === 'wall' || isOpening()) {
      const line = lineNear(hover);
      const lines = isOpening() && line ? fittingOn(state, line)?.lines.map(readLine) : null;
      if (lines) {
        // Round all of a door or window that is there already, so that it can still be seen
        const [x, y] = [Math.min(...lines.map((one) => one.x)), Math.min(...lines.map((one) => one.y))];
        svg.append(outline(line.side === 'west' ? { x: x - 0.3, y, width: 0.6, height: lines.length } : { x, y: y - 0.3, width: lines.length, height: 0.6 }));
      } else if (line) svg.append(stroke([line]));
    }
    if (tool === 'entrance') {
      const line = wayInNear(hover);
      if (line) svg.append(stroke([line]));
    }
    if (isPlacing()) {
      const there = thingAt(hover);
      const ghost = there ?? objectAt(chosen[tool], px, py);
      if (there || fits(state, ghost)) svg.append(outline(ghost));
      if (!there && isChair() && fits(state, ghost)) {
        const chair = parse(`<svg xmlns="${NS}">${drawThing({ ...ghost, ...facing(), x: ghost.x + 1, y: ghost.y + 1 }, INK)}</svg>`).firstChild;
        chair.setAttribute('class', 'aim');
        svg.append(chair);
      }
    }
    const label = tool === 'label' && hoverLabel && svg.querySelector(`[data-id="${hoverLabel.id}"]`);
    if (label) svg.append(outlineOf(label));
  }
}

const isPlacing = () => ['object', 'trap', 'steps'].includes(tool);
const isChair = () => tool === 'object' && chosen.object === 'chair';
/** The turn for something about to be put down. Only chairs have one to choose. */
const facing = () => (isChair() ? { turn: FACINGS.indexOf(chosen.facing) } : {});
const openingKind = () => (tool === 'door' ? chosen.door : 'window');
const isOpening = () => tool === 'door' || tool === 'window';
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// ---------- Changes ----------

function keep(next, message) {
  if (next === state) return false;
  past = [...past, { state }].slice(-200);
  state = next;
  draw();
  say(message);
  remember();
  return true;
}

/** Puts another map in place of this one, which can be undone too. */
function start(next, message, { title: name = '', id = null, look: wanted } = {}) {
  abandon();
  if (state) past = [...past, { state, title, savedAs, look: look() }].slice(-200);
  selected = null;
  state = next;
  [title, savedAs] = [name, id];
  if (wanted) setLook(wanted);
  draw();
  drawTitle();
  say(message);
  remember();
}

function undo() {
  if (!past.length) return say('Nothing to undo.');
  const last = past.pop();
  state = last.state;
  if (last.look) {
    ({ title, savedAs } = last);
    if (savedAs && !savedMaps.some(({ id }) => id === savedAs)) savedAs = null;
    setLook(last.look);
    drawTitle();
  }
  draw();
  say(last.look ? 'Back to the map before.' : 'Change undone.');
  remember();
}

function setLook({ pattern, ...distances }) {
  chosen.pattern = pattern;
  markChosen('pattern');
  Object.assign(reach, distances);
  for (const show of Object.values(sliders)) show();
}

// ---------- Keeping maps ----------

const NOW_KEY = 'toolbox-map'; // the map on the page, so that it is still there next time
const SAVED_KEY = 'toolbox-saved';
const FILE_MOST = 1_000_000; // characters, far more than the biggest map needs
let savedMaps = recall(SAVED_KEY); // as { id, name, summary, map }, newest first, with each map as the text of a file
if (!Array.isArray(savedMaps)) savedMaps = [];
savedMaps = savedMaps.filter((one) => typeof one?.id === 'string' && typeof one.map === 'string');
let isWarned = false;

const shownTitle = () => title || 'Untitled map';
const asText = () => writeMap(state, { title, look: look() });

function remember() {
  if (store(NOW_KEY, JSON.stringify({ map: asText(), savedAs })) || isWarned) return;
  isWarned = true;
  say('This browser won’t keep the map, so download it before you leave.');
}

function writeSaved(next) {
  if (!store(SAVED_KEY, JSON.stringify(next))) {
    say('This browser has no space to save that. Download the map file instead.');
    return false;
  }
  savedMaps = next;
  drawSaved();
  return true;
}

/** Saves the map in this browser, in place of the last save of the same one. */
function save() {
  const count = rooms(state);
  const id = savedAs ?? newSeed();
  const entry = { id, name: shownTitle(), summary: `${state.width} by ${state.height}, ${count} ${count === 1 ? 'room' : 'rooms'}`, map: asText() };
  // The latest is first, as another tab may have saved something since.
  const others = recall(SAVED_KEY);
  if (Array.isArray(others)) savedMaps = others;
  if (!writeSaved([entry, ...savedMaps.filter((other) => other.id !== id)])) return;
  savedAs = id;
  remember();
  say(`Saved ${entry.name} in this browser.`);
}

/** Opens the text of a file. Returns whether it could be. */
function openText(text, id = null) {
  try {
    const file = readMapText(text);
    start(file.state, `Opened ${file.title || 'the map'}.`, { title: file.title, look: file.look, id });
    return true;
  } catch (error) {
    if (!(error instanceof MapFileError)) throw error;
    say(error.message);
    return false;
  }
}

async function openFile(file) {
  if (file.size > FILE_MOST) return say('That file is too big to be a map.');
  let text;
  try {
    text = await file.text();
  } catch {
    return say('That file couldn’t be read.');
  }
  openText(text);
}

function drawSaved() {
  document.getElementById('saved').hidden = !savedMaps.length;
  document.getElementById('saved-list').replaceChildren(...savedMaps.map(({ id, name, summary, map }) => {
    const open = el('button', { type: 'button', className: 'saved-map' }, el('b', { textContent: name }), el('span', { textContent: summary }));
    open.addEventListener('click', () => openText(map, id));
    const remove = el('button', { type: 'button', className: 'bracketed', textContent: 'Remove', 'aria-label': `Remove ${name}` });
    let isSure = false;
    const ask = (sure) => {
      isSure = sure;
      remove.textContent = sure ? 'Remove for good?' : 'Remove';
      remove.setAttribute('aria-label', sure ? `Remove ${name} for good?` : `Remove ${name}`);
    };
    remove.addEventListener('click', () => {
      if (!isSure) return ask(true);
      if (!writeSaved(savedMaps.filter((other) => other.id !== id))) return;
      if (savedAs === id) savedAs = null;
      say(`Removed ${name}.`);
    });
    remove.addEventListener('blur', () => ask(false));
    return el('li', {}, open, remove);
  }));
}

function drawTitle() {
  document.title = `${shownTitle()} - Rapid Map Maker`;
  document.getElementById('title').replaceChildren(titleField({
    value: shownTitle(), label: 'Title', max: TITLE_MOST,
    onChange: (typed) => {
      title = typed;
      drawTitle();
      say(`Now called ${shownTitle()}.`);
      remember();
    },
  }));
}

// ---------- Paper and pictures ----------

const fileName = () => `${shownTitle()}${forPlayers ? ' for players' : ''}`;

async function savePicture(size) {
  say('Making the picture.');
  try {
    const picture = await pictureOf(state, { size, look: look(), forPlayers });
    saveFile(picture, 'image/png', fileName(), 'png');
    say(`Downloaded a picture of ${state.width + 2} by ${state.height + 2} squares, at ${size} pixels each. That counts the margin.`);
  } catch {
    say('That picture is too big for this browser. Try a smaller size.');
  }
}

let isFull = false; // whether to print at an inch to a square
const paper = document.getElementById('paper');
window.addEventListener('beforeprint', () => {
  const sheets = printed(state, { full: isFull, look: look(), forPlayers });
  paper.replaceChildren(...sheets.map(({ svg, wide, row, column }) => el('section', { className: `sheet${wide ? ' wide' : ''}` },
    isFull ? null : el('h2', { textContent: shownTitle() }), parse(svg),
    isFull ? el('p', { textContent: `${shownTitle()}: row ${row}, column ${column}` }) : null)));
});
window.addEventListener('afterprint', () => {
  paper.replaceChildren();
  isFull = false;
});
function print(full) {
  if (full && !state.owner.some((row) => row.some(Boolean))) return say('There’s nothing on the map to print.');
  isFull = full;
  window.print();
}

/** Shows the map as the players should see it, or as it is. */
function setView(players) {
  forPlayers = players;
  if (players) pick(null);
  document.getElementById('other-view').textContent = players ? 'GM' : 'Player';
  draw();
}

const rooms = (one) => Object.values(one.spaces).filter((space) => !space.passage && !space.open).length;
function describe(before, after) {
  const [was, now] = [rooms(before), rooms(after)];
  if (isOpening()) {
    const kind = openingKind();
    const added = after.fittings.find((fitting) => !before.fittings.some((other) => other.kind === fitting.kind && String(other.lines) === String(fitting.lines)));
    if (!added) return `${capital(kind)} removed.`;
    return `${kind === 'door' && added.lines.length > 1 ? 'Double doors' : capital(kind)} added.`;
  }
  if (isPlacing() && after.things.length === before.things.length && after.things.every((thing, i) => thing.kind === before.things[i].kind)) return 'Chair turned.';
  if (isPlacing()) return `${capital(chosen[tool])}${tool === 'trap' ? ' trap' : ''} ${after.things.length < before.things.length ? 'removed' : 'added'}.`;
  if (tool === 'paint') return chosen.ground === 'none' ? 'Paint removed.' : `Painted as ${chosen.ground}.`;
  if (tool === 'wall' && now === was) return [...before.walls].some((line) => !isBarrier(after, line)) || after.opens.size > before.opens.size ? 'Wall removed.' : `${capital(chosen.wall)} wall added.`;
  if (tool === 'room' && now === was + 1) return 'Room added.';
  if (now < was) return `${now} ${now === 1 ? 'room' : 'rooms'} now.`;
  if (now > was) return `${now} rooms now.`;
  return tool === 'erase' ? 'Floor erased.' : 'Floor added.';
}

/** Why painting did nothing. */
const noPaint = () => (chosen.ground === 'none' ? 'There’s no paint there.' : `That is ${chosen.ground} already.`);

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

const KINDS = { object: OBJECTS, trap: TRAPS, steps: STEPS };
/** The object, trap or stairs at a point, whichever the tool is for. */
const thingAt = ([px, py]) => state.things.find((thing) => KINDS[tool][thing.kind]
  && px >= thing.x && py >= thing.y && px < thing.x + thing.width && py < thing.y + thing.height) ?? null;

const labelUnder = (event) => {
  const thing = thingUnder(event);
  return thing?.kind === 'label' ? thing : null;
};
const thingUnder = (event) => {
  const id = Number(event.target.closest?.('[data-id]')?.dataset.id);
  return state.things.find((thing) => thing.id === id) ?? null;
};

/** The nearest line round the square at a point that the way in can go on. The square can be on either side of the wall. */
function wayInNear([px, py]) {
  const [x, y] = [Math.floor(px), Math.floor(py)];
  return [
    { x, y, side: 'west', off: px - x }, { x: x + 1, y, side: 'west', off: x + 1 - px },
    { x, y, side: 'north', off: py - y }, { x, y: y + 1, side: 'north', off: y + 1 - py },
  ].filter((line) => canEnter(state, line)).sort((a, b) => a.off - b.off)[0] ?? null;
}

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
  hover = event.pointerType === 'mouse' ? point : null;
  const square = point.map(Math.floor);
  if (tool === 'paint' && chosen.brush === 'fill') {
    if (!keep(fill(state, square, chosen.ground), chosen.ground === 'none' ? 'Paint removed.' : `Filled with ${chosen.ground}.`)) say(noPaint());
  } else if (isPlacing() || isOpening() || ['room', 'erase', 'wall', 'paint'].includes(tool)) {
    drag = { from: point, latest: state };
    if (isOpening()) {
      drag.wall = lineNear(point);
      if (!drag.wall) {
        drag = null;
        say(`A ${tool} goes on a wall.`);
        return;
      }
    }
    if (tool === 'paint' && chosen.brush === 'squares') drag.squares = [square];
    holder.setPointerCapture(event.pointerId);
    follow(point);
  } else if (tool === 'select') {
    const handle = event.target.closest?.('[data-handle]')?.dataset.handle;
    const thing = handle ? state.things.find(({ id }) => id === selected) : thingUnder(event);
    const number = Number(event.target.closest?.('[data-room]')?.dataset.room) || null;
    const room = handle ? (thing ? null : selected) : thing || number ? null : roomAt(state, square);
    drag = { from: point, latest: state };
    if (handle) Object.assign(drag, { handle, box: thing ?? boxOfRoom(state, room), thing, room });
    else if (thing) Object.assign(drag, { thing });
    else if (number) Object.assign(drag, { number });
    else if (room) Object.assign(drag, { room });
    else drag = null;
    selected = thing?.id ?? number ?? room;
    if (drag) holder.setPointerCapture(event.pointerId);
    mark();
  } else if (tool === 'entrance') {
    const line = wayInNear(point);
    if (!line) return say('The way in goes on a wall with rock or the edge of the map on the other side.');
    drag = { from: point, latest: state, wasThere: Boolean(state.entrance) && keyOf(entranceLine(state.entrance)) === keyOf(line) };
    holder.setPointerCapture(event.pointerId);
    follow(point);
  } else if (tool === 'label') {
    const input = toolbox.querySelector('input');
    const label = labelUnder(event);
    const text = input.value.replace(/\s+/g, ' ').trim();
    if (label) {
      hoverLabel = null;
      keep(removeThing(state, label.id), 'Label removed.');
    } else if (!text) {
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
  if (drag.handle) {
    const step = drag.thing && !STEPS[drag.thing.kind] ? 0.5 : 1;
    // It goes as far as the mouse has, wherever on the handle that took hold.
    const [across, down] = HANDLES[drag.handle];
    const corner = [drag.box.x + drag.box.width * across + point[0] - drag.from[0], drag.box.y + drag.box.height * down + point[1] - drag.from[1]];
    const box = stretch(drag.box, drag.handle, corner, step);
    if (JSON.stringify(box) === drag.last) return;
    drag.last = JSON.stringify(box);
    const isSame = ['x', 'y', 'width', 'height'].every((key) => box[key] === drag.box[key]);
    const next = isSame ? state : drag.thing ? changeThing(state, drag.thing.id, box) : resizeRoom(state, drag.room, box);
    if (next === state && !isSame) return; // It waits at the last size that fitted.
    drag.latest = next;
  } else if (drag.room) {
    const [dx, dy] = [Math.round(point[0] - drag.from[0]), Math.round(point[1] - drag.from[1])];
    if (dx === drag.x && dy === drag.y) return;
    Object.assign(drag, { x: dx, y: dy });
    const next = moveRoom(state, drag.room, dx, dy);
    if (next === state && (dx || dy)) return; // It waits at the last place it fitted.
    drag.latest = next;
  } else if (drag.number) {
    drag.latest = drag.number === roomAt(state, point.map(Math.floor)) ? moveNumber(state, drag.number, point.map(Math.floor)) : drag.latest;
  } else if (tool === 'entrance') {
    const line = wayInNear(point);
    if (!line) return;
    const isThere = Boolean(state.entrance) && keyOf(entranceLine(state.entrance)) === keyOf(line);
    // A click on the arrow takes it away. Dragging it back to where it was leaves it there.
    if (Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) > 0.4) drag.isMoved = true;
    drag.latest = isThere && (drag.isMoved || !drag.wasThere) ? state : changeEntrance(state, line);
  } else if (drag.thing) {
    const [x, y] = [snap(drag.thing.kind, drag.thing.x + point[0] - drag.from[0]), snap(drag.thing.kind, drag.thing.y + point[1] - drag.from[1])];
    if (x === drag.x && y === drag.y) return;
    Object.assign(drag, { x, y });
    const next = changeThing(state, drag.thing.id, { x, y });
    // It waits at the last place it fitted.
    if (next === state) return;
    drag.latest = next;
  } else if (isPlacing()) {
    const there = thingAt(drag.from);
    if (!drag.isStretched && Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) > 0.4) Object.assign(drag, { isStretched: true, latest: state });
    if (there && !drag.isStretched) {
      // The same kind is taken away, and any other kind is swapped. A chair that faces another way is turned.
      const isSame = there.kind === chosen[tool] && (!isChair() || (there.turn ?? 0) === facing().turn);
      drag.latest = isSame ? removeThing(state, there.id) : changeThing(state, there.id, { kind: chosen[tool], ...facing() });
    } else {
      // A click puts it down at its usual size. If it doesn't fit, it waits at the last size that did.
      const next = addThing(state, { ...(drag.isStretched ? objectOver(chosen[tool], drag.from, point) : objectAt(chosen[tool], ...drag.from)), ...facing() });
      if (next !== state) drag.latest = next;
    }
  } else if (isOpening()) {
    drag.latest = changeOpening(state, runAlong(state, drag.wall, point), openingKind());
  } else if (tool === 'wall') {
    const corners = [drag.from, point].map(([x, y]) => [Math.max(0, Math.min(state.width, Math.round(x))), Math.max(0, Math.min(state.height, Math.round(y)))]);
    const lines = linesAlong(...corners).filter(isInside);
    // A click is on one line. A drag goes from corner to corner.
    const moved = Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) > 0.5;
    drag.lines = moved ? lines : [lineNear(drag.from)].filter(Boolean);
    drag.latest = changeWalls(state, drag.lines, chosen.wall);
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
    drag.latest = tool === 'room' ? drawFloor(state, drag.area, { shape: chosen.shape, rough: chosen.walls === 'rough', ground: chosen.floor }) : eraseFloor(state, drag.area);
  }
  cancelAnimationFrame(waiting);
  const shown = drag.latest;
  waiting = requestAnimationFrame(() => draw(shown));
}

holder.addEventListener('pointermove', (event) => {
  hover = event.pointerType === 'mouse' ? locate(event) : null;
  hoverLabel = hover && tool === 'label' ? labelUnder(event) : null;
  if (drag) follow(locate(event));
  else mark();
});

holder.addEventListener('pointerup', (event) => {
  if (!drag) return;
  follow(locate(event));
  cancelAnimationFrame(waiting);
  const { latest, thing, handle, room, number, last } = drag;
  const wasTried = room && (last || drag.x || drag.y);
  drag = null;
  if (tool === 'entrance') {
    if (!keep(latest, latest.entrance ? (state.entrance ? 'Way in moved.' : 'Way in added.') : 'Way in removed.')) draw();
  } else if (handle || room) {
    if (!keep(latest, handle ? 'Resized.' : isPassage(state, room) ? 'Passage moved.' : 'Room moved.')) {
      draw();
      if (wasTried) say('There’s something in the way.');
      else if (!boxOfRoom(state, room)) say('A room of this shape can be moved, but not resized.');
    }
  } else if (number) {
    const { label } = latest.spaces[number];
    const now = state.spaces[number].label;
    if (!label || (label.x === now?.x && label.y === now?.y) || !keep(latest, 'Number moved.')) draw();
  } else if (thing) {
    const { x, y } = latest.things.find(({ id }) => id === thing.id);
    if (x !== thing.x || y !== thing.y) keep(latest, 'Moved.');
    else draw();
  } else if (!keep(latest, describe(state, latest))) {
    draw();
    if (tool === 'wall') say('A wall goes across floor. Rooms already have walls round them.');
    if (isPlacing()) say('There’s no space for that there.');
    if (tool === 'paint') say(noPaint());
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

/** Selects a tool, or none if it is null. */
function pick(id) {
  abandon();
  if (id && forPlayers) {
    setView(false);
    say('Back to the GM’s map, to change it.');
  }
  tool = id;
  holder.dataset.tool = id ?? '';
  if (id !== 'select') selected = null;
  for (const item of toolbox.children) {
    const isOn = item.dataset.tool === id;
    item.firstChild.setAttribute('aria-pressed', isOn);
    if (item.children[1]) item.children[1].hidden = !isOn;
  }
  document.getElementById('hint').textContent = TOOLS[id]?.hint ?? 'Choose a tool from the toolbox.';
  if (id === 'label') toolbox.querySelector('input').focus();
  mark();
}

const groups = {}; // the buttons for each choice

const markChosen = (key) => {
  for (const button of groups[key].querySelectorAll('button')) button.setAttribute('aria-pressed', button.dataset.value === chosen[key]);
};

function choose(key, value) {
  chosen[key] = value;
  markChosen(key);
  if (key === 'pattern' && state) {
    draw();
    remember();
  }
  if (key === 'object') groups.facing.hidden = value !== 'chair';
}

/** One choice, as a name and a button for each thing it can be. */
function choice(key, [name, values]) {
  const buttons = values.map((value) => {
    const button = bracketButton(capital(value), () => choose(key, value));
    button.dataset.value = value;
    return button;
  });
  groups[key] = el('div', { role: 'group', 'aria-label': name }, el('span', { textContent: `${name}:` }), ...buttons);
  return groups[key];
}

const distance = (n) => (n === 0 ? 'off' : n === REACH.most ? 'full' : `${n} ${n === 1 ? 'square' : 'squares'}`);

const sliders = {}; // puts each slider where its distance is

function slider(key, name) {
  const shown = el('output', {});
  const input = el('input', { type: 'range', min: 0, max: REACH.most, step: 0.1, 'aria-label': name });
  const show = () => {
    input.value = reach[key];
    shown.textContent = distance(reach[key]);
    input.setAttribute('aria-valuetext', shown.textContent);
  };
  sliders[key] = show;
  show();
  input.addEventListener('input', () => {
    reach[key] = Number(input.value);
    show();
    cancelAnimationFrame(waiting);
    waiting = requestAnimationFrame(() => draw());
  });
  input.addEventListener('change', remember);
  return el('label', {}, `${name}: `, shown, input);
}

const sizeInputs = {};

/** A side of the map, in squares. It waits until the number is finished, as part of one could cut off most of the map. */
function sizeInput(key, name) {
  const input = el('input', { type: 'number', min: SIZE.least, max: SIZE.most, step: 1, 'aria-label': name });
  sizeInputs[key] = input;
  input.addEventListener('change', () => {
    const wanted = Math.max(SIZE.least, Math.min(SIZE.most, Math.round(Number(input.value))));
    const next = input.value === '' ? state : resize(state, ...(key === 'width' ? [wanted, state.height] : [state.width, wanted]));
    if (!keep(next, `The map is ${next.width} by ${next.height} squares.`)) draw();
  });
  return el('label', {}, `${name}: `, input);
}

function toolItem([id, { name, options = {}, sliders: distances = {}, sizes = {} }]) {
  const choices = [
    ...Object.entries(options).map(([key, about]) => choice(key, about)),
    ...Object.entries(distances).map(([key, about]) => slider(key, about)),
    ...Object.entries(sizes).map(([key, about]) => sizeInput(key, about)),
  ];
  if (id === 'label') choices.push(el('input', { type: 'text', maxLength: LABEL_MOST, 'aria-label': 'Name for the label', placeholder: 'Name' }));
  const item = el('li', {}, el('button', { type: 'button', textContent: name }), choices.length ? el('div', { className: 'choices' }, ...choices) : null);
  item.dataset.tool = id;
  item.firstChild.addEventListener('click', () => pick(tool === id ? null : id)); // clicking it again puts it away
  return item;
}

function turn(thing) {
  if (!keep(turnThing(state, thing.id), 'Turned.')) return say('There’s no space to turn it.');
  // The next chair goes the same way, and a click on this one takes it away.
  if (thing.kind === 'chair') choose('facing', FACINGS[state.things.find(({ id }) => id === thing.id).turn]);
}

document.addEventListener('keydown', (event) => {
  if (event.target.closest?.('input, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'escape') abandon();
  if (key === 'z' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    abandon();
    undo();
  }
  if (key === 'r' && !drag && isPlacing() && hover && !event.ctrlKey && !event.metaKey) {
    const there = thingAt(hover);
    if (there) turn(there);
    else if (isChair()) {
      choose('facing', FACINGS[(FACINGS.indexOf(chosen.facing) + 1) % 4]);
      mark();
    }
  }
  if (drag || tool !== 'select' || event.ctrlKey || event.metaKey) return;
  const thing = state.things.find(({ id }) => id === selected);
  if (key === 'delete' || key === 'backspace') {
    if (thing) keep(removeThing(state, thing.id), 'Removed.');
    else if (state.spaces[selected]) keep(removeRoom(state, selected), isPassage(state, selected) ? 'Passage removed.' : 'Room removed.');
  }
  if (key === 'r' && thing && thing.kind !== 'label') turn(thing);
});

toolbox.append(...Object.entries(TOOLS).map(toolItem));
for (const key of Object.keys(groups)) choose(key, chosen[key]);
const on = (id, action) => document.getElementById(id).addEventListener('click', action);
on('generate', () => start(generated(newSeed(), state.width, state.height), 'New map. Undo brings back the last one.'));
on('blank', () => start(blank(state.width, state.height), 'Blank map. Make a room to begin, or undo to go back.'));
on('undo', () => {
  abandon();
  undo();
});
on('save', save);
const picker = document.getElementById('file');
on('open', () => picker.click());
picker.addEventListener('change', async () => {
  const [file] = picker.files;
  if (file) await openFile(file);
  picker.value = ''; // so that the same file can be opened again
});
on('view', () => {
  setView(!forPlayers);
  say(forPlayers ? 'The players’ map: no traps, labels or room numbers. Prints and pictures are the same.' : 'The GM’s map, with everything on it.');
});
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  file: () => saveFile(asText(), 'application/json', shownTitle(), 'json'),
  small: () => savePicture(70), normal: () => savePicture(100), large: () => savePicture(140),
});
setupMenu(document.getElementById('print'), document.getElementById('print-menu'), { page: () => print(false), full: () => print(true) });
setupMode(document.getElementById('mode'), document.getElementById('other-mode'));
setupShortcuts({ g: 'generate', b: 'blank', s: 'save', o: 'open', d: 'download', p: 'print', v: 'view', m: 'mode' });

// The generator had this address first, so its links and saved maps still come here.
if (['seed', 'file', 'edits'].some((name) => new URLSearchParams(location.search).has(name))) location.replace(`/generator/${location.search}`);
drawSaved();
const last = recall(NOW_KEY);
let isBack = false;
try {
  if (typeof last?.map === 'string') isBack = openText(last.map, savedMaps.some(({ id }) => id === last.savedAs) ? last.savedAs : null);
} catch {
  // Whatever is wrong with it, a new map is better than none.
}
if (isBack) say('Here’s your map as you left it.');
else start(generated(newSeed()), 'Choose a tool from the toolbox.');
pick(null);
