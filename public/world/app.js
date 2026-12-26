// The page: the toolbox, what the mouse does with each tool, and keeping maps. What each tool does to a map is in world.js.
import { bracketButton, countSaved, el, recall, saveFile, say, setupMenu, setupShortcuts, store, titleField } from '../kit/kit.js';
import { newSeed } from '../kit/random.js';
import { asPng } from '../map/toolbox/paper.js';
import { drawLabel, drawMarker, extent, LAYERS, MARGIN, S, toSvg } from './draw.js';
import { addLabel, addMarker, blank, brushed, BRUSHES, changeGrid, changeLabel, changeMarker, changePath, changePeak, changeScale, cleanName, CORNERS, DIRECTIONS, erase, fell, fill, GRID, isOn, LABEL_MOST, LABELS, labelSpot, lay, markerNear, MARKERS, MILES, moveKey, moveLabel, moveMarker, newMarker, paint, pathNear, PATHS, peakNear, PEAKS, PLACES, plant, raise, resize, roughened, scatterPeaks, scatterTrees, SIZE, terrainAt, sizeFor, spotFor, TERRAINS, treeAt, treeNear, turnOf } from './world.js';
import { FILE_MOST, MapFileError, readLink, readWorld, TITLE_MOST, writeLink, writeWorld } from './world-file.js';

const NS = 'http://www.w3.org/2000/svg';
const INK = { fore: 'var(--fore)', back: 'var(--back)' };
const PAPER = { fore: '#000', back: '#fff' };
const BRUSH = ['Brush size', Object.keys(BRUSHES)];
const TOOLS = {
  terrain: { name: 'Terrain', hint: 'Drag to paint. A rough brush leaves gaps, and going over them fills more in. Or choose Fill and click to paint everything of one terrain that is joined together. Trees become the kind that grows on the new terrain, or go if none does.', options: { way: ['Paint with', ['brush', 'fill']], brush: BRUSH, terrain: ['Terrain', Object.keys(TERRAINS)] } },
  scenery: { name: 'Scenery', hint: 'Scatter adds trees, hills, mountains or volcanoes wherever you drag. Single adds one with a click, or takes away the one you click. The terrain decides the kind of tree.', options: { scenery: ['Type', ['tree', ...Object.keys(PEAKS)]], sceneryWay: ['Place', ['scatter', 'single']], sceneryBrush: BRUSH } },
  path: { name: 'Paths', hint: 'Drag to draw. An end that is close to another path joins it. Click a path to take it away, or to change it to the other type.', options: { path: ['Path', PATHS] } },
  place: { name: 'Points of interest', hint: 'Click where it goes. Drag one that is there to move it, and its name, or click it to take it away or change it to another type. A bridge turns to go along a road, or across a river, and a dock to go out from the shore.', options: { place: ['Type', PLACES] } },
  marker: { name: 'Markers', hint: 'Click where the marker goes, which can be on top of anything. Drag one that is there to move it, or click it to take it away or change it to another type. Numbers count up as you add them. To turn an arrow, choose a direction and click it.', options: { marker: ['Marker', MARKERS], direction: ['Pointing', Object.keys(DIRECTIONS)] } },
  label: { name: 'Labels', hint: 'Type a name, then click where it goes. A town’s name goes under its point of interest if you click on that. Drag a label to move it, or click it to take it away or change it to the other type. The name goes back in the box, to put it somewhere else or correct it.', options: { label: ['Name of a', Object.keys(LABELS)] } },
  erase: { name: 'Erase', hint: 'Drag over scenery, paths, points of interest, markers and labels to rub them out. The terrain stays, so paint over that instead.', options: { eraseBrush: BRUSH } },
  settings: { name: 'Map settings', hint: 'These are kept with the map, and undo works on them too. A square is the size of the small brush. Changing the size of the map keeps the middle where it is. New squares are ocean, and anything past the new edges is cut off. The key names each terrain, once there are two or more on the map.', options: { corner: ['Scale bar', CORNERS], key: ['Key', CORNERS] } },
};
/** What is chosen for each tool, which it keeps while others are in use. */
const chosen = { way: 'brush', rough: 0, corner: 'none', key: 'none', brush: 'large', terrain: 'grass', scenery: 'tree', sceneryWay: 'scatter', sceneryBrush: 'medium', path: 'river', place: 'village', marker: 'x', direction: 'north', label: 'town', eraseBrush: 'medium' };
const holder = document.getElementById('map');
const toolbox = document.getElementById('tools');
let state;
let past = [];
let future = []; // what has been undone, with the latest last
let isVisiting = false; // whether this is a map from a link, with no changes made to it yet
let tool = null; // none, until one is picked
let drag = null; // { from, last, latest, and the line drawn so far, or the marker or label that is held }
let title = ''; // typed by hand
let savedAs = null; // the id of the saved map that this is, if any
let hover = null;
let waiting = 0;
let hand = null; // where the map was last held, while it is being dragged about
const fingers = new Map(); // where each finger on the map is
let isPinching = false; // from when a second finger goes down until all of them are lifted

