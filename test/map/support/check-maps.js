// Each kind of map has a test file of its own, because Node runs files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKING, generateMap, maxRooms } from '../../../public/map/maps/map.js';
import { toSvg } from '../../../public/map/maps/map-svg.js';

export const checkMaps = (environment, origin) => test(`every ${environment} ${origin} map has the size and rooms asked for, and all of it can be reached`, () => {
  for (const [width, height] of [[10, 10], [13, 60], [30, 20], [31, 43], [60, 60]]) {
    const most = Math.min(20, maxRooms(width, height));
    for (const rooms of new Set([1, Math.ceil(most / 2), most])) for (let i = 0; i < 25; i++) {
      const map = generateMap({ seed: `m${i}`, width, height, rooms, environment, origin });
      const name = `${map.name} ${width}x${height}, ${rooms} rooms, seed m${i}`;
      assert.equal(map.rows.length, height, name);
      assert.ok(map.rows.every((row) => row.length === width), name);
      assert.deepEqual(map.rooms.map((r) => r.number), Array.from({ length: rooms }, (_, n) => n + 1), name);
      for (const tile of new Set(map.rows.join(''))) assert.ok(map.legend[tile], `${name}: ${tile}`);
      const open = (x, y) => map.rows[y]?.[x] !== undefined && !BLOCKING.includes(map.rows[y][x]);
      const walls = new Set(map.walls.map(({ x, y, side }) => `${x},${y},${side}`));
      const seen = new Set([`${map.entrance.x},${map.entrance.y}`]);
      assert.ok(open(map.entrance.x, map.entrance.y), name);
      for (const at of seen) {
        const [x, y] = at.split(',').map(Number);
        for (const [nx, ny, wall] of [[x - 1, y, `${x},${y},west`], [x + 1, y, `${x + 1},${y},west`], [x, y - 1, `${x},${y},north`], [x, y + 1, `${x},${y + 1},north`]]) {
          if (open(nx, ny) && !walls.has(wall)) seen.add(`${nx},${ny}`);
        }
      }
      assert.equal(seen.size, [...map.rows.join('')].filter((tile) => !BLOCKING.includes(tile)).length, `${name} is cut in two`);
      for (const { label } of map.rooms) assert.ok(open(label.x, label.y), name);
      for (const { x, y, side } of map.doors) assert.ok(!walls.has(`${x},${y},${side}`), `${name}: a door is walled up`);
      for (const reach of [{}, { hatching: 0, shadow: 0 }]) assert.doesNotMatch(toSvg({ ...map, settings: { ...map.settings, ...reach } }), /NaN|undefined/, name);
    }
  }
});
