// The page: the toolbox, what the mouse does with each tool, and keeping maps. What each tool does to a map is in floor.js.
import { bracketButton, countSaved, el, recall, saveFile, say, setupMenu, setupShortcuts, store, titleField } from '../../kit/kit.js';
import { newSeed } from '../../kit/random.js';
import { forPlayersOnly, PATTERNS, REACH, toSvg } from './draw.js';
import { FILE_MOST, isLink, LABEL_MOST, MapFileError, readLink, readMapText, TITLE_MOST, writeLink, writeMap } from './map-file.js';
import { pictureOf, printed } from './paper.js';
import { drawThing } from './things.js';
import { addThing, at, blank, boxOfRoom, canEnter, canOpen, changeEntrance, changeExit, changeOpening, changeThing, changeWalls, DOORS, drawFloor, edgeOf, eraseFloor, fill, fits, fittingOn, generated, GROUNDS, isBarrier, isPassage, keyOf, linesAlong, MARKS, moveRoom, objectAt, objectOver, OBJECTS, paint, readLine, removeRoom, removeThing, resize, resizeRoom, roomAt, runAlong, SCREENS, SIZE, sizeFor, snap, squaresIn, STEPS, stretch, TRAPS, turnThing, wayOn } from './floor.js';

const NS = 'http://www.w3.org/2000/svg';
const S = 20; // units to a square, with a margin of one square, as draw.js draws it
const INK = { fore: 'var(--fore)', back: 'var(--back)' };
const NEW_SIZES = ['match window', 'this size'];
const NEW_SIZE_KEY = 'toolbox-new-size';
const TOOLS = {
  room: { name: 'Make room', hint: 'Drag out a room. Overlap another to join it. One square wide makes a passage, which opens into the rooms it is drawn through.', options: { shape: ['Room shape', ['square', 'round']], walls: ['Wall type', ['smooth', 'rough']], floor: ['Floor type', GROUNDS] } },
  wall: { name: 'Wall', hint: 'Drag along the grid to add a wall across some floor. Click a wall between two floors to take it away, or to change it to the other type.', options: { wall: ['Wall type', ['smooth', 'rough']] } },
  door: { name: 'Door', hint: 'Click a wall for a door, or drag along it for a wider one. Click a door to take it away, or to change it to another type. Players see a secret door as plain wall, and nothing that can only be reached through one.', options: { door: ['Door type', DOORS] } },
  window: { name: 'Window', hint: 'Click a wall for a window, or drag along it for a wider one. Click a window to take it away.' },
  paint: { name: 'Paint floor', hint: 'Drag to paint. On empty rock, this makes open ground with no walls. Stone is plain floor. None takes paint away, which leaves stone in a room. Fill spreads from where you click until it meets a wall, door, window or a different floor.', options: { ground: ['Floor', [...GROUNDS, 'none']], brush: ['Paint', ['squares', 'area', 'fill']] } },
  steps: { name: 'Stairs or slope', hint: 'Drag the way it goes down, over as many squares as you like. Drag one that is there to move it, or click it to take it away or change it to the other type. R turns the one under the mouse.', options: { steps: ['Type', Object.keys(STEPS)] } },
  object: { name: 'Object', hint: 'Click where the object goes, or drag to make it any size. Drag one that is there to move it, or click it to take it away or change it to another type. R turns the one under the mouse.', options: { object: ['Object', Object.keys(OBJECTS)], facing: ['Chair faces', ['up', 'right', 'down', 'left']] } },
  trap: { name: 'Trap', hint: 'Click where the trap goes, or drag to make it any size. Drag one that is there to move it, or click it to take it away or change it to another type. Objects can stand on traps.', options: { trap: ['Trap', Object.keys(TRAPS)] } },
  label: { name: 'Label', hint: 'Type a name, then click where it goes. Drag a label to move it, or click it to take it away.' },
  marker: { name: 'Markers', hint: 'Click the outside of a wall for the entrance or an exit, or drag one that is there to another wall. An arrow can go anywhere: click, or drag the way it points. R turns the one under the mouse. Numbers can go anywhere too, for rooms, clues or whatever you like. Each is one more than the last, and players don’t see them. Click a marker to take it away, which moves the later numbers down.', options: { marker: ['Marker', ['entrance', 'exit', ...Object.keys(MARKS)]] } },
  select: { name: 'Move', hint: 'Drag a room, an object, a marker or a label to move it. Click a room or object, then drag a square at its corner or side to resize it. R turns the selected object, and Delete removes what is selected.' },
  erase: { name: 'Erase', hint: 'Drag over floor to take it away.' },
  background: { name: 'Background', hint: 'Choose a pattern for the rock, and set how far it and the shadow reach from the walls. At the far right, they fill all the rock.', options: { pattern: ['Background type', Object.keys(PATTERNS)] }, sliders: { background: 'Background distance', shadow: 'Shadow distance' } },
  size: { name: 'Map size', hint: `From ${SIZE.least} to ${SIZE.most} squares each way. The right and bottom edges move, and anything past them is cut off. New maps match the shape of your window, until you choose a size. Pick a screen size to fill a widescreen TV with 1 inch squares.`, hasScreens: true, options: { newSize: ['New maps', NEW_SIZES] }, sizes: { width: 'Width (squares)', height: 'Height (squares)' } },
};
/** The way a chair faces, for each quarter turn. */
const FACINGS = ['down', 'left', 'up', 'right'];
/** What is chosen for each tool, which it keeps while others are in use. */
const chosen = { newSize: NEW_SIZES.includes(recall(NEW_SIZE_KEY)) ? recall(NEW_SIZE_KEY) : 'match window', pattern: 'crosshatch', wall: 'smooth', steps: 'stairs', marker: 'entrance', door: 'door', shape: 'square', walls: 'smooth', floor: 'stone', ground: 'grass', brush: 'squares', object: 'pillar', facing: 'down', trap: 'spike' };
/** How far the background and shadow reach, which stays the same from one new map to the next. */
const reach = { background: REACH.background, shadow: REACH.shadow };
const holder = document.getElementById('map');
const toolbox = document.getElementById('tools');
let state;
let past = [];
let future = []; // what has been undone, with the latest last
let isVisiting = false; // whether this is a map from a link, with no changes made to it yet
let tool = null; // none, until one is picked
let selected = null; // the id of an object, label or room, which never share one
let drag = null; // { from, latest, and what is being dragged: thing, room, handle, area, lines or squares }
let title = ''; // typed by hand
let savedAs = null; // the id of the saved map that this is, if any
let forPlayers = false; // whether what is secret is hidden
let hover = null;
let hoverLabel = null; // the label under the mouse, for the label tool
let waiting = 0;
let tap = null; // what to do when the mouse or finger is lifted, for tools that aren't dragged
let hand = null; // where the map was last held, while it is being dragged about
const fingers = new Map(); // where each finger on the map is
let isPinching = false; // from when a second finger goes down until all of them are lifted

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

