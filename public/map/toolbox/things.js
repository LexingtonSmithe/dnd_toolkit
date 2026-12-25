// What objects, traps, stairs and labels look like, as SVG text. Nothing here depends on a stylesheet, so pictures look the same as the page.
import { scatter } from '../maps/map-lines.js';

const S = 20; // units to a square, as in draw.js

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const tag = (name, props, ...children) => `<${name}${Object.entries(props).map(([key, value]) => ` ${key}="${escape(value)}"`).join('')}>${children.join('')}</${name}>`;
const rect = (x, y, width, height, more) => tag('rect', { x, y, width, height, ...more });
const FINE = { fill: 'none', 'stroke-width': 0.7 };
const HOLD = { fill: 'none', stroke: 'none', 'pointer-events': 'all' }; // something to take hold of, where there is nothing to see
const fine = (d) => tag('path', { ...FINE, d });

/** A ring of leaves in a space, with about so many units to each. */
function leaves(w, h, gap, size) {
  const [rx, ry] = [w / 2 - gap, h / 2 - gap];
  const count = Math.max(6, Math.round((Math.PI * (rx + ry)) / size));
  const points = Array.from({ length: count }, (_, i) => [w / 2 + Math.cos((i * 2 * Math.PI) / count) * rx, h / 2 + Math.sin((i * 2 * Math.PI) / count) * ry]);
  return tag('path', { d: `M${points[0].join(' ')}${points.map((point, i) => {
    const next = points[(i + 1) % count];
    const lobe = Math.hypot(next[0] - point[0], next[1] - point[1]) * 0.56;
    return `A${lobe} ${lobe} 0 0 1 ${next.join(' ')}`;
  }).join('')}z` });
}