const capital = (text) => text[0].toUpperCase() + text.slice(1);

// ---------- Drawing ----------

const parse = (svg) => document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true);
const parts = (svg) => [...parse(`<svg xmlns="${NS}">${svg}</svg>`).childNodes];
let drawn = null; // the map as it is on the page

/** Draws only the layers that have changed, as the terrain takes a while. */
function draw(shown = state) {
  if (drawn?.width !== shown.width || drawn.height !== shown.height) holder.replaceChildren(parse(toSvg(shown, INK)));
  else {
    for (const [name, { needs, draw: layer }] of Object.entries(LAYERS)) {
      if (needs.some((key) => shown[key] !== drawn[key])) holder.querySelector(`[data-layer="${name}"]`).replaceChildren(...parts(layer(shown, { ...INK, name: 'world' })));
    }
  }
  drawn = shown;
  showSettings(shown);
  aim();
  mark(shown);
}

const brushOf = () => ({ terrain: 'brush', scenery: 'sceneryBrush', erase: 'eraseBrush' })[tool];
const across = () => BRUSHES[chosen[brushOf()]];
const isSingle = () => tool === 'scenery' && chosen.sceneryWay === 'single';
const isFilling = () => tool === 'terrain' && chosen.way === 'fill';
/** Whether a drag moves the map about, as there is nothing for the tool to do on it. */
const isIdle = () => !tool || tool === 'settings';

const nameInput = el('input', { type: 'text', maxLength: LABEL_MOST, 'aria-label': 'Name for the label', placeholder: 'Name' });
/** The space that each label takes up on the page, in squares. */
const labelBoxes = () => [...holder.querySelectorAll('[data-layer="labels"] > text')].map((node) => {
  const { x, y, width, height } = node.getBBox();
  return { x: x / S, y: y / S, width: width / S, height: height / S };
});
const labelAt = ([x, y]) => state.labels[labelBoxes().findLastIndex((box) => x >= box.x && y >= box.y && x < box.x + box.width && y < box.y + box.height)] ?? null;
/** The kinds that each of the two tools for markers is for. They leave each other's alone. */
const KINDS = { place: PLACES, marker: MARKERS };
const isMarking = () => Object.hasOwn(KINDS, tool ?? '');
const turnChosen = () => DIRECTIONS[chosen.direction];
/** What is there already for the tool to move or change. */
const thingAt = (place) => (isMarking() ? markerNear(state, place, KINDS[tool]) : tool === 'label' ? labelAt(place) : null);