// ---------- The camera ----------

const ZOOM_MOST = 8; // times bigger than when all of the map can be seen
/** The middle of the view, in units, and how many pixels there are to a unit. */
const camera = { zoom: 1, x: 0, y: 0, scale: 1 };
const zoomer = document.getElementById('zoom'); // goes up in doublings, so that each step looks the same
const stage = document.getElementById('stage');
let isFull = false; // whether only the map is shown, over the whole screen
let isTrueSize = false; // whether its squares are an inch on that screen
let inches = null; // from corner to corner of the screen, once they are known

/** How many pixels there are to an inch, on a screen of the size they have said. */
const perInch = () => (document.fullscreenElement ? Math.hypot(innerWidth, innerHeight) : Math.hypot(screen.width, screen.height)) / inches;

/** Points the camera at the map as it is drawn now, without going past its edges. */
function aim(shown = state) {
  const { clientWidth: across, clientHeight: down } = holder;
  if (!across || !down) return;
  // Only a side that people come in or go out by needs its margin, for the arrow. Full screen leaves them all out, so that a map
  // made to fit a screen fills it. This is by the map as it was before a drag, or it would shift under the mouse.
  const ways = [state.entrance, ...state.exits].filter(Boolean);
  const spare = (side, isEdge) => (isFull ? S : ways.some((way) => way.side === side && isEdge(way)) ? 0 : S * 0.75);
  const [left, top] = [spare('west', ({ x }) => x === 0), spare('north', ({ y }) => y === 0)];
  const width = (shown.width + 2) * S - left - spare('east', ({ x }) => x === state.width - 1);
  const height = (shown.height + 2) * S - top - spare('south', ({ y }) => y === state.height - 1);
  const whole = Math.min(across / width, down / height);
  if (isFull && isTrueSize) camera.zoom = perInch() / S / whole;
  camera.scale = whole * camera.zoom;
  const [wide, high] = [across / camera.scale, down / camera.scale];
  const within = (middle, view, size, from) => from + (view >= size ? size / 2 : Math.max(view / 2, Math.min(size - view / 2, middle - from)));
  camera.x = within(camera.x, wide, width, left);
  camera.y = within(camera.y, high, height, top);
  holder.querySelector('svg').setAttribute('viewBox', `${camera.x - wide / 2} ${camera.y - high / 2} ${wide} ${high}`);
  zoomer.value = Math.log2(camera.zoom);
  const percent = `${Math.round(camera.zoom * 100)}%`;
  document.getElementById('zoom-shown').textContent = percent;
  zoomer.setAttribute('aria-valuetext', percent);
}

