// Outlines round groups of squares, for drawing. Measured in squares, not in units of the picture.

/** A number from 0 to 1 that is always the same for the same place. */
export function scatter(x, y, salt = 0) {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(salt + 11, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Goes round every edge of the squares that `inside` accepts, and returns each loop as a list of corners. */
export function outlines(width, height, inside) {
  const from = new Map(); // the lines leaving each corner, clockwise round the squares
  const add = (x, y, dx, dy) => {
    const key = `${x},${y}`;
    if (!from.has(key)) from.set(key, []);
    from.get(key).push([dx, dy]);
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!inside(x, y)) continue;
    if (!inside(x, y - 1)) add(x, y, 1, 0);
    if (!inside(x + 1, y)) add(x + 1, y, 0, 1);
    if (!inside(x, y + 1)) add(x + 1, y + 1, -1, 0);
    if (!inside(x - 1, y)) add(x, y + 1, 0, -1);
  }
  const loops = [];
  for (const [key, lines] of from) while (lines.length) {
    let [x, y] = key.split(',').map(Number);
    let [dx, dy] = lines.pop();
    const loop = [];
    for (;;) {
      loop.push([x, y]);
      x += dx;
      y += dy;
      const choices = from.get(`${x},${y}`);
      if (!choices?.length) break; // back at the start
      // Turning right first keeps squares that only touch at a corner apart.
      const wanted = [[-dy, dx], [dx, dy], [dy, -dx]];
      const [tx, ty] = wanted.find(([wx, wy]) => choices.some(([cx, cy]) => cx === wx && cy === wy));
      choices.splice(choices.findIndex(([cx, cy]) => cx === tx && cy === ty), 1);
      [dx, dy] = [tx, ty];
    }
    loops.push(loop);
  }
  return loops;
}

const round = (n) => Math.round(n * 10) / 10;

/** A loop as path data with straight sides. */
export const straight = (loop, scale) => `M${loop.map(([x, y]) => `${x * scale} ${y * scale}`).join('L')}z`;

/** A loop as path data that curves round its corners, each pushed a little out of place as if by hand. */
export function smooth(loop, scale, { wobble, width, height }) {
  const points = loop.map(([x, y]) => {
    const atEdge = x === 0 || y === 0 || x === width || y === height;
    const push = (salt) => (atEdge ? 0 : (scatter(x, y, salt) - 0.5) * 2 * wobble);
    return [(x + push(1)) * scale, (y + push(2)) * scale];
  });
  const half = ([ax, ay], [bx, by]) => `${round((ax + bx) / 2)} ${round((ay + by) / 2)}`;
  return `M${half(points.at(-1), points[0])}${points.map((point, i) => `Q${round(point[0])} ${round(point[1])} ${half(point, points[(i + 1) % points.length])}`).join('')}z`;
}