/** Shows what a click would do. */
function mark(shown = state) {
  const svg = holder.querySelector('svg');
  svg.querySelectorAll('.aim').forEach((node) => node.remove());
  holder.classList.toggle('over', Boolean(drag?.held || (hover && !drag && thingAt(hover))));
  if (!hover || isIdle() || !isOn(state, hover)) return;
  const ring = ([x, y], size) => svg.append(...parts(`<circle class="aim" cx="${x * S}" cy="${y * S}" r="${size * S}"/>`));
  const [x, y] = spotFor(state, hover);
  if (isMarking()) {
    const there = drag?.held ? null : thingAt(hover);
    if (there) ring([there.x, there.y], 2.8);
    else if (!drag) {
      const ghost = newMarker(state, chosen[tool], hover, turnChosen());
      const [node] = parts(drawMarker(ghost, turnOf(shown, ghost), INK));
      node.setAttribute('class', 'aim');
      svg.append(node);
    }
  } else if (tool === 'label') {
    if (drag) return;
    const there = labelAt(hover);
    const text = cleanName(nameInput.value);
    if (there) {
      const box = labelBoxes()[state.labels.indexOf(there)];
      svg.append(...parts(`<rect class="aim" x="${box.x * S - 2}" y="${box.y * S}" width="${box.width * S + 4}" height="${box.height * S}"/>`));
    } else if (text) {
      const [a, b] = labelSpot(state, chosen.label, hover);
      svg.append(...parts(`<g class="aim">${drawLabel({ kind: chosen.label, text, x: a, y: b }, INK)}</g>`));
    }
  } else if (tool === 'path' || isFilling()) {
    ring(hover, 0.5);
  } else if (isSingle() && chosen.scenery !== 'tree') {
    const there = peakNear(state, hover);
    if (there) ring([there.x, there.y - 1.2], 2.1);
    else if (terrainAt(state, hover) !== 'ocean') ring(hover, 1.6);
  } else if (isSingle()) {
    const there = treeNear(state, hover);
    if (there) ring(there, 1.4);
    else if (treeAt(state, hover)) ring(hover, 0.9);
  } else ring([x, y], Math.max(across() / 2, tool === 'erase' ? 1 : 0));
}

// ---------- The camera ----------

const ZOOM_MOST = 8; // times bigger than when all of the map can be seen
/** The middle of the view, in units, and how many pixels there are to a unit. */
const camera = { zoom: 1, x: 0, y: 0, scale: 1 };
const zoomer = document.getElementById('zoom'); // goes up in doublings, so that each step looks the same

