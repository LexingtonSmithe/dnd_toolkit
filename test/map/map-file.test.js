import test from 'node:test';
import assert from 'node:assert/strict';
import { openMap, readMap } from '../../public/map/maps/map.js';
import { MapFileError } from '../../public/map/maps/map-file.js';
import { toSvg } from '../../public/map/maps/map-svg.js';
import { stream } from '../../public/map/maps/random.js';

const FUZZ = Number(process.env.FUZZ ?? 4); // how many maps of each kind to change at random
const kinds = [['indoors', 'construct'], ['indoors', 'natural'], ['outdoors', 'construct'], ['outdoors', 'natural']];
const base = { seed: 'file', width: 30, height: 20, rooms: 5, environment: 'indoors', origin: 'construct' };
const reopen = (opened) => readMap(JSON.stringify(opened.save()));
/** Everything about a map apart from how it was asked for. */
const content = ({ settings: { edits, rooms, ...settings }, ...map }) => ({ ...map, settings });

/** Random steps, mostly aimed at walls, closing off corners now and then to make voids. */
function randomSteps(params, count, next) {
  const roll = (n) => Math.floor(next() * n);
  const steps = [];
  while (steps.length < count) {
    const { editor, map } = openMap({ ...params, edits: steps.join('_') || undefined });
    const [x, y, kind] = [1 + roll(28), 1 + roll(18), next()];
    if (kind < 0.4) {
      const lines = [];
      for (let ly = 0; ly < 20; ly++) for (let lx = 0; lx < 30; lx++) for (const side of ['west', 'north']) if (editor.wallAt({ x: lx, y: ly, side })) lines.push(`m${lx}.${ly}.${side[0]}`);
      if (lines.length) steps.push(`${lines[roll(lines.length)]}.${roll(9) - 4}`);
    } else if (kind < 0.6) {
      const { x: rx, y: ry, width, height } = map.rooms[roll(map.rooms.length)];
      const [sx, sy] = [rx + roll(width), ry + roll(height)];
      steps.push(`l${sx}.${sy}.w`, `l${sx + 1}.${sy}.w`, `l${sx}.${sy}.n`, `l${sx}.${sy + 1}.n`);
    } else if (kind < 0.7) steps.push(`t${x}.${y}.${x}.${y}.e`);
    else if (kind < 0.8) steps.push(`c${x}.${y}`, ...[...map.stairs, ...map.slopes].slice(0, 1).map((thing) => `c${thing.x}.${thing.y}`));
    else if (kind < 0.9) steps.push(`l${x}.${y}.${'wn'[roll(2)]}`);
    else steps.push(`s${x}.${y}`);
  }
  return steps;
}

for (const [environment, origin] of kinds) {
  test(`saving and opening ${environment} ${origin} maps changes nothing, then or later`, () => {
    for (let i = 0; i < FUZZ; i++) {
      const next = stream(`file${i}`, 'edits');
      const params = { ...base, seed: `s${i}`, environment, origin };
      const steps = randomSteps(params, 24, next);
      for (const at of [0, 8, 16, steps.length]) {
        const [first, rest] = [steps.slice(0, at), steps.slice(at)];
        const file = reopen(openMap({ ...params, edits: first.join('_') || undefined }));
        const name = `${params.seed} ${at} ${steps.join('_')}`;
        // Opened as it is, and again after a save of what was opened
        const opened = openMap({ file });
        const same = openMap({ ...params, edits: first.join('_') || undefined });
        assert.deepEqual(content(opened.map), content(same.map), name);
        assert.deepEqual([opened.voids, opened.cutOff], at ? [same.voids, same.cutOff] : [0, 0], name);
        assert.equal(toSvg(opened.map), toSvg(same.map), name);
        assert.deepEqual(reopen(opened), file, name);
        // The changes that follow do the same as they would have without saving.
        for (let n = 1; n <= rest.length; n += 5) {
          const [then, straight] = [openMap({ file, edits: rest.slice(0, n).join('_') }), openMap({ ...params, edits: [...first, ...rest.slice(0, n)].join('_') })];
          assert.deepEqual(content(then.map), content(straight.map), `${name}: ${n}`);
          assert.equal(then.last, straight.last, name);
        }
      }
    }
  });
}

test('a file keeps how it is shaded, unless something else is asked for', () => {
  const file = reopen(openMap({ ...base, hatching: 2, shadow: 0 }));
  assert.deepEqual([openMap({ file }).map.settings.hatching, openMap({ file }).map.settings.shadow], [2, 0]);
  assert.equal(openMap({ file, hatching: 1 }).map.settings.hatching, 1);
});

