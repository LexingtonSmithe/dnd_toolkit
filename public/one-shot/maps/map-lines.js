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

/** How round the corners of a round room are. One that isn't square has straight sides between its rounded ends. */
export const roundness = ({ width, height }) => Math.min(width, height) / 2;

/** Whether the middle of a square is inside the curve of a round room. */
export function inRound(room, x, y) {
  const r = roundness(room);
  const off = (at, start, size) => Math.max(0, Math.abs(at + 0.5 - start - size / 2) - (size / 2 - r));
  return Math.hypot(off(x, room.x, room.width), off(y, room.y, room.height)) <= r - 0.1;
}

// ---------- Hatching ----------

const PATCH = 0.52; // about how far apart patches of hatching are, in squares

/**
 * Crosshatching in the solid part of a map, close to the walls, as [x1, y1, x2, y2] strokes. It is a patchwork:
 * each patch has a few parallel strokes, set at an angle to those next to it, and they stop where the next patch starts.
 * Only what is within `reach` squares of the walls is worked out, or all of it if that is Infinity.
 */
export function hatching(width, height, isOpen, reach) {
  if (reach <= 0) return [];
  const everywhere = reach === Infinity;
  const look = everywhere ? 0 : Math.ceil(reach + PATCH * 1.5);
  const [columns, rows] = [Math.ceil(width / PATCH), Math.ceil(height / PATCH)];
  const patches = new Map();
  const patchAt = (i, j) => {
    const key = `${i},${j}`;
    if (!patches.has(key)) patches.set(key, { x: (i + 0.15 + scatter(i, j, 90) * 0.7) * PATCH, y: (j + 0.15 + scatter(i, j, 91) * 0.7) * PATCH });
    return patches.get(key);
  };
  const toOpen = (px, py) => {
    let nearest = Infinity;
    const [sx, sy] = [Math.floor(px), Math.floor(py)];
    for (let y = sy - look; y <= sy + look; y++) for (let x = sx - look; x <= sx + look; x++) {
      if (isOpen(x, y)) nearest = Math.min(nearest, Math.hypot(Math.max(x - px, 0, px - x - 1), Math.max(y - py, 0, py - y - 1)));
    }
    return nearest;
  };
  const strokes = [];
  for (let j = -1; j <= rows; j++) for (let i = -1; i <= columns; i++) {
    const patch = patchAt(i, j);
    // Goes a patch further than it needs to, as whoever draws it trims the edge.
    if (!everywhere && toOpen(patch.x, patch.y) > reach + PATCH * 1.5) continue;
    const [sx, sy] = [Math.floor(patch.x), Math.floor(patch.y)];
    if ([-1, 0, 1].every((down) => [-1, 0, 1].every((across) => isOpen(sx + across, sy + down)))) continue; // hidden under a floor
    // Takes the angle that is least like those already drawn beside it.
    const beside = [[-1, 0], [-1, -1], [0, -1], [1, -1]].map(([di, dj]) => patches.get(`${i + di},${j + dj}`)?.angle).filter((angle) => angle !== undefined);
    const unlike = (angle) => Math.min(Math.PI, ...beside.map((other) => Math.abs(Math.sin(angle - other))));
    patch.angle = [0, 1, 2, 3, 4].map((n) => scatter(i, j, 93 + n) * Math.PI).reduce((best, angle) => (unlike(angle) > unlike(best) ? angle : best));
    const [dx, dy] = [Math.cos(patch.angle), Math.sin(patch.angle)];
    for (const off of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) {
      const [cx, cy] = [patch.x - dy * off, patch.y + dx * off];
      let [from, to] = [-1, 1];
      for (let nj = j - 2; nj <= j + 2; nj++) for (let ni = i - 2; ni <= i + 2; ni++) {
        if (ni === i && nj === j) continue;
        // Cut off where the stroke becomes nearer to another patch than its own.
        const other = patchAt(ni, nj);
        const [nx, ny] = [other.x - patch.x, other.y - patch.y];
        const room = (nx * (other.x + patch.x) + ny * (other.y + patch.y)) / 2 - nx * cx - ny * cy;
        const speed = nx * dx + ny * dy;
        if (speed > 1e-9) to = Math.min(to, room / speed);
        else if (speed < -1e-9) from = Math.max(from, room / speed);
        else if (room < 0) to = from;
      }
      if (to - from > 0.12) strokes.push([cx + dx * from, cy + dy * from, cx + dx * to, cy + dy * to]);
    }
  }
  return strokes;
}

// ---------- Paths ----------

const round = (n) => Math.round(n * 10) / 10;

/** A loop as path data with straight sides. */
export const straight = (loop, scale) => `M${loop.map(([x, y]) => `${x * scale} ${y * scale}`).join('L')}z`;

/** Where a corner of the grid ends up in a rough wall. */
export function pushed(x, y, { wobble, width, height, still = () => false }) {
  const fixed = x === 0 || y === 0 || x === width || y === height || still(x, y);
  return fixed ? [x, y] : [x + (scatter(x, y, 1) - 0.5) * 2 * wobble, y + (scatter(x, y, 2) - 0.5) * 2 * wobble];
}

/** A loop as path data that curves round its corners, each pushed a little out of place as if by hand. Corners of the floor that `sharp` accepts stay square. */
export function smooth(loop, scale, { wobble, width, height, still, sharp = () => false }) {
  const points = loop.map(([x, y]) => pushed(x, y, { wobble, width, height, still }).map((n) => n * scale));
  const half = ([ax, ay], [bx, by]) => `${round((ax + bx) / 2)} ${round((ay + by) / 2)}`;
  const isSharp = ([x, y], i) => {
    const [[ax, ay], [bx, by]] = [loop.at(i - 1), loop[(i + 1) % loop.length]];
    return (x - ax) * (by - y) - (y - ay) * (bx - x) > 0 && sharp(x, y);
  };
  return `M${half(points.at(-1), points[0])}${points.map((point, i) => {
    const [corner, end] = [`${round(point[0])} ${round(point[1])}`, half(point, points[(i + 1) % points.length])];
    return isSharp(loop[i], i) ? `L${corner}L${end}` : `Q${corner} ${end}`;
  }).join('')}z`;
}
