import test from 'node:test';
import assert from 'node:assert/strict';
import { openMap } from '../../public/map/maps/map.js';
import { forPlayersOnly, toSvg } from '../../public/map/toolbox/draw.js';
import { addThing, at, blank, boxOfRoom, canEnter, changeEntrance, changeExit, changeOpening, changeThing, drawFloor, entranceLine, eraseFloor, fill, fits, generated, GROUNDS, layout, moveRoom, numbersOf, objectAt, objectOver, removeRoom, removeThing, resizeRoom, roomAt, SCREENS, SIZE, sizeFor, stretch } from '../../public/map/toolbox/floor.js';
import { isLink, MapFileError, readLink, readMapText, writeLink, writeMap } from '../../public/map/toolbox/map-file.js';
import { printed, sheetsOf } from '../../public/map/toolbox/paper.js';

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
  full = changeEntrance(addThing(full, objectAt('number', 19.5, 9.5)), line(20, 6, 'west'));
  assert.deepEqual(full.entrance, { x: 19, y: 6, side: 'east' });
  const moved = moveRoom(full, room, 2, 2);
  sound(moved);
  assert.deepEqual([moved.things.map(({ x }) => x), moved.entrance], [[19, 18, 21], { x: 21, y: 8, side: 'east' }]);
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

test('the way in goes on an outside wall', () => {
  const { state } = pair();
  const added = changeEntrance(state, line(20, 6, 'west'));
  assert.equal(changeEntrance(added, line(20, 6, 'west')).entrance, null);
  assert.equal(changeEntrance(added, line(17, 6, 'west')), added);
  assert.equal(drawFloor(added, box(20, 5, 4, 4)).entrance, null);
});

test('there can be exits as well as the entrance, and arrows anywhere', () => {
  const { state, room } = pair();
  const [east, north, west] = [line(20, 6, 'west'), line(16, 5, 'north'), line(2, 6, 'west')];
  const both = changeExit(changeExit(changeEntrance(state, west), east), north);
  sound(both);
  assert.deepEqual([both.entrance.side, both.exits], ['west', [{ x: 19, y: 6, side: 'east' }, { x: 16, y: 5, side: 'north' }]]);
  const svg = toSvg(both, INK);
  assert.deepEqual([svg.split('data-exit').length, svg.split('data-entrance').length], [3, 2]);
  assert.equal(changeExit(both, east).exits.length, 1, 'a second click takes it away');
  assert.deepEqual(changeExit(both, line(20, 8, 'west'), east).exits.map(({ y }) => y), [5, 8], 'one can be moved');
  const swapped = changeEntrance(both, east);
  assert.deepEqual([swapped.entrance.side, swapped.exits.length], ['east', 1]);
  assert.equal(changeExit(both, west).entrance, null);
  assert.equal(changeExit(both, line(17, 6, 'west')), both, 'not in the middle of a room');
  assert.deepEqual(moveRoom(both, room, 2, 1).exits, [{ x: 21, y: 7, side: 'east' }, { x: 18, y: 6, side: 'north' }]);
  assert.deepEqual(removeRoom(both, room).exits, []);

  const arrow = objectOver('arrow', [24.5, 12.5], [27.5, 12.6]);
  assert.deepEqual([arrow.turn, arrow.height], [3, 1]);
  const full = addThing(both, arrow); // on rock
  assert.equal(full.things.length, 1);
  sound(full);
  assert.equal(addThing(both, { ...arrow, x: 29 }), both, 'off the map');
  assert.equal(eraseFloor(full, box(24, 12, 5, 2)).things.length, 0);
  const text = writeMap(full, { look });
  const back = readMapText(text).state;
  assert.deepEqual([back.exits, back.things], [full.exits, full.things]);
  for (const exits of [[both.entrance], [{ x: 99, y: 1, side: 'west' }], 'no', [null]]) assert.throws(() => readMapText(JSON.stringify({ ...JSON.parse(text), exits })), MapFileError);
});