/** Moves whatever is at one place on the screen to another, and zooms in or out round it. */
function moveCamera(from, to = from, factor = 1) {
  const { left, top } = holder.getBoundingClientRect();
  const middle = [left + holder.clientWidth / 2, top + holder.clientHeight / 2];
  // Squares that are an inch stay that way.
  const zoom = isFull && isTrueSize ? camera.zoom : Math.max(1, Math.min(ZOOM_MOST, camera.zoom * factor));
  const scale = (camera.scale * zoom) / camera.zoom;
  camera.x += (from[0] - middle[0]) / camera.scale - (to[0] - middle[0]) / scale;
  camera.y += (from[1] - middle[1]) / camera.scale - (to[1] - middle[1]) / scale;
  camera.zoom = zoom;
  aim();
}

/** Zooms round the middle of the view. */
function zoomTo(zoom) {
  camera.zoom = zoom;
  aim();
}
zoomer.addEventListener('input', () => zoomTo(2 ** Number(zoomer.value)));
document.getElementById('whole').addEventListener('click', () => zoomTo(1));
new ResizeObserver(() => { if (state) aim(drag?.latest); }).observe(holder);

holder.addEventListener('wheel', (event) => {
  event.preventDefault();
  const turned = event.deltaY * [1, 16, 400][event.deltaMode];
  // A pinch on a trackpad comes as a wheel with Ctrl held, in much smaller steps.
  moveCamera([event.clientX, event.clientY], undefined, Math.exp(-(event.ctrlKey ? Math.max(-30, Math.min(30, turned)) * 0.01 : Math.max(-200, Math.min(200, turned)) * 0.002)));
  if (hover) hover = locate(event);
  if (!drag) mark();
}, { passive: false });

// ---------- Full screen ----------

const INCHES_KEY = 'toolbox-screen';
const inchesInput = document.getElementById('inches');
const trueSize = document.getElementById('true-size');
let resting = 0;
let viewBefore = false; // whether it was the players' view before

function setInches(wanted) {
  if (!(wanted >= 10 && wanted <= 120)) return false;
  inches = wanted;
  inchesInput.value = wanted;
  store(INCHES_KEY, JSON.stringify(wanted));
  return true;
}
setInches(recall(INCHES_KEY));

function setTrueSize(wanted) {
  isTrueSize = wanted;
  trueSize.setAttribute('aria-pressed', wanted);
  if (!wanted) camera.zoom = 1;
  aim();
}

/** Shows the bar, until nothing has moved for a moment. It stays while the mouse is over it. */
function wake() {
  stage.classList.add('awake');
  clearTimeout(resting);
  resting = setTimeout(() => stage.classList.remove('awake'), 1500);
}

/** Shows only the map, as the players should see it, since it may be on a screen in front of them. */
async function fillScreen() {
  if (isFull) return;
  viewBefore = forPlayers;
  setView(true);
  isFull = true;
  stage.classList.add('full');
  setTrueSize(Boolean(inches));
  wake();
  try {
    await stage.requestFullscreen({ navigationUI: 'hide' });
    if (!isFull) await document.exitFullscreen();
  } catch {
    // Some phones don't allow it. The map still fills the page.
  }
  if (isFull) aim();
}

function leaveScreen() {
  if (!isFull) return;
  isFull = false;
  stage.classList.remove('full', 'awake');
  clearTimeout(resting);
  if (document.fullscreenElement) document.exitFullscreen();
  letGo();
  setTrueSize(false);
  setView(viewBefore);
  document.getElementById('full').focus();
}

document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) leaveScreen(); });
for (const type of ['pointermove', 'pointerdown', 'focusin']) stage.addEventListener(type, () => { if (isFull) wake(); });
inchesInput.addEventListener('change', () => {
  if (setInches(Number(inchesInput.value))) setTrueSize(true);
  else inchesInput.value = inches ?? '';
});
trueSize.addEventListener('click', () => {
  if (inches) setTrueSize(!isTrueSize);
  else inchesInput.focus();
});
document.getElementById('full-whole').addEventListener('click', () => setTrueSize(false));
document.getElementById('full-view').addEventListener('click', () => setView(!forPlayers));
document.getElementById('leave').addEventListener('click', leaveScreen);
// The other shortcuts change the map or open menus, which can't be seen from here.
window.addEventListener('keydown', (event) => {
  if (!isFull) return;
  wake();
  const key = event.key.toLowerCase();
  if (event.target === inchesInput && key !== 'escape') return;
  if (key === 'escape' || (key === 'f' && !event.ctrlKey && !event.metaKey)) leaveScreen();
  if (key !== 'v') event.stopPropagation();
}, { capture: true });