/** Points the camera at the map, without going past its edges. */
function aim() {
  const { clientWidth, clientHeight } = holder;
  if (!clientWidth || !clientHeight) return;
  const [width, height] = extent(state);
  camera.scale = Math.min(clientWidth / width, clientHeight / height) * camera.zoom;
  const [wide, high] = [clientWidth / camera.scale, clientHeight / camera.scale];
  const within = (middle, view, size) => (view >= size ? size / 2 - MARGIN : Math.max(view / 2, Math.min(size - view / 2, middle + MARGIN)) - MARGIN);
  camera.x = within(camera.x, wide, width);
  camera.y = within(camera.y, high, height);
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
  const zoom = Math.max(1, Math.min(ZOOM_MOST, camera.zoom * factor));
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
new ResizeObserver(() => { if (state) aim(); }).observe(holder);

holder.addEventListener('wheel', (event) => {
  event.preventDefault();
  const turned = event.deltaY * [1, 16, 400][event.deltaMode];
  // A pinch on a trackpad comes as a wheel with Ctrl held, in much smaller steps.
  moveCamera([event.clientX, event.clientY], undefined, Math.exp(-(event.ctrlKey ? Math.max(-30, Math.min(30, turned)) * 0.01 : Math.max(-200, Math.min(200, turned)) * 0.002)));
  if (hover) hover = locate(event);
  if (!drag) mark();
}, { passive: false });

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
function start(next, message, { title: name = '', id = null, isShared = false } = {}) {
  letGo();
  future = [];
  if (state) past = [...past, { state, about: { title, savedAs } }].slice(-200);
  state = next;
  camera.zoom = 1;
  [title, savedAs] = [name, id];
  draw();
  drawTitle();
  say(message);
  if (!isShared) remember();
}

/** Goes back to the last map in one list, and puts this one in the other. Returns whether it was a different map. */
function step(from, to) {
  letGo();
  const last = from.pop();
  to.push(last.about ? { state, about: { title, savedAs } } : { state });
  state = last.state;
  if (last.about) {
    camera.zoom = 1;
    ({ title, savedAs } = last.about);
    if (savedAs && !savedMaps.some(({ id }) => id === savedAs)) savedAs = null;
    drawTitle();
  }
  draw();
  remember();
  return Boolean(last.about);
}

function undo() {
  if (!past.length) return say('Nothing to undo.');
  say(step(past, future) ? 'Back to the map before.' : 'Change undone.');
}

function redo() {
  if (!future.length) return say('Nothing to redo.');
  say(step(future, past) ? 'Forward to the map after.' : 'Change redone.');
}

// ---------- Keeping maps ----------

const NOW_KEY = 'world-map'; // the map on the page, so that it is still there next time
const SAVED_KEY = 'world-saved';
/** What is saved, as { id, name, summary, map }, newest first, with each map as the text of a file. Leaves out anything damaged. */
function readSaved() {
  const saved = recall(SAVED_KEY);
  return Array.isArray(saved) ? saved.filter((one) => typeof one?.id === 'string' && typeof one.map === 'string') : [];
}
let savedMaps = readSaved();
let isWarned = false;

const shownTitle = () => title || 'Untitled world';
const asText = () => writeWorld(state, { title });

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
  const count = state.markers.filter(({ kind }) => PLACES.includes(kind)).length;
  const id = savedAs ?? newSeed();
  const entry = { id, name: shownTitle(), summary: `${state.width} by ${state.height}, ${count} ${count === 1 ? 'point' : 'points'} of interest`, map: asText() };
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
    const file = readWorld(text);
    start(file.state, `Opened ${file.title || 'the map'}.`, { title: file.title, id, isShared });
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
  if (!hash.startsWith('#map=')) return;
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

/** Copies a link with all of the map in it. */
async function share() {
  const link = `${location.origin}${location.pathname}${await writeLink(asText())}`;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    // It isn't put in the address bar, as that would still be there after the next change.
    return say('This browser won’t copy the link. Download the map file and send that instead.');
  }
  say(link.length > 2000 ? `Link copied. It’s ${link.length.toLocaleString('en-GB')} characters, which some chat apps cut short.` : 'Link copied, with the whole map in it.');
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
  document.title = `${shownTitle()} - Rapid World Map Maker`;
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

/** Saves a PNG with squares of so many pixels. */
async function savePicture(size) {
  say('Making the picture.');
  const [width, height] = extent(state).map((side) => Math.round((side * size) / S));
  try {
    const svg = toSvg(state, PAPER).replace(/ width="[\d.]+" height="[\d.]+"/, ` width="${width}" height="${height}"`);
    saveFile(await asPng(svg, width, height), 'image/png', shownTitle(), 'png');
  } catch {
    say('That picture is too big for this browser. Try a smaller size.');
  }
}

const paper = document.getElementById('paper');
window.addEventListener('beforeprint', () => {
  const [width, height] = extent(state);
  const isWide = width > height;
  const page = parse(toSvg(state, { ...PAPER, name: 'page' }));
  // As big as it can be on A4, leaving space for the title
  page.setAttribute('width', isWide ? '270mm' : '184mm');
  page.setAttribute('height', isWide ? '168mm' : '255mm');
  paper.replaceChildren(el('section', { className: `sheet${isWide ? ' wide' : ''}` }, el('h2', { textContent: shownTitle() }), page));
});
window.addEventListener('afterprint', () => paper.replaceChildren());

// ---------- Pointer ----------

/** Where the mouse is on the map, in squares. */
const locate = (event) => {
  const { left, top } = holder.getBoundingClientRect();
  return [(event.clientX - left - holder.clientWidth / 2) / camera.scale + camera.x, (event.clientY - top - holder.clientHeight / 2) / camera.scale + camera.y].map((n) => n / S);
};

/** Lets go of whatever is held, without changing the map. */
function letGo() {
  hand = null;
  holder.classList.remove('moving');
  if (!drag) return;
  cancelAnimationFrame(waiting);
  drag = null;
  draw();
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
  const isMoving = event.button === 1 || (event.button === 0 && isIdle());
  if ((event.button !== 0 && !isMoving) || !event.isPrimary || drag) return;
  event.preventDefault();
  holder.setPointerCapture(event.pointerId);
  if (isMoving) {
    hand = place;
    hover = null;
    mark();
    holder.classList.add('moving');
    return;
  }
  if (document.activeElement !== document.body) document.activeElement.blur?.();
  const point = locate(event);
  hover = event.pointerType === 'mouse' ? point : null;
  drag = { from: point, last: point, latest: state, line: [point], there: thingAt(point), stroke: Math.floor(Math.random() * 1e6) };
  follow(point);
});

