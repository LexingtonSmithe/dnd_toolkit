import test from 'node:test';
import assert from 'node:assert/strict';
import { openMap } from '../../public/map/maps/map.js';
import { mapKey, toSvg } from '../../public/map/maps/map-svg.js';
import { ParamError, parseMap } from '../../public/map/maps/params.js';
import { stream } from '../../public/map/maps/random.js';

const FUZZ = Number(process.env.FUZZ ?? 6); // how many maps of each kind to change at random
const base = { seed: 'edit', width: 30, height: 20, rooms: 5, environment: 'indoors', origin: 'construct' };
const open = (edits, more) => openMap({ ...base, ...more, edits });
const nameOf = ({ x, y, side }) => `${x},${y},${side}`;
const count = (map, tile) => map.rows.join('').split(tile).length - 1;

/** A square room on some map, with a side that can be pushed out by `space` squares of rock. */
function roomWithSpace(space) {
  for (let i = 0; i < 200; i++) {
    const seed = `r${i}`;
    const { map } = open(undefined, { seed });
    for (const room of map.rooms) {
      if (room.shape !== 'square' || room.height < 4 || room.width < 4) continue;
      const right = room.x + room.width;
      const clear = right + space < map.settings.width - 1
        && map.rows.slice(room.y - 1, room.y + room.height + 1).every((row) => /^#+$/.test(row.slice(right, right + space + 1)));
      if (clear) return { seed, room, map };
    }
  }
  throw new Error('No such room.');
}

test('dragging a wall takes the walls that join it along', () => {
  const { seed, room } = roomWithSpace(2);
  const line = `${room.x + room.width}.${room.y + 1}.w`;
  const { map, last } = open(`m${line}.2`, { seed });
  assert.equal(last, 2);
  const after = map.rooms[room.number - 1];
  assert.deepEqual([after.x, after.y, after.width, after.height, after.shape], [room.x, room.y, room.width + 2, room.height, 'square']);
  // The other way makes it smaller, and never closes it up.
  const small = open(`m${line}.-60`, { seed });
  assert.equal(small.last, 1 - room.width);
  assert.equal(small.map.rooms[room.number - 1].width, 1);
});

test('a wall stops one square from the edge of the map', () => {
  for (const environment of ['indoors', 'outdoors']) for (const origin of ['natural', 'construct']) for (let i = 0; i < 6; i++) {
    const { map, editor } = open(undefined, { seed: `e${i}`, environment, origin });
    const steps = [];
    for (let y = 0; y < 20; y++) for (let x = 0; x < 30; x++) for (const side of ['west', 'north']) {
      if (editor.wallAt({ x, y, side })) steps.push(...[60, -60].map((by) => `m${x}.${y}.${side[0]}.${by}`));
    }
    // Stairs at the way in can be cut off, which leaves an opening.
    const edge = (m) => [m.rows[0], m.rows.at(-1), m.rows.map((row) => row[0] + row.at(-1)).join('')].join('|').replaceAll('>', '.');
    for (const step of steps.filter((_, n) => n % 9 === 0)) assert.equal(edge(open(step, { seed: `e${i}`, environment, origin }).map), edge(map), step);
  }
});

test('passages stay joined to a room that gets smaller', () => {
  let checked = 0;
  for (let i = 0; i < 40; i++) {
    const { map, editor } = open(undefined, { seed: `j${i}` });
    for (const room of map.rooms) for (const [x, y, side, by] of [[room.x + room.width, room.y + Math.floor(room.height / 2), 'west', -2], [room.x + Math.floor(room.width / 2), room.y, 'north', 2]]) {
      if (editor.wallAt({ x, y, side })?.anchor?.number !== room.number) continue;
      const { map: after } = open(`m${x}.${y}.${side[0]}.${by}`, { seed: `j${i}` });
      for (const n of room.connects) assert.ok(after.rooms[room.number - 1].connects.includes(n), `j${i} room ${room.number}`);
      checked++;
    }
  }
  assert.ok(checked > 50);
});

test('objects left outside a room are deleted', () => {
  for (let i = 0; ; i++) {
    const seed = `p${i}`;
    const { map } = open(undefined, { seed });
    const room = map.rooms.find((r) => r.shape === 'square' && map.rows[r.y + 1][r.x + r.width - 2] === 'o');
    if (!room) continue;
    const { map: after } = open(`m${room.x + room.width}.${room.y + 1}.w.-3`, { seed });
    assert.ok(count(after, 'o') < count(map, 'o'));
    for (const { x, y } of after.stairs) assert.equal(after.rows[y][x], '>');
    break;
  }
});

test('a square goes from empty to pillar to boulder and back', () => {
  const { seed, room } = roomWithSpace(1);
  const step = `s${room.x}.${room.y}`;
  const tile = (edits) => open(edits, { seed }).map.rows[room.y][room.x];
  assert.deepEqual([undefined, step, `${step}_${step}`, `${step}_${step}_${step}`].map(tile), ['.', 'o', '*', '.']);
  const { map } = open(`${step}_${step}`, { seed });
  assert.equal(map.legend['*'], 'Boulder');
  assert.ok(mapKey(map).some(({ name }) => name === 'Boulder'));
  // Solid rock can't have anything on it.
  assert.equal(open('s0.0', { seed }).last, false);
});

test('a line goes from nothing to wall to door and back', () => {
  const { seed, room } = roomWithSpace(1);
  const step = `l${room.x + 1}.${room.y}.w`;
  const line = `${room.x + 1},${room.y},west`;
  const state = (times) => {
    const { map } = open(Array(times).fill(step).join('_') || undefined, { seed });
    return map.walls.some((w) => nameOf(w) === line) ? 'wall' : map.doors.some((d) => nameOf(d) === line) ? 'door' : 'none';
  };
  assert.deepEqual([0, 1, 2, 3].map(state), ['none', 'wall', 'door', 'none']);
});

/** The steps that draw walls round a box. */
const boxed = (x, y, w, h) => [
  ...Array.from({ length: w }, (_, i) => [`l${x + i}.${y}.n`, `l${x + i}.${y + h}.n`]),
  ...Array.from({ length: h }, (_, i) => [`l${x}.${y + i}.w`, `l${x + w}.${y + i}.w`]),
].flat();

test('closing a space off makes a new room, indoors or outdoors', () => {
  // In solid rock
  let found;
  for (let i = 0; !found; i++) {
    const { map } = open(undefined, { seed: `n${i}` });
    for (let y = 1; y < 15 && !found; y++) for (let x = 1; x < 25; x++) {
      if (map.rows.slice(y - 1, y + 4).every((row) => /^#+$/.test(row.slice(x - 1, x + 4)))) { found = { seed: `n${i}`, x, y }; break; }
    }
  }
  const { seed, x, y } = found;
  const steps = boxed(x, y, 3, 3);
  assert.equal(open(steps.slice(0, -1).join('_'), { seed }).map.rooms.length, 5);
  const carved = open(steps.join('_'), { seed }).map;
  assert.deepEqual([carved.rooms.length, carved.rooms[5].shape, carved.rooms[5].squares], [6, 'square', 9]);
  assert.equal(carved.rows[y + 1][x + 1], '.');

  // Part of a room
  const { seed: other, room } = roomWithSpace(1);
  const across = Array.from({ length: room.height }, (_, i) => `l${room.x + 1}.${room.y + i}.w`);
  assert.ok(open(across.join('_'), { seed: other }).map.rooms.length >= 5);
  const split = open([...across, across[0]].join('_'), { seed: other }).map; // with a door
  assert.equal(split.rooms.length, 6);
  // Taking a wall away again joins them up.
  assert.equal(open([...across, across[0], across[0]].join('_'), { seed: other }).map.rooms.length, 5);

  // In the open
  for (let i = 0, done = false; !done; i++) {
    const town = { seed: `t${i}`, environment: 'outdoors', origin: 'construct' };
    const { map } = open(undefined, town);
    for (let ty = 1; ty < 16 && !done; ty++) for (let tx = 1; tx < 26; tx++) {
      if (!map.rows.slice(ty, ty + 2).every((row) => /^[.T:]+$/.test(row.slice(tx, tx + 2)))) continue;
      if (map.walls.some((w) => w.x >= tx && w.x <= tx + 2 && w.y >= ty && w.y <= ty + 2)) continue;
      const steps = boxed(tx, ty, 2, 2);
      assert.equal(open(steps.join('_'), town).map.rooms.length, 5);
      const built = open([...steps, steps[0]].join('_'), town).map;
      assert.equal(built.rooms.length, 6);
      assert.equal(built.rows[ty].slice(tx, tx + 2), '__');
      done = true;
      break;
    }
  }
});

test('no wall is left where a room has grown over a passage', () => {
  // What used to go wrong, then any others
  const cases = [['z139', 'm11.10.n.2_m3.15.w.-1_m7.12.n.-3_m12.14.w.4_m4.4.n.1_m5.6.n.-2_m16.9.n.4_m6.7.w.-2'], ['z216', 'm10.7.w.2_m11.1.n.4_m14.14.w.2_m12.8.w.-3'], ['z108', 'm12.3.w.4_m14.6.w.-3_m12.14.w.3_m19.5.w.-3_m10.6.n.2']];
  for (let i = 0; i < 30; i++) {
    const next = stream(`grow${i}`, 'edits');
    const steps = [];
    for (let n = 0; n < 6; n++) {
      const { editor } = open(steps.join('_') || undefined, { seed: `z${i}` });
      const lines = [];
      for (let y = 0; y < 20; y++) for (let x = 0; x < 30; x++) for (const side of ['west', 'north']) if (editor.wallAt({ x, y, side })) lines.push(`m${x}.${y}.${side[0]}`);
      steps.push(`${lines[Math.floor(next() * lines.length)]}.${Math.floor(next() * 9) - 4}`);
    }
    cases.push([`z${i}`, steps.join('_')]);
  }
  for (const [seed, edits] of cases) {
    const { map, editor } = open(edits, { seed });
    const lines = new Set([...map.walls, ...map.doors].map(nameOf));
    const { spaceAt } = editor;
    for (let y = 1; y < 19; y++) for (let x = 1; x < 29; x++) {
      if (spaceAt(x, y) !== 0) continue;
      const rooms = [[x - 1, y, `${x},${y},west`], [x + 1, y, `${x + 1},${y},west`], [x, y - 1, `${x},${y},north`], [x, y + 1, `${x},${y + 1},north`]]
        .filter(([, , line]) => !lines.has(line)).map(([sx, sy]) => spaceAt(sx, sy)).filter((space) => typeof space === 'object' && space.shape !== 'round');
      assert.equal(new Set(rooms).size, rooms.length, `${seed} ${edits}: ${x},${y}`);
    }
    // Every room is still in one piece.
    for (const room of map.rooms) {
      const space = spaceAt(room.label.x, room.label.y);
      const seen = new Set([`${room.label.x},${room.label.y}`]);
      for (const key of seen) {
        const [x, y] = key.split(',').map(Number);
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (spaceAt(nx, ny) === space) seen.add(`${nx},${ny}`);
      }
      assert.equal(seen.size, map.rows.flatMap((row, y) => [...row].filter((_, x) => spaceAt(x, y) === space)).length, `${seed} ${edits}: room ${room.number}`);
    }
    // A wall never has the same room on both sides unless it was drawn there.
    for (const { x, y, side } of map.walls) assert.notEqual(spaceAt(x, y), side === 'west' ? spaceAt(x - 1, y) : spaceAt(x, y - 1), `${seed} ${edits}`);
  }
});

test('it knows when a wall cuts off some of the rooms', () => {
  for (let i = 0; i < 20; i++) {
    const { map } = open(undefined, { seed: `w${i}` });
    // The first room's own way in is shut, so nothing can be reached.
    const { x, y } = map.entrance;
    const way = { west: [x + 1, y, 'w'], east: [x, y, 'w'], north: [x, y + 1, 'n'], south: [x, y, 'n'] }[map.entrance.side];
    if (map.rows[y][x] === '>' || map.doors.some((d) => d.x === way[0] && d.y === way[1] && d.side[0] === way[2])) continue;
    const step = `l${way.join('.')}`;
    assert.equal(open(step, { seed: `w${i}` }).cutOff, 5);
    assert.equal(open(`${step}_${step}`, { seed: `w${i}` }).cutOff, 0);
    return;
  }
  assert.fail('No such map.');
});

test('a void against the outside of a room is only rock', () => {
  const { seed, room } = roomWithSpace(1);
  // Closes off the right-hand column, apart from its two ends.
  const x = room.x + room.width - 1;
  const [top, tall] = [room.y + 1, room.height - 2];
  const steps = [`l${x}.${top}.n`, `l${x}.${top + tall}.n`, ...Array.from({ length: tall }, (_, i) => `l${x}.${top + i}.w`)];
  const { map, editor, voids } = open(steps.join('_'), { seed });
  assert.equal(voids, 1);
  for (let i = 0; i < tall; i++) {
    assert.equal(map.rows[top + i][x], '#');
    assert.equal(editor.wallAt({ x: x + 1, y: top + i, side: 'west' }), null); // the old outside wall
    assert.equal(editor.wallAt({ x, y: top + i, side: 'west' }).lines.length, tall);
  }
  // The room can take the space back, or push further in and still have a door added.
  const wall = `m${x}.${top}.w`;
  const back = open([...steps, `${wall}.1`].join('_'), { seed });
  assert.deepEqual([back.last, back.voids, back.map.rooms[room.number - 1].squares, back.map.walls.length], [1, 0, room.width * room.height, open(undefined, { seed }).map.walls.length]);
  const further = open([...steps, `${wall}.-1`, `l${x - 1}.${top}.w`].join('_'), { seed });
  assert.deepEqual([further.map.rooms.length, further.map.rooms[5].squares], [6, tall * 2]);
});

test('a number can move to any free square of its room', () => {
  const { seed, room, map } = roomWithSpace(1);
  const { x, y } = room.label;
  const moved = open(`n${x}.${y}.${room.x}.${room.y}`, { seed }).map;
  assert.deepEqual(moved.rooms[room.number - 1].label, { x: room.x, y: room.y });
  assert.deepEqual(moved.rows, map.rows);
  // Not out of the room, onto a pillar, or from a square with no number.
  for (const edits of [`n${x}.${y}.${room.x - 1}.${room.y}`, `s${room.x}.${room.y}_n${x}.${y}.${room.x}.${room.y}`, `n0.0.${room.x}.${room.y}`]) {
    const { map: same, last } = open(edits, { seed });
    assert.equal(last, false);
    assert.deepEqual(same.rooms[room.number - 1].label, room.label);
  }
  // It stays where it was put when a wall moves, unless its square goes.
  const wall = `m${room.x + room.width}.${room.y + 1}.w`;
  const right = `n${x}.${y}.${room.x + room.width - 1}.${room.y}`;
  assert.deepEqual(open(`${right}_${wall}.1`, { seed }).map.rooms[room.number - 1].label, { x: room.x + room.width - 1, y: room.y });
  assert.ok(open(`${right}_${wall}.-1`, { seed }).map.rooms[room.number - 1].label.x < room.x + room.width - 1);
});

test('a closed space is a void until it has a door', () => {
  let around = false; // whether one was drawn round the number of its room
  for (let i = 0, checked = 0; checked < 25; i++) {
    const seed = `v${i}`;
    const { map } = open(undefined, { seed });
    for (const room of map.rooms) {
      if (room.width < 5 || room.height < 5) continue;
      const [x, y] = [room.label.x - 1, room.label.y - 1];
      if (map.rows.slice(y - 1, y + 3).some((row) => /[#>]/.test(row.slice(x - 1, x + 3)))) continue;
      const steps = boxed(x, y, 2, 2);
      const shut = open(steps.join('_'), { seed });
      assert.deepEqual([shut.map.rooms.length, shut.voids], [5, 1], seed);
      assert.deepEqual(shut.map.rows.slice(y, y + 2).map((row) => row.slice(x, x + 2)), ['##', '##']);
      assert.equal(shut.map.rooms[room.number - 1].shape, room.shape);
      assert.match(toSvg(shut.map), /<use /);
      assert.equal(shut.editor.canPlace(x, y), false);
      const { label } = shut.map.rooms[room.number - 1];
      assert.ok(label.x < x || label.x > x + 1 || label.y < y || label.y > y + 1);
      around = true;
      const door = open([...steps, steps[0]].join('_'), { seed });
      assert.deepEqual([door.map.rooms.length, door.voids, door.map.rooms[5].squares], [6, 0, 4]);
      assert.deepEqual(door.map.rooms[5].connects, [room.number]);
      assert.doesNotMatch(toSvg(door.map), /<use /);
      checked++;
    }
  }
  assert.ok(around);
});

/** Stairs or a slope somewhere they fit, or a change to one. */
function layStep(editor, roll) {
  const [spots, flights] = [[], []];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 30; x++) {
    if (editor.flightAt(x, y)) flights.push(`c${x}.${y}`);
    for (const [width, height] of [[1, 1], [2, 1], [1, 2], [3, 2]]) if (editor.canLay({ x, y, width, height })) spots.push(`${'tg'[roll(2)]}${x}.${y}.${x + width - 1}.${y + height - 1}.${'nesw'[roll(4)]}`);
  }
  const from = flights.length && roll(2) ? flights : spots;
  return from[roll(from.length)] ?? 'c1.1';
}

test('stairs and slopes can be laid, turned round and removed', () => {
  for (const [letter, list, tile] of [['t', 'stairs', '>'], ['g', 'slopes', '/']]) for (const origin of ['construct', 'natural']) {
    const { map: before, editor } = open(undefined, { seed: 'lay', origin });
    const spots = before.rows.flatMap((row, y) => [...row].map((_, x) => ({ x, y, width: 3, height: 2 }))).filter(editor.canLay);
    // Where a room's number is, if there is such a place, as it has to move out of the way.
    const covers = ({ x, y }) => before.rooms.some(({ label }) => label.x >= x && label.x < x + 3 && label.y >= y && label.y < y + 2);
    const { x, y } = spots.find(covers);
    const step = `${letter}${x}.${y}.${x + 2}.${y + 1}.e`;
    const laid = (...more) => open([step, ...more].join('_'), { seed: 'lay', origin }).map;
    const find = (map) => map[list].find((thing) => thing.x === x && thing.y === y);
    const map = laid();
    assert.deepEqual(find(map), { x, y, width: 3, height: 2, direction: 'east', ...(letter === 't' && { leads: 'down' }) });
    assert.equal(count(map, tile), count(before, tile) + 6);
    assert.ok(map.legend[tile]);
    assert.ok(mapKey(map).some(({ name }) => name.startsWith(`${map.legend[tile]} down`)));
    for (const { label } of map.rooms) assert.ok(!'>/'.includes(map.rows[label.y][label.x]));
    const turned = find(laid(`c${x + 1}.${y}`));
    if (letter === 't') assert.equal(turned.leads, 'up');
    else assert.equal(turned.direction, 'west');
    assert.deepEqual(laid(`c${x}.${y}`, `c${x + 2}.${y + 1}`).rows, before.rows);
    // Nothing can be laid over it, and no wall can go through it.
    assert.deepEqual(laid(step).rows, map.rows);
    assert.deepEqual(laid(`l${x + 1}.${y}.w`), { ...map, settings: { ...map.settings, edits: `${step}_l${x + 1}.${y}.w` } });
  }
  // Outdoors, and in rock, the step does nothing.
  assert.equal(open('t5.5.6.5.e', { environment: 'outdoors' }).last, false);
  assert.equal(open('t0.0.1.0.e').last, false);
});

test('stairs stay off the curved walls of a room', () => {
  for (const shape of ['round', 'rounded']) {
    let room, seed;
    for (let i = 0; !room; i++) room = open(undefined, { seed: seed = `v${i}` }).map.rooms.find((r) => r.shape === shape);
    const { editor } = open(undefined, { seed });
    const [x, y] = shape === 'round' ? [room.x, room.y + Math.ceil(room.height / 4) - 1] : [room.x, room.y];
    assert.equal(editor.canLay({ x, y, width: 1, height: 1 }), false, `${seed} ${shape}`);
  }
});

test('steps from a link are checked', () => {
  assert.equal(parseMap({ edits: 'm4.5.w.-3_l4.5.n_s4.5_n4.5.7.8_t4.5.6.5.e_g1.2.1.2.n_c4.5' }).edits, 'm4.5.w.-3_l4.5.n_s4.5_n4.5.7.8_t4.5.6.5.e_g1.2.1.2.n_c4.5');
  for (const edits of ['x1.2', 'm4.5.w', 'n4.5.7', 's4', 't4.5.6.5', 'g4.5.6.5.x', 'c4', 's1.2_', '<svg>', 's1.2_'.repeat(2000)]) assert.throws(() => parseMap({ edits }), ParamError, edits);
});

for (const [environment, origin] of [['indoors', 'construct'], ['indoors', 'natural'], ['outdoors', 'construct'], ['outdoors', 'natural']]) {
  test(`any changes leave a sound ${environment} ${origin} map`, () => {
    for (let i = 0; i < FUZZ; i++) {
      const next = stream(`fuzz${i}`, 'edits');
      const roll = (n) => Math.floor(next() * n);
      const more = { seed: `f${i}`, environment, origin, rooms: 1 + roll(8) };
      const steps = [];
      const start = openMap({ ...base, ...more });
      let before = start.map;
      for (let n = 0; n < 25; n++) {
        // Mostly aimed at walls, as most of a map isn't one.
        const { editor } = openMap({ ...base, ...more, edits: steps.join('_') || undefined });
        const lines = [];
        for (let y = 0; y < 20; y++) for (let x = 0; x < 30; x++) for (const side of ['west', 'north']) if (editor.wallAt({ x, y, side })) lines.push({ x, y, side });
        const { x, y, side } = lines[roll(lines.length)] ?? { x: 5, y: 5, side: 'west' };
        const { loose } = editor.wallAt({ x, y, side }) ?? {};
        const kind = next();
        steps.push(kind < 0.6 ? `m${x}.${y}.${side[0]}.${roll(13) - 6}` : kind < 0.85 ? `l${roll(30)}.${roll(20)}.${'wn'[roll(2)]}` : kind < 0.9 ? `s${roll(30)}.${roll(20)}` : layStep(editor, roll));
        const edits = steps.join('_');
        const { map } = openMap({ ...base, ...more, edits });
        const name = `${more.seed} rooms=${more.rooms} ${edits}`;
        const at = (sx, sy) => map.rows[sy]?.[sx];
        assert.ok(map.rows.length === 20 && map.rows.every((row) => row.length === 30), name);
        for (const tile of new Set(map.rows.join(''))) assert.ok(map.legend[tile], name);
        const walls = new Set(map.walls.map(nameOf));
        for (const door of map.doors) {
          const pair = [at(door.x, door.y), door.side === 'west' ? at(door.x - 1, door.y) : at(door.x, door.y - 1)];
          assert.ok(!walls.has(nameOf(door)) && pair.every((tile) => tile && !'#H'.includes(tile)), `${name}: door ${nameOf(door)}`);
        }
        for (const [list, tile] of [[map.stairs, '>'], [map.slopes, '/'], [map.houses, 'H']]) {
          const covered = list.reduce((sum, thing) => sum + thing.width * thing.height, 0);
          assert.equal(count(map, tile), covered, `${name}: ${tile}`);
        }
        assert.deepEqual(map.rooms.map((r) => r.number), map.rooms.map((_, r) => r + 1), name);
        for (const { label } of map.rooms) assert.ok(at(label.x, label.y) && !'#H'.includes(at(label.x, label.y)), name);
        // Moving a wall never cuts off anywhere indoors that could be reached before.
        const reached = (m) => {
          const lineSet = new Set(m.walls.map(nameOf));
          const seen = new Set([`${m.entrance.x},${m.entrance.y}`]);
          for (const key of seen) {
            const [sx, sy] = key.split(',').map(Number);
            for (const [nx, ny, wall] of [[sx - 1, sy, `${sx},${sy},west`], [sx + 1, sy, `${sx + 1},${sy},west`], [sx, sy - 1, `${sx},${sy},north`], [sx, sy + 1, `${sx},${sy + 1},north`]]) {
              if (m.rows[ny]?.[nx] && m.rows[ny][nx] !== '#' && !lineSet.has(wall)) seen.add(`${nx},${ny}`);
            }
          }
          return seen;
        };
        if (environment === 'indoors' && steps.at(-1)[0] === 'm' && !loose) {
          const now = reached(map);
          for (const key of reached(before)) {
            const [sx, sy] = key.split(',').map(Number);
            assert.ok(now.has(key) || at(sx, sy) === '#', `${name}: ${key} cut off`);
          }
        }
        before = map;
      }
      assert.doesNotMatch(toSvg({ ...before, settings: { ...before.settings, hatching: 0 } }), /NaN|undefined|Infinity/);
    }
  });
}