/** The corners of a rock. Each one has a shape of its own, which it keeps when it is moved or made bigger. */
function stone(w, h, id) {
  const chance = (n) => scatter(id, 7, 200 + n);
  const count = 6 + Math.floor(chance(0) * 4);
  const corners = Array.from({ length: count }, (_, i) => {
    const angle = ((i + chance(1) + (chance(10 + i) - 0.5) * 0.7) * 2 * Math.PI) / count;
    const far = 0.72 + chance(20 + i) * 0.28;
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  });
  // Stretched to fill the space, but for a gap on each side that varies a little
  const gap = (n) => Math.min(w, h, S) * (0.12 + chance(n) * 0.13);
  const fit = (axis, size, before, after) => {
    const all = corners.map((corner) => corner[axis]);
    const [least, most] = [Math.min(...all), Math.max(...all)];
    return all.map((n) => before + ((n - least) / (most - least)) * (size - before - after));
  };
  const [xs, ys] = [fit(0, w, gap(2), gap(3)), fit(1, h, gap(4), gap(5))];
  return xs.map((x, i) => `${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
}

/** Each is drawn to fill a size in units, the way round it starts, and turned from there. */
const looks = (solid, back) => ({
  pillar: (w, h) => [0.3, 0.175].map((part, i) => tag('ellipse', { ...(i && FINE), cx: w / 2, cy: h / 2, rx: w / 2 - Math.min(w, h) * (0.5 - part), ry: h / 2 - Math.min(w, h) * (0.5 - part) })),
  rock: (w, h, id) => [tag('polygon', { points: stone(w, h, id) })],
  table: (w, h) => {
    const gap = Math.min(2, Math.min(w, h) / 8);
    return [rect(gap, gap, w - 2 * gap, h - 2 * gap, { rx: Math.min(3, gap * 1.5) })];
  },
  box: (w, h) => {
    const gap = Math.min(w, h) * 0.15;
    const edge = gap + Math.min(3, gap);
    return [rect(gap, gap, w - 2 * gap, h - 2 * gap), fine(`M${edge} ${edge}H${w - edge}V${h - edge}H${edge}zL${w - edge} ${h - edge}`)];
  },
  barrel: (w, h) => {
    const gap = Math.min(w, h) * 0.18;
    const [rx, ry] = [w / 2 - gap, h / 2 - gap];
    const boards = [-0.5, 0, 0.5].map((off) => `M${w / 2 + off * rx} ${h / 2 - ry * Math.sqrt(1 - off * off)}V${h / 2 + ry * Math.sqrt(1 - off * off)}`);
    return [tag('ellipse', { cx: w / 2, cy: h / 2, rx, ry }), fine(boards.join(''))];
  },
  tree: (w, h) => [leaves(w, h, Math.min(w, h) * 0.13, 10), fine(`M${w / 2 - 2} ${h / 2}h4M${w / 2} ${h / 2 - 2}v4`)],
  // The treads get shorter on the way down.
  stairs: (w, h) => {
    const count = Math.max(4, Math.round(h / 4));
    const treads = Array.from({ length: count - 1 }, (_, i) => {
      const size = (w - 2) * (1 - ((i + 1) / count) * 0.75);
      return `M${(w - size) / 2} ${((i + 1) * h) / count}h${size}`;
    });
    return [rect(1, 1, w - 2, h - 2), tag('path', { d: treads.join('') })];
  },
  // Wedges that thin out on the way down, long and short by turns
  slope: (w, h) => {
    const count = Math.max(1, Math.round((w - 8) / 4));
    const wedges = Array.from({ length: count + 1 }, (_, i) => {
      const x = 4 + (i * (w - 8)) / count;
      return `M${x - 1.1} 2h2.2L${x} ${i % 2 ? h * 0.5 : h - 2}z`;
    });
    return [tag('rect', { ...HOLD, width: w, height: h }), tag('path', { ...solid, d: wedges.join('') })];
  },
  spike: (w, h) => {
    const [across, down] = [Math.max(1, Math.round((w - 4) / 8)), Math.max(1, Math.round((h - 4) / 8))];
    const [dx, dy] = [(w - 4) / across, (h - 4) / down];
    const spikes = Array.from({ length: across * down }, (_, i) => `M${2 + dx * ((i % across) + 0.2)} ${2 + dy * (Math.floor(i / across) + 0.85)}l${dx * 0.3} ${-dy * 0.7}l${dx * 0.3} ${dy * 0.7}z`);
    return [rect(1, 1, w - 2, h - 2), tag('path', { ...solid, d: spikes.join('') })];
  },
  pit: (w, h) => {
    const gap = Math.min(w, h) * 0.25;
    return [rect(1, 1, w - 2, h - 2), tag('rect', { ...solid, x: gap, y: gap, width: w - 2 * gap, height: h - 2 * gap }), fine(`M1 1L${gap} ${gap}M${w - 1} 1L${w - gap} ${gap}M1 ${h - 1}L${gap} ${h - gap}M${w - 1} ${h - 1}L${w - gap} ${h - gap}`)];
  },
  ward: (w, h) => {
    const [rx, ry] = [w / 2 - 1.5, h / 2 - 1.5];
    const star = [0, 2, 4, 1, 3].map((n) => (n * 2 * Math.PI) / 5 - Math.PI / 2).map((angle) => `${w / 2 + Math.cos(angle) * rx * 0.78},${h / 2 + Math.sin(angle) * ry * 0.78}`);
    return [tag('ellipse', { cx: w / 2, cy: h / 2, rx, ry }), tag('ellipse', { ...FINE, cx: w / 2, cy: h / 2, rx: rx * 0.78, ry: ry * 0.78 }), tag('polygon', { ...FINE, points: star.join(' ') })];
  },
  plate: (w, h) => {
    const gap = Math.min(w, h) * 0.24;
    return [rect(1, 1, w - 2, h - 2, { 'stroke-dasharray': '2.5 1.5' }), rect(gap, gap, w - 2 * gap, h - 2 * gap, { rx: 1 })];
  },
  // Pointing down, with a head that stays the same size however long it is
  arrow: (w, h) => {
    const u = Math.min(w, h) / S;
    const shaft = h - 10 * u;
    return [tag('rect', { ...HOLD, width: w, height: h }), tag('path', { ...solid, stroke: back, 'stroke-width': 4 * u, 'paint-order': 'stroke', d: `M${w / 2 - u} ${3 * u}h${2 * u}V${shaft}h${4 * u}L${w / 2} ${h - 3 * u}L${w / 2 - 5 * u} ${shaft}h${4 * u}z` })];
  },
  // The solid side is its back.
  chair: (w, h) => [rect(1.5, 1.5, w - 3, h - 3, { rx: 1.5 }), tag('rect', { ...solid, x: 1.5, y: 1.5, width: w - 3, height: Math.min(3, (h - 3) * 0.35) })],
});

/** One thing in its place on the map, in two colours. */
export function drawThing({ id = 0, kind, x, y, width, height, turn = 0, text, number }, { fore, back }) {
  if (kind === 'label') {
    return tag('text', {
      'data-id': id, x: x * S, y: y * S, fill: fore, stroke: back, 'stroke-width': 4, 'paint-order': 'stroke', 'stroke-linejoin': 'round', 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-family': 'Georgia, "Times New Roman", serif', 'font-size': 12, 'font-style': 'italic', 'font-weight': 700,
    }, escape(text));
  }
  if (kind === 'number') {
    const [cx, cy] = [(x + width / 2) * S, (y + height / 2) * S];
    return tag('g', { 'data-id': id }, tag('rect', { ...HOLD, x: x * S, y: y * S, width: width * S, height: height * S }), tag('text', {
      x: cx, y: cy + 6, fill: fore, stroke: back, 'stroke-width': 4, 'paint-order': 'stroke', 'stroke-linejoin': 'round', 'text-anchor': 'middle', 'font-family': 'Georgia, "Times New Roman", serif', 'font-size': 17, 'font-weight': 700,
    }, number));
  }
  const [w, h] = (turn % 2 ? [height, width] : [width, height]).map((n) => n * S);
  return tag('g', {
    'data-id': id, fill: back, stroke: fore, 'stroke-width': 1.1, 'stroke-linejoin': 'round',
    transform: `translate(${(x + width / 2) * S} ${(y + height / 2) * S}) rotate(${turn * 90}) translate(${-w / 2} ${-h / 2})`,
  }, ...looks({ fill: fore, stroke: 'none' }, back)[kind](w, h, id));
}