/** Shows the map as it would be if the drag stopped here. */
function follow(point) {
  // It is only a click until the mouse has gone far enough, which is further for an unsteady finger.
  if (!drag.isMoved && Math.hypot(point[0] - drag.from[0], point[1] - drag.from[1]) >= Math.max(0.6, 6 / (S * camera.scale))) drag.isMoved = true;
  if (isMarking() || tool === 'label') {
    if (!drag.there || !drag.isMoved) return;
    drag.held = drag.there;
    drag.latest = (isMarking() ? moveMarker : moveLabel)(state, drag.there, [drag.there.x + point[0] - drag.from[0], drag.there.y + point[1] - drag.from[1]]);
  } else if (tool === 'path') {
    drag.line.push(point);
    if (!drag.isMoved) return;
    drag.latest = lay(state, chosen.path, drag.line);
  } else if (isSingle() || isFilling()) return;
  else {
    const squares = () => brushed(state, drag.last, point, across());
    if (tool === 'terrain') drag.latest = paint(drag.latest, roughened(squares(), drag.last, point, across(), canBeRough() ? chosen.rough : 0, drag.stroke), chosen.terrain);
    if (tool === 'scenery') drag.latest = chosen.scenery === 'tree' ? scatterTrees(drag.latest, squares()) : scatterPeaks(drag.latest, squares(), chosen.scenery);
    if (tool === 'erase') drag.latest = erase(drag.latest, drag.last, point, across());
  }
  drag.last = point;
  cancelAnimationFrame(waiting);
  const shown = drag.latest;
  waiting = requestAnimationFrame(() => draw(shown));
}

/** What to call the kinds that aren't just "a" something. */
const CALLED = { arrow: 'an arrow', anchor: 'an anchor', x: 'an X', ruins: 'ruins', stones: 'standing stones', swords: 'crossed swords', pickaxes: 'crossed pickaxes' };

