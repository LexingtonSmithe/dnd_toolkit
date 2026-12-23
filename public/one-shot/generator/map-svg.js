// Draws a map as an SVG, in two colours. Used by the page, the download and the API.
const S = 16; // units to a square

const block = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
/** Rows of a little picture, where # is ink, drawn at two units to a dot. */
const picture = (...rows) => rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map((run) => [run.index * 2, y * 2, run[0].length * 2, 2]));

const PICTURES = {
  T: picture('..####..', '.######.', '########', '########', '.######.', '...##...', '...##...'),
  o: picture('', '..###...', '.#####..', '.######.', '.######.', '..####..'),
  '~': picture('', '.##...#.', '#..###..', '', '', '.##...#.', '#..###..'),
  ',': picture('', '.#......', '.....##.', '.....##.', '..#.....', '.......', '....#...'),
  ':': picture('', '..#.....', '......#.', '', '.#......', '....#...'),
};
const PILLAR = [[3, 3, 10, 10]];

/** Path data for one square. `rows` is there so that walls and doors can see what is next to them. */
function square(tile, x, y, rows, construct) {
  const [left, top] = [x * S, y * S];
  const at = (dx, dy) => rows[y + dy]?.[x + dx];
  if (tile === '#') {
    // Only the rock beside something open is solid. The rest is dotted, which is easier on the eye and on ink.
    const faces = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => !['#', undefined].includes(at(dx, dy))));
    return faces ? block(left, top, S, S) : block(left + 3, top + 3, 2, 2) + block(left + 11, top + 11, 2, 2);
  }
  if (tile === '+') {
    const upright = at(0, -1) === '#' || at(0, 1) === '#';
    return upright
      ? block(left + 5, top, 6, S) + block(left + 7, top + 2, 2, S - 4)
      : block(left, top + 5, S, 6) + block(left + 2, top + 7, S - 4, 2);
  }
  const marks = tile === 'o' && construct ? PILLAR : PICTURES[tile] ?? [];
  return marks.map(([dx, dy, w, h]) => block(left + dx, top + dy, w, h)).join('');
}

const wrap = (width, height, label, body, back) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}" shape-rendering="crispEdges">`
  + `<rect width="${width}" height="${height}" fill="${back}"/>${body}</svg>`;

const COLOURS = { fore: '#000', back: '#fff' };

/** One square on its own, for the key. */
export function tileSvg(map, tile, { fore, back } = COLOURS) {
  const rows = tile === '+' ? ['#', '+', '#'] : ['', tile, ''];
  const body = `<g transform="translate(0 ${-S})"><path fill="${fore}" fill-rule="evenodd" d="${square(tile, 0, 1, tile === '#' ? ['.', '#', '.'] : rows, map.settings.origin === 'construct')}"/></g>`
    + `<path fill="none" stroke="${fore}" d="M.5 .5h15v15h-15z"/>`;
  return wrap(S, S, map.legend[tile], body, back);
}

export function toSvg(map, { fore, back } = COLOURS) {
  const { rows, rooms, entrance } = map;
  const { width, height, origin } = map.settings;
  let ink = '';
  let lines = '';
  rows.forEach((row, y) => [...row].forEach((tile, x) => {
    ink += square(tile, x, y, rows, origin === 'construct');
    // Grid lines, only between squares that somebody could stand on.
    const open = (other) => other !== undefined && !'#T'.includes(other);
    if (open(tile) && open(row[x + 1])) lines += `M${(x + 1) * S} ${y * S}v${S}`;
    if (open(tile) && open(rows[y + 1]?.[x])) lines += `M${x * S} ${(y + 1) * S}h${S}`;
  }));
  const labels = rooms.map(({ number, label }) => {
    const [x, y] = [label.x * S, label.y * S];
    return `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${back}" stroke="${fore}" stroke-width="2"/>`
      + `<text x="${x + S / 2}" y="${y + 12.5}" fill="${fore}" text-anchor="middle" font-family="Handjet, monospace" font-size="14" font-weight="700">${number}</text>`;
  }).join('');
  // An arrow in the margin shows the way in.
  const [ax, ay] = [(entrance.x + 0.5) * S, (entrance.y + 0.5) * S];
  const [out, turn] = { west: [[-S, 0], 0], east: [[S, 0], 180], north: [[0, -S], 90], south: [[0, S], 270] }[entrance.side];
  const arrow = `<path fill="${fore}" transform="translate(${ax + out[0]} ${ay + out[1]}) rotate(${turn})" d="M-6 -2h6v-4h2v2h2v2h2v4h-2v2h-2v2h-2v-4h-6z"/>`;
  const body = `<g transform="translate(${S} ${S})">`
    + `<path fill="none" stroke="${fore}" stroke-dasharray="1 3" d="${lines}"/>`
    + `<path fill="none" stroke="${fore}" stroke-width="2" d="M-1 -1h${width * S + 2}v${height * S + 2}h${-width * S - 2}z"/>`
    + `<path fill="${fore}" fill-rule="evenodd" d="${ink}"/>${labels}${arrow}</g>`;
  const count = `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}`;
  return wrap((width + 2) * S, (height + 2) * S, `${map.name} map, ${width} by ${height} squares, ${count}, entrance on the ${entrance.side}`, body, back);
}
