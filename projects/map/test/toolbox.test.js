import test from 'node:test';
import assert from 'node:assert/strict';
import { openMap } from '../public/maps/map.js';
import { toSvg } from '../public/toolbox/draw.js';
import { addThing, at, blank, boxOfRoom, canEnter, changeEntrance, changeOpening, drawFloor, entranceLine, eraseFloor, fill, fits, generated, layout, moveNumber, moveRoom, objectAt, resizeRoom, roomAt, stretch } from '../public/toolbox/floor.js';
import { MapFileError, readMapText, writeMap } from '../public/toolbox/map-file.js';
import { printed, sheetsOf } from '../public/toolbox/paper.js';

const INK = { fore: '#000', back: '#fff' };
const look = { pattern: 'dapple', background: 1, shadow: 0.5 };
const box = (x, y, width, height) => ({ x, y, width, height });
const line = (x, y, side) => ({ x, y, side });

/** Two rooms with a passage between them, and a door at each end of it. */
function pair() {
  let state = drawFloor(drawFloor(blank(), box(2, 5, 5, 5)), box(15, 5, 5, 5));
  state = drawFloor(state, box(7, 7, 8, 1));
  for (const x of [7, 15]) state = changeOpening(state, [line(x, 7, 'west')], 'door');
  return { state, room: roomAt(state, [16, 6]), passage: roomAt(state, [10, 7]) };
}