/** What a click does, for the tools that aren't only dragged. */
function click(point, there) {
  if (isMarking()) {
    const kind = chosen[tool];
    if (there) {
      const next = changeMarker(state, there, kind, turnChosen());
      const isGone = next.markers.length < state.markers.length;
      return keep(next, isGone ? `${capital(there.kind)} removed.` : there.kind === kind ? `Turned to point ${chosen.direction}.` : `Changed to ${CALLED[kind] ?? `a ${kind}`}.`);
    }
    if (isOn(state, point)) keep(addMarker(state, kind, point, turnChosen()), `${capital(kind)} added.`);
  } else if (tool === 'label') {
    if (there) {
      const isGone = there.kind === chosen.label;
      if (isGone && !nameInput.value.trim()) nameInput.value = there.text;
      return keep(changeLabel(state, there, chosen.label), isGone ? `${there.text} removed.` : `Changed to the name of a ${chosen.label}.`);
    }
    if (!cleanName(nameInput.value)) {
      nameInput.focus();
      return say('Type a name first.');
    }
    if (!isOn(state, point)) return;
    const next = addLabel(state, chosen.label, nameInput.value, point);
    nameInput.value = '';
    keep(next, `${next.labels.at(-1).text} added.`);
  } else if (tool === 'path') {
    const path = pathNear(state, point);
    const name = (kind) => (kind === 'dotted' ? 'dotted line' : kind);
    if (!path) return say(`Drag to draw a ${name(chosen.path)}.`);
    keep(changePath(state, path, chosen.path), path.kind === chosen.path ? `${capital(name(path.kind))} removed.` : `Changed to a ${name(chosen.path)}.`);
  } else if (isFilling()) {
    if (isOn(state, point) && !keep(fill(state, point, chosen.terrain), `Filled with ${chosen.terrain}.`)) say(NOTHING.terrain());
  } else if (chosen.scenery !== 'tree') {
    const there = peakNear(state, point);
    if (there) return keep(changePeak(state, there, chosen.scenery), there.kind === chosen.scenery ? `${capital(there.kind)} removed.` : `Changed to a ${chosen.scenery}.`);
    if (!keep(raise(state, chosen.scenery, point), `${capital(chosen.scenery)} added.`)) say('Hills, mountains and volcanoes need land to stand on.');
  } else {
    const tree = treeNear(state, point);
    if (tree) return keep(fell(state, tree), 'Tree removed.');
    if (!keep(plant(state, point), 'Tree added.')) say('Trees don’t grow in the ocean.');
  }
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
  if (drag) follow(locate(event));
  if (!drag || drag.latest === state) mark();
});

/** Takes a finger off the map. Returns whether it was part of a pinch. */
function lift(event) {
  fingers.delete(event.pointerId);
  const wasPinching = isPinching;
  if (!fingers.size) isPinching = false;
  return wasPinching;
}

const DONE = {
  terrain: () => `Painted as ${chosen.terrain}.`, scenery: () => `${chosen.scenery === 'volcano' ? 'Volcanoes' : `${capital(chosen.scenery)}s`} added.`, erase: () => 'Erased.', place: () => 'Moved.', marker: () => 'Moved.', label: () => 'Moved.',
  path: () => `${chosen.path === 'dotted' ? 'Dotted line' : capital(chosen.path)} added.`,
};
const NOTHING = {
  terrain: () => `That is ${chosen.terrain} already.`, erase: () => 'There’s nothing there to erase.',
  scenery: () => `No more ${chosen.scenery}s fit there. They need land to stand on.`,
};

holder.addEventListener('pointerup', (event) => {
  if (lift(event)) return;
  if (hand) return letGo();
  if (!drag) return;
  const point = locate(event);
  follow(point);
  cancelAnimationFrame(waiting);
  const { latest, isMoved, there, from } = drag;
  const isClick = isSingle() || isFilling() || (!isMoved && ['place', 'marker', 'label', 'path'].includes(tool));
  drag = null;
  if (isClick) return click(from, there);
  if (keep(latest, DONE[tool]())) return;
  draw();
  if (NOTHING[tool]) say(NOTHING[tool]());
});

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
  letGo();
  tool = id;
  holder.dataset.tool = isIdle() ? '' : id;
  for (const item of toolbox.children) {
    const isOn = item.dataset.tool === id;
    item.firstChild.setAttribute('aria-pressed', isOn);
    item.children[1].hidden = !isOn;
  }
  const hint = document.getElementById('hint');
  hint.textContent = TOOLS[id]?.hint ?? 'Choose a tool from the toolbox. Drag the map to move it, and scroll or pinch to zoom. With a tool in use, drag with the middle mouse button or two fingers to move it.';
  hint.scrollTop = 0;
  if (id) toolbox.querySelector(`[data-tool="${id}"]`).lastChild.scrollIntoView({ block: 'nearest' });
  if (id === 'label') nameInput.focus();
  mark();
}

const groups = {}; // the buttons for each choice

