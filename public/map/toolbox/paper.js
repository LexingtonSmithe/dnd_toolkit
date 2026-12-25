// The map for the table: as pages to print, and as a picture for a virtual tabletop.
import { toSvg } from './draw.js';
import { MARKS, squaresIn, withoutSecrets } from './floor.js';

const S = 20; // units to a square, as in draw.js
const INK = { fore: '#000', back: '#fff' };
/** How many squares fit on a sheet of A4 at an inch each, inside its margins. */
const SHEETS = [{ across: 7, down: 10, wide: false }, { across: 10, down: 7, wide: true }];

/** How far each sheet goes on past its edges, in units, so that a wall there isn't cut in half. */
const BLEED = 2;

/** Whether each square of the drawing, margin and all, has something on it that needs printing. */
function needed(state, forPlayers) {
  const has = Array.from({ length: state.height + 2 }, (_, y) => Array.from({ length: state.width + 2 }, (_, x) => Boolean(state.owner[y - 1]?.[x - 1])));
  const mark = (x, y) => { if (has[y + 1]?.[x + 1] !== undefined) has[y + 1][x + 1] = true; };
  for (const { x, y, side } of [state.entrance, ...state.exits].filter(Boolean)) {
    mark(x + { west: -1, east: 1 }[side] || x, y + { north: -1, south: 1 }[side] || y);
  }
  for (const { kind, x, y, width, height } of state.things) if (MARKS[kind] && !(forPlayers && kind === 'number')) for (const square of squaresIn({ x: Math.floor(x), y: Math.floor(y), width: Math.ceil(x + width) - Math.floor(x), height: Math.ceil(y + height) - Math.floor(y) })) mark(...square);
  if (!forPlayers) for (const thing of state.things) if (thing.kind === 'label') mark(Math.floor(thing.x), Math.floor(thing.y));
  return has;
}

/** The map at an inch to a square, cut into as few sheets as it can be. Sheets that would be blank are left out. */
export function sheetsOf(whole, { forPlayers = false } = {}) {
  const state = forPlayers ? withoutSecrets(whole) : whole;
  const has = needed(state, forPlayers);
  const rows = has.map((row, y) => (row.includes(true) ? y : -1)).filter((y) => y >= 0);
  const columns = has[0].map((_, x) => (has.some((row) => row[x]) ? x : -1)).filter((x) => x >= 0);
  if (!rows.length) return [];
  /** Where each sheet starts along one side, with whatever is to spare shared between the two ends. */
  const starts = (used, size) => {
    const span = used.at(-1) - used[0] + 1;
    const count = Math.ceil(span / size);
    return Array.from({ length: count }, (_, i) => used[0] - Math.floor((count * size - span) / 2) + i * size);
  };
  const cut = ({ across, down, wide }) => {
    const sheets = [];
    starts(rows, down).forEach((y, row) => starts(columns, across).forEach((x, column) => {
      if (has.some((line, b) => b >= y && b < y + down && line.some((isUsed, a) => isUsed && a >= x && a < x + across))) sheets.push({ x, y, width: across, height: down, wide, row: row + 1, column: column + 1 });
    }));
    return sheets;
  };
  return SHEETS.map(cut).reduce((best, sheets) => (sheets.length < best.length ? sheets : best));
}

/** The map as SVG text for paper: all of it on one sheet, or each sheet of it at an inch to a square. */
export function printed(state, { full, look, forPlayers }) {
  const draw = (name) => toSvg(state, { ...INK, ...look, forPlayers, name, isFramed: !full });
  const sized = (svg, box, width, height) => svg.replace(/viewBox="[^"]*" width="[^"]*" height="[^"]*"/, `viewBox="${box.join(' ')}" width="${width}" height="${height}"`);
  if (!full) {
    const [w, h] = [(state.width + 2) * S, (state.height + 2) * S];
    const wide = w > h;
    // As big as it can be, leaving space for the title
    return [{ wide, svg: sized(draw('page'), [0, 0, w, h], wide ? '270mm' : '184mm', wide ? '168mm' : '255mm') }];
  }
  return sheetsOf(state, { forPlayers }).map(({ x, y, width, height, wide, row, column }, i) => (
    { wide, row, column, svg: sized(draw(`sheet${i}`), [x * S - BLEED, y * S - BLEED, width * S + 2 * BLEED, height * S + 2 * BLEED], `${width + (2 * BLEED) / S}in`, `${height + (2 * BLEED) / S}in`) }));
}

/** The map as a PNG with squares of so many pixels. Its margin is one square, so that a grid still lines up with it. */
export async function pictureOf(state, { size, look, forPlayers }) {
  const [width, height] = [(state.width + 2) * size, (state.height + 2) * size];
  const svg = toSvg(state, { ...INK, ...look, forPlayers }).replace(/ width="\d+" height="\d+"/, ` width="${width}" height="${height}"`);
  return asPng(svg, width, height);
}

/** An SVG as a PNG of this many pixels. */
export async function asPng(svg, width, height) {
  const image = new Image(width, height);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height });
  canvas.getContext('2d').drawImage(image, 0, 0, width, height);
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  if (!blob) throw new Error('The picture is too big for this browser.');
  return blob;
}