test('a map in the first version of the format still opens', () => {
  // Written out by hand. If this has to change, so does VERSION, and old files need converting.
  const file = readMap(JSON.stringify({
    format: 'rapid-map', version: 1, seed: 'old', environment: 'indoors', origin: 'construct', width: 10, height: 10, hatching: 0.8, shadow: 0.9,
    entrance: { x: 0, y: 3, side: 'west' },
    rows: ['##########', '##########', '##....####', '...o..####', '##..>>####', '##########', '##########', '##########', '##########', '##########'],
    rooms: [
      { shape: 'square', x: 2, y: 2, width: 4, height: 3, label: { x: 3, y: 2 }, connects: [], squares: [[2, 2, 3], [2, 3, 4], [2, 4, 4]] },
      { shape: 'irregular', x: 5, y: 2, width: 1, height: 1, label: { x: 5, y: 2 }, connects: [], squares: [[5, 2, 1]], made: true, from: 0 },
    ],
    walls: ['5.2.west', '5.3.north'], doors: ['2.3.west'],
    stairs: [{ x: 4, y: 4, width: 2, height: 1, direction: 'east', leads: 'down', turned: true }], slopes: [], bridges: [], houses: [],
  }));
  const { map, voids } = openMap({ file });
  assert.deepEqual([map.rooms.length, voids, map.rows[2], map.doors, map.stairs[0].leads], [1, 1, '##...#####', [{ x: 2, y: 3, side: 'west' }], 'down']);
  assert.equal(openMap({ file, edits: 'l5.2.w' }).map.rooms.length, 2); // a door makes it a room
  assert.equal(openMap({ file, edits: 'c4.4' }).map.stairs.length, 0); // it was turned round before it was saved
});

test('files that can’t be used are refused', () => {
  const bad = (text, reason) => assert.throws(() => readMap(text), (error) => error instanceof MapFileError && reason.test(error.message), text.slice(0, 80));
  for (const text of ['', 'null', '[]', '"x"', '{}', '<svg>']) bad(text, /isn’t a map file/);
  const good = openMap({ ...base, edits: 't12.5.12.5.e' }).save();
  const change = (path, value) => {
    const copy = structuredClone(good);
    const keys = path.split('.');
    const last = keys.pop();
    keys.reduce((at, key) => at[key], copy)[last] = value;
    return JSON.stringify(copy);
  };
  assert.ok(readMap(JSON.stringify(good)));
  bad(change('version', 2), /newer version/);
  const solid = good.rows.map((row) => '#'.repeat(row.length));
  for (const [path, values] of Object.entries({
    version: [0, '1', null], seed: ['"><script>', '', 5, null], environment: ['space', '__proto__', ['indoors']], origin: [null], width: [9, 61, 30.5, '30'], height: [19],
    hatching: [-1, 4, '1', null], rows: [null, solid, good.rows.slice(1), good.rows.map((row) => `T${row.slice(1)}`), good.rows.map(() => 7)],
    entrance: [null, {}, { ...good.entrance, side: 'up' }, { x: 5, y: 5, side: 'west' }],
    rooms: [null, [null], {}], 'rooms.0.shape': ['cave', '<b>', undefined], 'rooms.0.x': [-1, 29.5, 'a'], 'rooms.0.width': [0, 99], 'rooms.0.label': [null, { x: 0, y: 0 }],
    'rooms.0.squares': [[], [[1, 1, 1e9]], [[0, 0, 1]], good.rooms[1].squares, null], 'rooms.0.connects': [[0], [99], ['1'], null], 'rooms.0.from': [99, 'a'],
    walls: [['1.2'], ['0.4.west'], ['99.1.west'], [5], null], doors: [good.walls.length ? good.walls : ['0.0.north']],
    stairs: [[], [null], [{ x: 1, y: 1, width: 1, height: 1, direction: 'east', leads: 'down' }]], slopes: [[{ x: 0, y: 0, width: 1, height: 1, direction: 'east' }]],
    houses: [[{ x: 0, y: 0, width: 1, height: 1 }]], bridges: [[{ x: 0, y: 0, width: 1, height: 1, direction: 'up' }], undefined],
  })) for (const value of values) bad(change(path, value), /damaged/);
  // Whatever else is in there is left out.
  assert.equal(readMap(change('extra', '<script>')).extra, undefined);
});