function choose(key, value) {
  chosen[key] = value;
  for (const button of groups[key].querySelectorAll('button')) button.setAttribute('aria-pressed', button.dataset.value === value);
  if (key === 'sceneryWay') groups.sceneryBrush.hidden = value === 'single';
  if (key === 'way') groups.brush.hidden = value === 'fill';
  if (key === 'marker') groups.direction.hidden = value !== 'arrow';
  roughChoice.hidden = !canBeRough();
}

/** One square is either painted or not, so only the larger brushes can be rough. */
const canBeRough = () => chosen.way === 'brush' && chosen.brush !== 'small';
/** A slider with its name and what it is set to, which `text` puts into words. */
function slider(id, name, { least, most, step, text }) {
  const input = el('input', { type: 'range', id, min: least, max: most, step });
  const output = el('output');
  const show = (value) => {
    input.value = value;
    output.textContent = text(Number(value));
    input.setAttribute('aria-valuetext', output.textContent);
  };
  return { input, show, node: el('div', { className: 'slider' }, el('label', { htmlFor: id }, `${name}: `, output), input) };
}
const percent = (n) => `${n}%`;
const roughSlider = slider('rough', 'Roughness', { least: 0, most: 100, step: 10, text: percent });
roughSlider.show(0);
roughSlider.input.addEventListener('input', () => {
  roughSlider.show(roughSlider.input.value);
  chosen.rough = roughSlider.input.value / 100;
});
const roughChoice = roughSlider.node;

// ---------- Settings ----------

const gridButton = bracketButton('', () => {
  const next = changeGrid(state, { isShown: !state.grid.isShown });
  keep(next, next.grid.isShown ? `Grid shown. Its lines are ${milesText(next.scale.miles * next.grid.size)} apart.` : 'Grid hidden.');
}, { id: 'grid', 'aria-keyshortcuts': 'g' });
const gridSliders = {
  size: slider('grid-size', 'Grid size', { ...GRID.size, step: 1, text: String }),
  opacity: slider('grid-opacity', 'Grid opacity', { ...GRID.opacity, step: 5, text: percent }),
};
for (const [key, { input }] of Object.entries(gridSliders)) {
  // Moving either shows the grid, or there would be nothing to see.
  const next = () => changeGrid(state, { isShown: true, [key]: Number(input.value) });
  input.addEventListener('input', () => draw(next()));
  input.addEventListener('change', () => {
    const { scale, grid } = next();
    if (!keep(next(), key === 'size' ? `The lines of the grid are ${milesText(scale.miles * grid.size)} apart.` : `The grid is at ${grid.opacity}%.`)) draw();
  });
}

const sideInput = () => el('input', { type: 'number', min: SIZE.least, max: SIZE.most, step: 1 });
const sides = { width: sideInput(), height: sideInput() };
for (const [side, input] of Object.entries(sides)) {
  input.addEventListener('change', () => {
    const typed = Number(input.value);
    const next = typed > 0 ? resize(state, ...Object.keys(sides).map((other) => (other === side ? typed : state[other]))) : state;
    const isLimited = typed < SIZE.least || typed > SIZE.most;
    const limits = isLimited ? ` Each side can be from ${SIZE.least} to ${SIZE.most}.` : '';
    camera.zoom = 1;
    if (keep(next, `The map is now ${next.width} by ${next.height} squares.${limits || (next[side] < state[side] ? ' Undo brings back what was cut off.' : '')}`)) return;
    draw();
    if (limits) say(limits.trim());
  });
}
const sizeChoice = el('div', { className: 'sides', role: 'group', 'aria-label': 'Map size' }, el('span', { textContent: 'Map size:' }), el('label', {}, 'Width', sides.width), el('label', {}, 'Height', sides.height));