/** Whether a map follows its own rules. */
function sound(state) {
  for (const thing of state.things) if (thing.kind !== 'label') assert.ok(fits(state, thing));
  for (const { id, label } of layout(state).rooms) assert.equal(at(state, [label.x, label.y]), id);
  if (state.entrance) assert.ok(canEnter(state, entranceLine(state.entrance)));
  assert.doesNotMatch(toSvg(state, INK), /NaN|undefined|Infinity|\$\{/);
}

test('passages and doors follow a room that is moved', () => {
  const { state, room, passage } = pair();
  for (const [dx, dy, door] of [[3, 0, '18,7,west'], [3, 1, '18,7,west'], [-3, 0, '12,7,west']]) {
    const moved = moveRoom(state, room, dx, dy);
    sound(moved);
    assert.ok(moved.doors.has(door) && moved.doors.has('7,7,west'), door);
    assert.equal(at(moved, [Number(door.split(',')[0]) - 1, 7]), passage);
  }
  assert.equal(moveRoom(state, room, -10, 0), state); // on to the other room
  assert.equal(moveRoom(state, room, 20, 0), state); // off the map
});

test('what is in a room goes with it', () => {
  const { state, room } = pair();
  let full = addThing(addThing(state, objectAt('table', 17.5, 7.5)), { kind: 'label', text: 'Hall', x: 16, y: 6 });
  full = changeEntrance(moveNumber(full, room, [19, 9]), line(20, 6, 'west'));
  assert.deepEqual(full.entrance, { x: 19, y: 6, side: 'east' });
  const moved = moveRoom(full, room, 2, 2);
  sound(moved);
  assert.deepEqual([moved.things.map(({ x }) => x), moved.entrance, layout(moved).rooms[1].label], [[19, 18], { x: 21, y: 8, side: 'east' }, { x: 21, y: 11 }]);
});

test('rooms can be resized, unless something is in the way', () => {
  const { state, room, passage } = pair();
  const bigger = resizeRoom(state, room, box(13, 4, 8, 7));
  sound(bigger);
  assert.ok(bigger.doors.has('13,7,west'));
  assert.deepEqual(boxOfRoom(bigger, room), { ...box(13, 4, 8, 7), shape: 'square' });
  assert.equal(resizeRoom(state, room, box(15, 5, 1, 5)), state);
  assert.equal(resizeRoom(state, passage, box(7, 7, 8, 2)), state);
  const table = addThing(state, objectAt('table', 18.5, 8.5));
  assert.equal(resizeRoom(table, room, box(15, 5, 2, 2)), table);
  const round = drawFloor(blank(), box(5, 5, 7, 7), { shape: 'round' });
  assert.deepEqual(resizeRoom(round, 1, box(5, 5, 11, 9)).rounds, [{ ...box(5, 5, 11, 9), shape: 'round' }]);
  assert.equal(boxOfRoom(drawFloor(drawFloor(blank(), box(2, 2, 5, 5)), box(4, 4, 6, 6)), 1), null);
  assert.deepEqual(stretch(box(2, 2, 3, 3), 'nw', [9, 1.2], 0.5), box(4.5, 1, 0.5, 4));
});

test('a room moved off open ground leaves open ground behind', () => {
  const field = drawFloor(fill(blank(), [0, 0], 'grass'), box(5, 5, 5, 5));
  const moved = moveRoom(field, roomAt(field, [6, 6]), 3, 0);
  sound(moved);
  assert.ok(moved.owner.flat().every(Boolean) && moved.ground[6][5] === 'grass');
});

test('the way in goes on an outside wall, and room numbers stay in their rooms', () => {
  const { state, room } = pair();
  const added = changeEntrance(state, line(20, 6, 'west'));
  assert.equal(changeEntrance(added, line(20, 6, 'west')).entrance, null);
  assert.equal(changeEntrance(added, line(17, 6, 'west')), added);
  assert.equal(drawFloor(added, box(20, 5, 4, 4)).entrance, null);
  assert.equal(moveNumber(state, room, [3, 6]), state);
  const numbered = moveNumber(state, room, [19, 9]);
  sound(eraseFloor(numbered, box(19, 9, 1, 1)));
});

test('a map comes back from its file as it was', () => {
  const { state, room } = pair();
  const full = changeEntrance(moveNumber(addThing(addThing(state, objectAt('chair', 17, 7)), { kind: 'label', text: '<b>"&\'', x: 3, y: 6 }), room, [19, 9]), line(20, 6, 'west'));
  const text = writeMap(full, { title: 'Test', look });
  const back = readMapText(text);
  assert.deepEqual([back.title, back.look], ['Test', look]);
  assert.deepEqual([back.state.owner, back.state.entrance, back.state.spaces, back.state.fittings], [full.owner, full.entrance, full.spaces, full.fittings]);
  assert.equal(toSvg(back.state, INK), toSvg(full, INK));
  assert.doesNotMatch(toSvg(full, INK), /<b>/);
});

test('the generator’s files open too, whatever kind of map they hold', () => {
  for (const environment of ['indoors', 'outdoors']) for (const origin of ['natural', 'construct']) for (let i = 0; i < 6; i++) {
    const { state } = readMapText(JSON.stringify(openMap({ seed: `t${i}`, width: 36, height: 26, rooms: 5, environment, origin }).save()));
    sound(state);
    if (environment === 'indoors' || origin === 'construct') assert.equal(layout(state).rooms.length, 5);
  }
});

test('a damaged file is refused, or opens as a sound map', () => {
  const { state } = pair();
  const full = addThing(addThing(changeEntrance(state, line(20, 6, 'west')), objectAt('pit', 4, 7)), { kind: 'label', text: 'Hall', x: 16, y: 6 });
  const good = JSON.parse(writeMap(drawFloor(full, box(20, 12, 5, 5), { shape: 'round' }), { title: 'Test', look }));
  const junk = [null, -1, 1.25, 'x', [], {}, 1e12, true, '__proto__', [null], [{}]];
  let refused = 0;
  const attempt = () => {
    try {
      sound(readMapText(JSON.stringify(good)).state);
    } catch (error) {
      if (!(error instanceof MapFileError)) throw error;
      refused++;
    }
  };
  const damage = (node) => {
    if (!node || typeof node !== 'object') return;
    for (const key of Object.keys(node).slice(0, Array.isArray(node) ? 4 : undefined)) {
      const was = node[key];
      for (const bad of junk) {
        node[key] = bad;
        attempt();
      }
      node[key] = was;
      damage(was);
    }
  };
  damage(good);
  assert.ok(refused > 500);
  for (const text of ['', 'null', '[]', '{}', '{"format":"rapid-map"}', '{"format":"rapid-map","version":3}']) assert.throws(() => readMapText(text), MapFileError);
});

test('players don’t see traps, labels or room numbers', () => {
  const { state } = pair();
  const full = addThing(addThing(addThing(state, objectAt('pit', 4, 7)), objectAt('table', 17, 7)), { kind: 'label', text: 'Hall', x: 16, y: 6 });
  const count = (svg, name) => svg.split(name).length - 1;
  assert.deepEqual(['data-id', 'data-room', 'Hall'].map((name) => count(toSvg(full, INK), name)), [3, 2, 1]);
  assert.deepEqual(['data-id', 'data-room', 'Hall'].map((name) => count(toSvg(full, { ...INK, forPlayers: true }), name)), [1, 0, 0]);
});

test('full-size sheets cover every square of floor once', () => {
  for (let i = 0; i < 12; i++) {
    const state = generated(`p${i}`, 10 + i * 4, 10 + i * 3);
    const sheets = sheetsOf(state);
    state.owner.forEach((row, y) => row.forEach((id, x) => {
      if (id) assert.equal(sheets.filter((sheet) => x + 1 >= sheet.x && x + 1 < sheet.x + sheet.width && y + 1 >= sheet.y && y + 1 < sheet.y + sheet.height).length, 1);
    }));
  }
  assert.deepEqual(sheetsOf(blank()), []);
  assert.match(printed(pair().state, { full: true, look })[0].svg, /width="(7|10)\.2in"/);
});