test('numbers go on any square, and count up in the order they were put down', () => {
  const { state, room } = pair();
  assert.equal(numbersOf(state).size, 0, 'rooms have none of their own');
  let full = state;
  for (const [x, y] of [[16.2, 6.9], [17.5, 6.5], [3.5, 6.5], [25.5, 15.5]]) full = addThing(full, objectAt('number', x, y)); // the last is on rock
  sound(full);
  assert.deepEqual([full.things[0].x, full.things[0].y], [16, 6]);
  const ids = full.things.map(({ id }) => id);
  assert.deepEqual([...numbersOf(full)], ids.map((id, i) => [id, i + 1]));
  assert.deepEqual([...numbersOf(removeThing(full, ids[1]))], [[ids[0], 1], [ids[2], 2], [ids[3], 3]], 'the later ones move down');
  assert.deepEqual([...numbersOf(changeThing(full, ids[0], { x: 5, y: 8 }))], [...numbersOf(full)], 'moving one changes nothing');
  assert.deepEqual([...numbersOf(removeRoom(full, room)).keys()], ids.slice(2), 'a room takes its numbers with it');
  assert.deepEqual([...numbersOf(eraseFloor(full, box(25, 15, 1, 1))).keys()], ids.slice(0, 3));
  assert.deepEqual(readMapText(writeMap(full, { look })).state.things, full.things.map((thing) => ({ ...thing, turn: 0 })));
  assert.equal(forPlayersOnly(full).things.length, 0);
  assert.deepEqual(['1', '2', '3', '4', '5'].map((n) => toSvg(full, INK).includes(`>${n}</text>`)), [true, true, true, true, false]);
  assert.doesNotMatch(toSvg(full, { ...INK, forPlayers: true }), /<text/);
});

test('files from when every room had a number of its own keep them, as markers', () => {
  const { state, room } = pair();
  const old = { ...JSON.parse(writeMap(addThing(state, objectAt('table', 4.5, 7.5)), { look })), version: 2 };
  old.spaces.find(({ id }) => id === room).label = { x: 19, y: 9 };
  const { state: opened } = readMapText(JSON.stringify(old));
  sound(opened);
  const numbers = opened.things.filter(({ kind }) => kind === 'number');
  assert.equal(numbers.length, 2);
  assert.notDeepEqual([numbers[0].x, numbers[0].y], [4, 7], 'not under the table in the middle');
  assert.deepEqual([numbers[1].x, numbers[1].y], [19, 9]);
  assert.deepEqual(readMapText(writeMap(opened, { look })).state.things, opened.things, 'and only get them once');
});

test('a map comes back from its file as it was', () => {
  const { state } = pair();
  const full = changeEntrance(addThing(addThing(addThing(state, objectAt('chair', 17, 7)), { kind: 'label', text: '<b>"&\'', x: 3, y: 6 }), objectAt('number', 19.5, 9.5)), line(20, 6, 'west'));
  const text = writeMap(full, { title: 'Test', look });
  const back = readMapText(text);
  assert.deepEqual([back.title, back.look], ['Test', look]);
  assert.deepEqual([back.state.owner, back.state.entrance, back.state.spaces, back.state.fittings], [full.owner, full.entrance, full.spaces, full.fittings]);
  assert.equal(toSvg(back.state, INK), toSvg(full, INK));
  assert.doesNotMatch(toSvg(full, INK), /<b>/);
});

test('every floor can be drawn and kept, in rooms and in the open', () => {
  for (const ground of GROUNDS) {
    const state = fill(drawFloor(fill(blank(), [0, 0], ground), box(5, 5, 5, 5), { ground }), [0, 0], ground);
    assert.ok(state.ground.flat().every((name) => name === ground), ground);
    assert.deepEqual(readMapText(writeMap(state, { look })).state.ground, state.ground, ground);
    assert.doesNotMatch(toSvg(state, INK), /NaN|undefined/, ground);
  }
  assert.match(toSvg(drawFloor(blank(), box(5, 5, 5, 5), { ground: 'roof' }), INK), /map-roof-rooms/);
});