const milesInput = el('input', { type: 'number', min: MILES.least, max: MILES.most, step: 'any', 'aria-label': 'Miles across a square' });
milesInput.addEventListener('change', () => {
  const miles = Number(milesInput.value);
  if (!(miles > 0) || !keep(changeScale(state, { miles }), `Each square is ${milesText(changeScale(state, { miles }).scale.miles)} across.`)) showSettings();
});
const milesText = (miles) => `${miles.toLocaleString('en-GB', { maximumFractionDigits: 1 })} ${miles === 1 ? 'mile' : 'miles'}`;
const setCorner = (corner) => keep(changeScale(state, { corner }), corner === 'none' ? 'Scale bar hidden.' : `Scale bar at the ${corner}.`);
const setKey = (corner) => keep(moveKey(state, corner), corner === 'none' ? 'Key hidden.' : `Key at the ${corner}.`);
/** Choices that change the map, not what a tool does next. */
const SETTERS = { corner: setCorner, key: setKey };
/** Shows the settings of the map in the toolbox, as they belong to the map and can be undone. */
function showSettings({ width, height, scale, key, grid } = state) {
  if (chosen.corner !== scale.corner) choose('corner', scale.corner);
  if (chosen.key !== key) choose('key', key);
  milesInput.value = scale.miles;
  [sides.width.value, sides.height.value] = [width, height];
  gridButton.replaceChildren(grid.isShown ? 'Hide ' : 'Show ', el('u', { textContent: 'g' }), 'rid');
  for (const [name, { show }] of Object.entries(gridSliders)) show(grid[name]);
}

/** One choice, as a name and a button for each thing it can be. */
function choice(key, [name, values]) {
  const buttons = values.map((value) => {
    const button = bracketButton(capital(value), () => (SETTERS[key] ?? ((it) => choose(key, it)))(value));
    button.dataset.value = value;
    return button;
  });
  groups[key] = el('div', { role: 'group', 'aria-label': name }, el('span', { textContent: `${name}:` }), ...buttons);
  return groups[key];
}

toolbox.append(...Object.entries(TOOLS).map(([id, { name, options }]) => {
  const item = el('li', {}, el('button', { type: 'button', textContent: name }), el('div', { className: 'choices', hidden: true }, ...Object.entries(options).map(([key, about]) => choice(key, about))));
  item.dataset.tool = id;
  item.firstChild.addEventListener('click', () => pick(tool === id ? null : id)); // clicking it again puts it away
  return item;
}));
groups.brush.after(roughChoice);
toolbox.querySelector('[data-tool="label"]').lastChild.append(nameInput);
groups.corner.before(sizeChoice, el('div', {}, gridButton), gridSliders.size.node, gridSliders.opacity.node);
groups.corner.after(el('label', {}, 'Miles across a square: ', milesInput));
for (const key of Object.keys(groups)) choose(key, chosen[key]);

document.addEventListener('keydown', (event) => {
  if (savedBox.open || event.target.closest?.('input, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'escape') letGo();
  if (['z', 'y'].includes(key) && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    if (key === 'y' || event.shiftKey) redo();
    else undo();
  }
});

const on = (id, action) => document.getElementById(id).addEventListener('click', action);
/** An empty sea, in the shape of the window. Its grid is the same as on the last map. */
function newMap() {
  const { width, height } = sizeFor(holder.clientHeight ? holder.clientWidth / holder.clientHeight : 1.5);
  return state ? { ...blank(width, height), grid: state.grid } : blank(width, height);
}
on('blank', () => start(newMap(), 'Blank map. Paint some land to begin, or undo to go back.'));
on('undo', undo);
on('redo', redo);
on('save', save);
on('copy', share);
on('print', () => window.print());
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
setupMenu(document.getElementById('download'), document.getElementById('download-menu'), {
  file: () => saveFile(asText(), 'application/json', shownTitle(), 'json'), normal: () => savePicture(16), large: () => savePicture(32),
});
setupShortcuts(() => ({ b: 'blank', s: 'save', o: 'open', c: 'copy', d: 'download', p: 'print', g: 'grid', m: 'mode' }));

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
  start(newMap(), 'An empty sea. Paint some land to begin.');
}
pick(isBack ? null : 'terrain');
visit();
window.addEventListener('hashchange', visit); // a link pasted into this same tab