function draw(shown = state) {
  holder.replaceChildren(parse(toSvg(shown, { ...INK, ...look(), forPlayers })));
  aim(shown);
  for (const [key, input] of Object.entries(sizeInputs)) input.value = shown[key];
  const screen = SCREENS[screenSelect.selectedIndex - 1];
  if (screen && (screen.width !== shown.width || screen.height !== shown.height)) screenSelect.value = '';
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
  else if (thing) svg.append(outline(thing), ...(thing.kind === 'number' ? [] : handles(thing, false)));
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
  holder.classList.toggle('over', Boolean(drag?.there || (hover && !drag && ((isPlacing() && thingAt(hover)) || (tool === 'label' && hoverLabel)))));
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
    if (isWay()) {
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

const isPlacing = () => ['object', 'trap', 'steps'].includes(tool) || (tool === 'marker' && Boolean(MARKS[chosen.marker]));
/** Whether it is for an entrance or exit, which go on walls. */
const isWay = () => tool === 'marker' && !isPlacing();
const isChair = () => tool === 'object' && chosen.object === 'chair';
/** The turn for something about to be put down. Only chairs have one to choose. */
const facing = () => (isChair() ? { turn: FACINGS.indexOf(chosen.facing) } : {});
const openingKind = () => (tool === 'door' ? chosen.door : 'window');
const isOpening = () => tool === 'door' || tool === 'window';
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// ---------- Changes ----------

function keep(next, message) {
  if (next === state) return false;
  future = [];
  past = [...past, { state }].slice(-200);
  state = next;
  draw();
  say(message);
  remember();
  return true;
}

/** Puts another map in place of this one, which can be undone too. */
function start(next, message, { title: name = '', id = null, look: wanted, isShared = false } = {}) {
  abandon();
  future = [];
  if (state) past = [...past, { state, title, savedAs, look: look() }].slice(-200);
  selected = null;
  state = next;
  camera.zoom = 1;
  [title, savedAs] = [name, id];
  if (wanted) setLook(wanted);
  draw();
  drawTitle();
  say(message);
  if (!isShared) remember();
}

/** Goes back to the last map in one list, and puts this one in the other. */
function step(from, to) {
  abandon();
  const last = from.pop();
  to.push(last.look ? { state, title, savedAs, look: look() } : { state });
  state = last.state;
  if (last.look) {
    camera.zoom = 1;
    ({ title, savedAs } = last);
    if (savedAs && !savedMaps.some(({ id }) => id === savedAs)) savedAs = null;
    setLook(last.look);
    drawTitle();
  }
  draw();
  remember();
  return Boolean(last.look);
}

function undo() {
  if (!past.length) return say('Nothing to undo.');
  say(step(past, future) ? 'Back to the map before.' : 'Change undone.');
}

function redo() {
  if (!future.length) return say('Nothing to redo.');
  say(step(future, past) ? 'Forward to the map after.' : 'Change redone.');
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
/** What is saved, as { id, name, summary, map }, newest first, with each map as the text of a file. Leaves out anything damaged. */
function readSaved() {
  const saved = recall(SAVED_KEY);
  return Array.isArray(saved) ? saved.filter((one) => typeof one?.id === 'string' && typeof one.map === 'string') : [];
}
let savedMaps = readSaved();
let isWarned = false;

const shownTitle = () => title || 'Untitled map';
const asText = () => writeMap(state, { title, look: look() });

function remember() {
  if (isVisiting) {
    // It is theirs from here on, so the link would no longer be to this map.
    isVisiting = false;
    history.replaceState(null, '', location.pathname);
  }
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
  savedMaps = readSaved();
  if (!writeSaved([entry, ...savedMaps.filter((other) => other.id !== id)])) return;
  savedAs = id;
  remember();
  say(`Saved ${entry.name} in this browser. Open has a list of what is saved.`);
}

/** Opens the text of a file. Returns whether it could be. */
function openText(text, id = null, isShared = false) {
  try {
    const file = readMapText(text);
    start(file.state, `Opened ${file.title || 'the map'}.`, { title: file.title, look: file.look, id, isShared });
    return true;
  } catch (error) {
    if (!(error instanceof MapFileError)) throw error;
    say(error.message);
    return false;
  }
}

/**
 * Opens the map in the address, if there is one. The map that was here is still kept in this browser until something
 * is changed, so that looking at someone else's doesn't lose it. After that, undo goes back to it.
 */
async function visit() {
  const { hash } = location;
  if (!isLink(hash)) return;
  let text;
  try {
    text = await readLink(hash);
  } catch (error) {
    if (!(error instanceof MapFileError)) throw error;
    return say(error.message);
  }
  if (hash !== location.hash || !openText(text, null, true)) return;
  isVisiting = true;
  say(`Opened ${shownTitle()} from a link. Undo goes back to your own map.`);
}

/** Copies a link with all of the map in it. From the players' view, it is only what they can see. */
async function share() {
  const hash = await writeLink(writeMap(forPlayers ? forPlayersOnly(state) : state, { title, look: look() }));
  const link = `${location.origin}${location.pathname}${hash}`;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    // It isn't put in the address bar, as that would still be there after the next change.
    return say('This browser won’t copy the link. Download the map file and send that instead.');
  }
  const what = forPlayers ? 'Link for players copied, without anything secret.' : 'Link copied, with everything on the map. For players, copy it from the player view.';
  say(link.length > 2000 ? `${what} It’s ${link.length.toLocaleString('en-GB')} characters, which some chat apps cut short.` : what);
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

const savedBox = document.getElementById('saved');

function drawSaved() {
  countSaved(savedMaps.length);
  document.getElementById('saved-none').hidden = savedMaps.length > 0;
  document.getElementById('saved-list').replaceChildren(...savedMaps.map(({ id, name, summary, map }) => {
    const open = el('button', { type: 'button', className: 'saved-map' }, el('b', { textContent: name }), el('span', { textContent: summary }));
    open.addEventListener('click', () => {
      savedBox.close();
      openText(map, id);
    });
    const remove = el('button', { type: 'button', className: 'bracketed', textContent: 'Remove', 'aria-label': `Remove ${name}` });
    let isSure = false;
    const ask = (sure) => {
      isSure = sure;
      remove.textContent = sure ? 'Remove for good?' : 'Remove';
      remove.setAttribute('aria-label', sure ? `Remove ${name} for good?` : `Remove ${name}`);
    };
    remove.addEventListener('click', () => {
      if (!isSure) return ask(true);
      if (!writeSaved(readSaved().filter((other) => other.id !== id))) return; // another tab may have saved something since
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

let isFullSize = false; // whether to print at an inch to a square
const paper = document.getElementById('paper');
window.addEventListener('beforeprint', () => {
  const sheets = printed(state, { full: isFullSize, look: look(), forPlayers });
  paper.replaceChildren(...sheets.map(({ svg, wide, row, column }) => el('section', { className: `sheet${wide ? ' wide' : ''}` },
    isFullSize ? null : el('h2', { textContent: shownTitle() }), parse(svg),
    isFullSize ? el('p', { textContent: `${shownTitle()}: row ${row}, column ${column}` }) : null)));
});
window.addEventListener('afterprint', () => {
  paper.replaceChildren();
  isFullSize = false;
});
function print(full) {
  if (full && !state.owner.some((row) => row.some(Boolean))) return say('There’s nothing on the map to print.');
  isFullSize = full;
  window.print();
}

/** Shows the map as the players should see it, or as it is. */
function setView(players) {
  forPlayers = players;
  if (players) pick(null);
  document.getElementById('other-view').textContent = players ? 'GM' : 'Player';
  document.getElementById('full-view').textContent = players ? 'GM view' : 'Player view';
  draw();
}

const rooms = (one) => Object.values(one.spaces).filter((space) => !space.passage && !space.open).length;
function describe(before, after) {
  const [was, now] = [rooms(before), rooms(after)];
  if (isOpening()) {
    const kind = openingKind();
    const name = kind === 'secret' ? 'Secret door' : capital(kind);
    const added = after.fittings.find((fitting) => !before.fittings.some((other) => other.kind === fitting.kind && String(other.lines) === String(fitting.lines)));
    if (!added) return `${name} removed.`;
    return `${kind === 'door' && added.lines.length > 1 ? 'Double doors' : name} added.`;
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

const KINDS = { object: OBJECTS, trap: TRAPS, steps: STEPS, marker: MARKS };
/** The object, trap, stairs or arrow at a point, whichever the tool is for. */
const thingAt = ([px, py]) => state.things.find((thing) => KINDS[tool][thing.kind] && (tool !== 'marker' || thing.kind === chosen.marker)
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

/** Lets go of whatever is held, without changing the map. */
function letGo() {
  tap = null;
  hand = null;
  holder.classList.remove('moving');
  abandon();
}

holder.addEventListener('mousedown', (event) => { if (event.button === 1) event.preventDefault(); }); // or the page would start to scroll

holder.addEventListener('pointerdown', (event) => {
  const place = [event.clientX, event.clientY];
  if (event.pointerType === 'touch') {
    holder.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, place);
    if (fingers.size > 1) {
      // The first finger was the start of a pinch, so whatever it had begun is dropped.
      isPinching = true;
      letGo();
    }
    if (isPinching) return;
  }
  const isMoving = event.button === 1 || (event.button === 0 && !tool);
  if ((event.button !== 0 && !isMoving) || !event.isPrimary || drag) return;
  event.preventDefault(); // or it would select the numbers
  if (isMoving) {
    hand = place;
    hover = null;
    mark();
    holder.classList.add('moving');
    holder.setPointerCapture(event.pointerId);
    return;
  }
  if (document.activeElement !== document.body) document.activeElement.blur?.();
  const point = locate(event);
  hover = event.pointerType === 'mouse' ? point : null;
  const square = point.map(Math.floor);
  if (tool === 'paint' && chosen.brush === 'fill') {
    holder.setPointerCapture(event.pointerId);
    tap = () => { if (!keep(fill(state, square, chosen.ground), chosen.ground === 'none' ? 'Paint removed.' : `Filled with ${chosen.ground}.`)) say(noPaint()); };
  } else if (isPlacing() || isOpening() || ['room', 'erase', 'wall', 'paint'].includes(tool)) {
    drag = { from: point, latest: state, there: isPlacing() ? thingAt(point) : null };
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
    const room = handle ? (thing ? null : selected) : thing ? null : roomAt(state, square);
    drag = { from: point, latest: state };
    if (handle) Object.assign(drag, { handle, box: thing ?? boxOfRoom(state, room), thing, room });
    else if (thing) Object.assign(drag, { thing });
    else if (room) Object.assign(drag, { room });
    else drag = null;
    selected = thing?.id ?? room;
    if (drag) holder.setPointerCapture(event.pointerId);
    mark();
  } else if (isWay()) {
    const line = wayInNear(point);
    if (!line) return say(`An ${chosen.marker} goes on a wall with rock or the edge of the map on the other side.`);
    drag = { from: point, latest: state, line, wasThere: Boolean(wayOn(state, chosen.marker, line)) };
    holder.setPointerCapture(event.pointerId);
    follow(point);
  } else if (tool === 'label') {
    const input = toolbox.querySelector('input');
    const label = labelUnder(event);
    const text = input.value.replace(/\s+/g, ' ').trim();
    holder.setPointerCapture(event.pointerId);
    if (label) drag = { from: point, latest: state, there: label };
    else tap = () => {
      if (!text) {
        input.focus();
        say('Type a name first.');
      } else {
        keep(addThing(state, { kind: 'label', text, x: half(point[0]), y: half(point[1]) }), 'Label added.');
        input.value = '';
      }
    };
  }
});

/** What a click does to something that is there already, with the tool for it. */
function clickOn(there) {
  if (there.kind === 'label') {
    hoverLabel = null;
    return keep(removeThing(state, there.id), 'Label removed.');
  }
  // The same kind is taken away, and any other kind is swapped. A chair that faces another way is turned.
  const isSame = there.kind === chosen[tool] && (!isChair() || (there.turn ?? 0) === facing().turn);
  const next = isSame ? removeThing(state, there.id) : changeThing(state, there.id, { kind: chosen[tool], ...facing() });
  return keep(next, describe(state, next));
}

/** Shows the map as it would be if the drag stopped here. */
function follow(point) {
  if (drag.there && !drag.thing) {
    // It is only a click until the mouse has gone far enough to move it, which is further for an unsteady finger.
    if (Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) < Math.max(0.25, 6 / (S * camera.scale))) return;
    drag.thing = drag.there;
  }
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
  } else if (isWay()) {
    const line = wayInNear(point);
    if (!line) return;
    const isThere = Boolean(wayOn(state, chosen.marker, line));
    // A click on the arrow takes it away. Dragging it back to where it was leaves it there.
    if (Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) > 0.4) drag.isMoved = true;
    drag.latest = isThere && (drag.isMoved || !drag.wasThere) ? state : chosen.marker === 'entrance' ? changeEntrance(state, line) : changeExit(state, line, drag.wasThere ? drag.line : null);
  } else if (drag.thing) {
    const [x, y] = [snap(drag.thing.kind, drag.thing.x + point[0] - drag.from[0]), snap(drag.thing.kind, drag.thing.y + point[1] - drag.from[1])];
    if (x === drag.x && y === drag.y) return;
    Object.assign(drag, { x, y });
    const next = changeThing(state, drag.thing.id, { x, y });
    // It waits at the last place it fitted.
    if (next === state) return;
    drag.latest = next;
  } else if (isPlacing()) {
    if (!drag.isStretched && Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) > 0.4) Object.assign(drag, { isStretched: true, latest: state });
    // A click puts it down at its usual size. If it doesn't fit, it waits at the last size that did.
    const next = addThing(state, { ...(drag.isStretched ? objectOver(chosen[tool], drag.from, point) : objectAt(chosen[tool], ...drag.from)), ...facing() });
    if (next !== state) drag.latest = next;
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

/** The middle of the first two fingers, and how far apart they are. */
function pinch() {
  const [[ax, ay], [bx, by]] = [...fingers.values()];
  return { middle: [(ax + bx) / 2, (ay + by) / 2], apart: Math.max(1, Math.hypot(ax - bx, ay - by)) };
}

holder.addEventListener('pointermove', (event) => {
  const place = [event.clientX, event.clientY];
  if (isPinching) {
    if (!fingers.has(event.pointerId)) return;
    const before = fingers.size > 1 ? pinch() : null;
    fingers.set(event.pointerId, place);
    if (!before) return;
    const after = pinch();
    moveCamera(before.middle, after.middle, after.apart / before.apart);
    return;
  }
  if (hand) {
    moveCamera(hand, place);
    hand = place;
    return;
  }
  hover = event.pointerType === 'mouse' ? locate(event) : null;
  hoverLabel = hover && tool === 'label' ? labelUnder(event) : null;
  if (drag) follow(locate(event));
  else mark();
});

/** Takes a finger off the map. Returns whether it was part of a pinch. */
function lift(event) {
  fingers.delete(event.pointerId);
  const wasPinching = isPinching;
  if (!fingers.size) isPinching = false;
  return wasPinching;
}

holder.addEventListener('pointerup', (event) => {
  if (lift(event)) return;
  if (hand) return letGo();
  if (tap) {
    const act = tap;
    tap = null;
    act();
    return;
  }
  if (!drag) return;
  follow(locate(event));
  cancelAnimationFrame(waiting);
  const { latest, there, thing, handle, room, last } = drag;
  const goal = drag.x === undefined ? null : { x: drag.x, y: drag.y };
  const wasTried = room && (last || drag.x || drag.y);
  drag = null;
  if (there && !thing) {
    if (!clickOn(there)) say('There’s no space for that there.');
  } else if (isWay()) {
    const count = (one) => (chosen.marker === 'exit' ? one.exits.length : Number(Boolean(one.entrance)));
    const change = Math.sign(count(latest) - count(state));
    if (!keep(latest, `${capital(chosen.marker)} ${change > 0 ? 'added' : change < 0 ? 'removed' : 'moved'}.`)) draw();
  } else if (handle || room) {
    if (!keep(latest, handle ? 'Resized.' : isPassage(state, room) ? 'Passage moved.' : 'Room moved.')) {
      draw();
      if (wasTried) say('There’s something in the way.');
      else if (!boxOfRoom(state, room)) say('A room of this shape can be moved, but not resized.');
    }
  } else if (thing) {
    const { x, y } = latest.things.find(({ id }) => id === thing.id);
    if (x !== thing.x || y !== thing.y) keep(latest, 'Moved.');
    else {
      draw();
      if (goal && (goal.x !== x || goal.y !== y)) say('There’s no space for that there.');
    }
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
holder.addEventListener('pointercancel', (event) => {
  lift(event);
  letGo();
});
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
  document.getElementById('hint').textContent = TOOLS[id]?.hint ?? 'Choose a tool from the toolbox. Drag the map to move it, and scroll or pinch to zoom. With a tool in use, drag with the middle mouse button or two fingers to move it.';
  document.getElementById('hint').scrollTop = 0;
  if (id) toolbox.querySelector(`[data-tool="${id}"]`).lastChild.scrollIntoView({ block: 'nearest' });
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
  if (key === 'newSize') store(NEW_SIZE_KEY, JSON.stringify(value));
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
/** Sets both sides of the map at once. It goes back to 'Any' when the map is made another size. */
const screenSelect = el('select', {}, new Option('Any', ''), ...SCREENS.map(({ inches, width, height }) => new Option(`${inches}″ (${width} × ${height})`, inches)));
screenSelect.addEventListener('change', () => {
  const screen = SCREENS[screenSelect.selectedIndex - 1];
  if (screen) {
    setInches(screen.inches); // for full screen
    choose('newSize', 'this size');
  }
  if (screen && !keep(resize(state, screen.width, screen.height), `The map is ${screen.width} by ${screen.height} squares, for a ${screen.inches} inch screen.`)) say('The map is that size already.');
});

/** A side of the map, in squares. It waits until the number is finished, as part of one could cut off most of the map. */
function sizeInput(key, name) {
  const input = el('input', { type: 'number', min: SIZE.least, max: SIZE.most, step: 1, 'aria-label': name });
  sizeInputs[key] = input;
  input.addEventListener('change', () => {
    const wanted = Math.max(SIZE.least, Math.min(SIZE.most, Math.round(Number(input.value))));
    if (input.value !== '') choose('newSize', 'this size');
    const next = input.value === '' ? state : resize(state, ...(key === 'width' ? [wanted, state.height] : [state.width, wanted]));
    if (!keep(next, `The map is ${next.width} by ${next.height} squares.`)) draw();
  });
  return el('label', {}, `${name}: `, input);
}

function toolItem([id, { name, options = {}, sliders: distances = {}, sizes = {}, hasScreens }]) {
  const choices = [
    ...Object.entries(options).map(([key, about]) => choice(key, about)),
    ...Object.entries(distances).map(([key, about]) => slider(key, about)),
    ...(hasScreens ? [el('label', {}, 'Screen size: ', screenSelect)] : []),
    ...Object.entries(sizes).map(([key, about]) => sizeInput(key, about)),
  ];
  if (id === 'label') choices.push(el('input', { type: 'text', maxLength: LABEL_MOST, 'aria-label': 'Name for the label', placeholder: 'Name' }));
  const item = el('li', {}, el('button', { type: 'button', textContent: name }), choices.length ? el('div', { className: 'choices', hidden: true }, ...choices) : null);
  item.dataset.tool = id;
  item.firstChild.addEventListener('click', () => pick(tool === id ? null : id)); // clicking it again puts it away
  return item;
}

function turn(thing) {
  if (thing.kind === 'number') return;
  if (!keep(turnThing(state, thing.id), 'Turned.')) return say('There’s no space to turn it.');
  // The next chair goes the same way, and a click on this one takes it away.
  if (thing.kind === 'chair') choose('facing', FACINGS[state.things.find(({ id }) => id === thing.id).turn]);
}

document.addEventListener('keydown', (event) => {
  if (savedBox.open) return;
  if (event.target.closest?.('input, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'escape') abandon();
  if (['z', 'y'].includes(key) && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    if (key === 'y' || event.shiftKey) redo();
    else undo();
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
/** The width and height for a new map. */
function newSize() {
  const { width, height } = chosen.newSize === 'match window' && holder.clientHeight ? sizeFor(holder.clientWidth / holder.clientHeight) : state ?? SIZE;
  return [width, height];
}
const generate = (kind) => () => start(generated(newSeed(), ...newSize(), kind), `New ${kind}. Undo brings back the last map.`);
setupMenu(document.getElementById('generate'), document.getElementById('generate-menu'), Object.fromEntries(['dungeon', 'cave', 'town', 'forest'].map((kind) => [kind, generate(kind)])));
on('blank', () => start(blank(...newSize()), 'Blank map. Make a room to begin, or undo to go back.'));
on('undo', undo);
on('redo', redo);
on('save', save);
on('copy', share);
const picker = document.getElementById('file');
on('open', () => (savedMaps.length ? savedBox.showModal() : picker.click()));
on('choose-file', () => {
  savedBox.close();
  picker.click();
});
on('close-saved', () => savedBox.close());
savedBox.addEventListener('click', (event) => {
  // A click outside the box is on the box itself, as far as the page can tell.
  const { left, right, top, bottom } = savedBox.getBoundingClientRect();
  if (event.target === savedBox && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) savedBox.close();
});
picker.addEventListener('change', async () => {
  const [file] = picker.files;
  if (file) await openFile(file);
  picker.value = ''; // so that the same file can be opened again
});
on('full', fillScreen);
on('view', () => {
  setView(!forPlayers);
  say(forPlayers ? 'The players’ map: no traps, labels, numbers or secret doors. Prints, pictures and links are the same.' : 'The GM’s map, with everything on it.');
});
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  file: () => saveFile(asText(), 'application/json', shownTitle(), 'json'),
  small: () => savePicture(70), normal: () => savePicture(100), large: () => savePicture(140),
});
setupMenu(document.getElementById('print'), document.getElementById('print-menu'), { page: () => print(false), full: () => print(true) });
setupShortcuts(() => ({ g: 'generate', b: 'blank', s: 'save', o: 'open', c: 'copy', d: 'download', p: 'print', v: 'view', f: 'full', m: 'mode' }));

// The generator had this address first, so its links and saved maps still come here.
if (['seed', 'file', 'edits'].some((name) => new URLSearchParams(location.search).has(name))) location.replace(`/map/generator/${location.search}`);
drawSaved();
const last = recall(NOW_KEY);
let isBack = false;
try {
  if (typeof last?.map === 'string') isBack = openText(last.map, savedMaps.some(({ id }) => id === last.savedAs) ? last.savedAs : null);
} catch {
  // Whatever is wrong with it, a new map is better than none.
}
if (isBack) say('Here’s your map as you left it.');
else {
  // The space for the map isn't settled until the font is here.
  await document.fonts.load('1em Handjet').catch(() => {});
  start(generated(newSeed(), ...newSize()), 'Choose a tool from the toolbox.');
}
pick(null);
visit();
window.addEventListener('hashchange', visit); // a link pasted into this same tab