test('the generator’s files open too, whatever kind of map they hold', () => {
  for (const environment of ['indoors', 'outdoors']) for (const origin of ['natural', 'construct']) for (let i = 0; i < 6; i++) {
    const { state } = readMapText(JSON.stringify(openMap({ seed: `t${i}`, width: 36, height: 26, rooms: 5, environment, origin }).save()));
    sound(state);
    assert.equal(numbersOf(state).size, 5);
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
  for (const text of ['', 'null', '[]', '{}', '{"format":"rapid-map"}', '{"format":"rapid-map","version":4}']) assert.throws(() => readMapText(text), MapFileError);
});

test('players don’t see traps, labels or numbers', () => {
  const { state } = pair();
  const full = addThing(addThing(addThing(state, objectAt('pit', 4, 7)), objectAt('table', 17, 7)), { kind: 'label', text: 'Hall', x: 16, y: 6 });
  const count = (svg, name) => svg.split(name).length - 1;
  assert.deepEqual(['data-id', 'Hall'].map((name) => count(toSvg(full, INK), name)), [3, 1]);
  assert.deepEqual(['data-id', 'Hall'].map((name) => count(toSvg(full, { ...INK, forPlayers: true }), name)), [1, 0]);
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

/** The pair of rooms, with the second only reached by a secret door. It has a label and a trap in it. */
function withSecret() {
  let { state, room, passage } = pair();
  state = changeOpening(state, [line(15, 7, 'west')], 'secret');
  state = changeEntrance(state, line(4, 5, 'north'));
  state = addThing(state, { kind: 'label', text: 'Vault', x: 17, y: 6 });
  state = addThing(state, objectAt('pit', 17.5, 8.5));
  return { state, room, passage };
}

test('players see nothing of a secret door, or of what is behind it', () => {
  const { state, room, passage } = withSecret();
  const theirs = forPlayersOnly(state);
  sound(theirs);
  assert.ok(theirs.spaces[passage] && !theirs.spaces[room]);
  assert.deepEqual(theirs.fittings.map(({ kind }) => kind), ['door']);
  assert.ok(theirs.owner.every((row) => row.every((id) => id !== room)));
  const text = writeMap(theirs, { look });
  for (const word of ['secret', 'Vault', 'pit', state.seed]) assert.ok(!text.includes(`"${word}"`), word);
  // The drawing gives nothing away either: it is the same as if the room had never been there.
  const never = changeOpening(eraseFloor(state, box(15, 5, 5, 5)), [line(15, 7, 'west')], 'secret');
  assert.equal(toSvg(state, { ...INK, forPlayers: true }), toSvg(never, { ...INK, forPlayers: true }));
  assert.match(toSvg(state, INK), />S<\/text>/);
  assert.deepEqual(sheetsOf(state, { forPlayers: true }), sheetsOf(never, { forPlayers: true }));
});

test('a room with another way in is not secret, and nor is one that can be seen into', () => {
  const { state, room } = withSecret();
  let round = drawFloor(drawFloor(drawFloor(state, box(4, 10, 1, 3)), box(4, 12, 14, 1)), box(17, 10, 1, 3));
  for (const x of [4, 17]) round = changeOpening(round, [line(x, 10, 'north')], 'door');
  assert.ok(forPlayersOnly(round).spaces[room]);
  assert.ok(!round.fittings.every(({ kind }) => kind !== 'secret') && forPlayersOnly(round).fittings.every(({ kind }) => kind !== 'secret'));
  assert.ok(forPlayersOnly(changeOpening(round, [line(17, 10, 'north')], 'window')).spaces[room]);
  assert.ok(!forPlayersOnly(changeOpening(round, [line(17, 10, 'north')], 'secret')).spaces[room]);
});

test('without a way in, players see the bigger side of a secret door', () => {
  let state = drawFloor(drawFloor(blank(), box(2, 2, 3, 3)), box(5, 2, 6, 6));
  state = changeOpening(state, [line(5, 3, 'west')], 'secret');
  assert.deepEqual([[3, 3], [7, 3]].map((square) => Boolean(roomAt(forPlayersOnly(state), square))), [false, true]);
});

test('every kind of map can be generated at any size', () => {
  for (const kind of ['dungeon', 'cave', 'town', 'forest']) for (const [width, height] of [[10, 10], [30, 20], [60, 25]]) for (const seed of ['a', 'b']) {
    const state = generated(seed, width, height, kind);
    assert.deepEqual([state.width, state.height], [width, height]);
    sound(state);
    assert.deepEqual(readMapText(writeMap(state, { look })).state.owner, state.owner);
  }
});

test('a new town has roofs on the buildings without a door, and nowhere else', () => {
  let roofs = 0;
  for (const kind of ['dungeon', 'cave', 'town', 'forest']) for (const [width, height] of [[10, 10], [33, 18], [40, 30]]) for (let seed = 0; seed < 4; seed++) {
    const state = generated(`r${seed}`, width, height, kind);
    const entered = new Set([...state.doors].flatMap((key) => {
      const [x, y, side] = key.split(',');
      return [[+x, +y], side === 'west' ? [x - 1, +y] : [+x, y - 1]].map((square) => at(state, square));
    }));
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const id = at(state, [x, y]);
      const isShut = kind === 'town' && id > 0 && !state.spaces[id].open && !entered.has(id);
      assert.equal(state.ground[y][x] === 'roof', isShut, `${kind} r${seed}, ${width} by ${height}, at ${x},${y}`);
      roofs += isShut;
    }
  }
  assert.ok(roofs > 0);
});

test('a link holds the whole map', async () => {
  const text = writeMap(withSecret().state, { title: 'Crypte oubliée 🗝️', look });
  const link = await writeLink(text);
  assert.match(link, /^#map=[\w-]+$/);
  assert.ok(isLink(link) && !isLink('#rooms') && !isLink(''));
  assert.equal(await readLink(link), text);
});

test('a damaged link is refused', async () => {
  const link = await writeLink(writeMap(pair().state, { look }));
  const huge = await writeLink('0'.repeat(5_000_000)); // small until it is unpacked
  assert.ok(huge.length < 10_000);
  for (const bad of ['#map=', '#map=!!', '#map=abc', link.slice(0, -40), `${link}<script>`, huge]) await assert.rejects(async () => readMapText(await readLink(bad)), MapFileError, bad.slice(0, 20));
});

test('a new map can be made to the shape of a window', () => {
  for (const shape of [0.9, 1.2, 1.5, 1.85, 2.4]) {
    const { width, height } = sizeFor(shape);
    assert.ok(Math.abs((width + 0.6) / (height + 0.6) / shape - 1) < 0.04, `${shape}: ${width} by ${height}`);
    assert.ok(Math.abs(width * height - 600) < 60, `${shape}: ${width * height} squares`);
  }
  for (const shape of [0.05, 40]) for (const size of Object.values(sizeFor(shape))) assert.ok(size >= SIZE.least && size <= SIZE.most);
});

test('a screen size gives the one-inch squares that fit it', () => {
  const at32 = SCREENS.find(({ inches }) => inches === 32);
  assert.deepEqual([at32.width, at32.height], [28, 16]);
  for (const { width, height } of SCREENS) assert.ok(Math.min(width, height) >= SIZE.least && Math.max(width, height) <= SIZE.most);
});

test('the walls of a passage meet the curve of a round room without a step', () => {
  // The top of the room is the top of the passage, which starts inside the box round the room, with a door.
  const room = drawFloor(blank(), box(2, 2, 9, 9), { shape: 'round' });
  const state = changeOpening(drawFloor(room, box(8, 2, 10, 1)), [line(8, 2, 'west')], 'door');
  const svg = toSvg(state, INK);
  assert.ok(svg.includes('M130 40h40v20h-40z'), 'the passage carries on to the top of the curve, at 6.5 squares');
  assert.ok(svg.includes('M160 61.1L180 61.1'), 'the wall under it is in line with the outside of the passage');
  assert.ok(!svg.includes('M160 60L180 60'));
});

test('a wall beside a door into a round room is not left hanging in the room', () => {
  // One row down, the curve is just past the door, and the room is wider again two rows further on.
  const room = drawFloor(blank(), box(2, 2, 9, 9), { shape: 'round' });
  const svg = toSvg(changeOpening(drawFloor(room, box(10, 3, 8, 1)), [line(10, 3, 'west')], 'door'), INK);
  const walls = [...svg.matchAll(/stroke-width="2\.2"[^>]* d="([^"]*)"/g)].map(([, d]) => d).join('');
  assert.ok(!walls.includes('M200 80v20'), 'nothing hangs below the door');
  assert.ok(walls.includes('M200 81.1h20'), 'the side of the passage carries on to the door');
});
