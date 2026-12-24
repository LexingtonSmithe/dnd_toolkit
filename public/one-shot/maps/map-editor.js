// Changing a map with the mouse or a finger: drag a wall or a number, click a dotted line or click a square.
// With the stairs or slope tool, drag across the floor to lay one, or click one to change it.
const NS = 'http://www.w3.org/2000/svg';
const [UNIT, MARGIN] = [20, 1]; // as the map is drawn: units to a square, and squares round the outside
const NEAR = { wall: 0.3, line: 0.18, lay: 0.35 }; // how close to a line counts as on it, and how far to drag before anything is laid, in squares

/**
 * Lets people edit the map drawn in `holder`.
 * `getEditor` gives the rules for the map on screen, and `getTool` is 'edit', 'stairs' or 'slope'. `preview` shows what a step would do and returns how far it went,
 * `cancel` puts the map back, and `commit` keeps the step.
 */
export function makeEditable(holder, { getEditor, getTool, preview, cancel, commit }) {
  let drag = null;
  let waiting = 0;

  const locate = (event) => {
    const svg = holder.querySelector('svg');
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [point.x / UNIT - MARGIN, point.y / UNIT - MARGIN];
  };

  /** What is under the pointer: a wall, a line that can become one, a room's number, a square, or nothing. */
  function find([px, py]) {
    const editor = getEditor();
    if (getTool() !== 'edit') {
      const [x, y] = [Math.floor(px), Math.floor(py)];
      const flight = editor.flightAt(x, y);
      if (flight) return { type: 'flight', x: flight.x, y: flight.y, width: flight.width, height: flight.height };
      return editor.canLay({ x, y, width: 1, height: 1 }) ? { type: 'lay', x, y } : null;
    }
    const lines = [
      { x: Math.round(px), y: Math.floor(py), side: 'west', off: Math.abs(px - Math.round(px)) },
      { x: Math.floor(px), y: Math.round(py), side: 'north', off: Math.abs(py - Math.round(py)) },
    ].sort((a, b) => a.off - b.off);
    for (const { off, ...line } of lines) {
      const wall = off <= NEAR.wall && editor.wallAt(line);
      if (wall) return { type: 'wall', line, wall, clicks: editor.canDraw(line) };
    }
    const { off, ...line } = lines[0];
    if (off <= NEAR.line && editor.canDraw(line)) return { type: 'line', line, clicks: true };
    const [x, y] = [Math.floor(px), Math.floor(py)];
    const room = editor.numberAt(x, y);
    if (room) return { type: 'number', x, y, room, clicks: true };
    return editor.canPlace(x, y) ? { type: 'square', x, y, clicks: true } : null;
  }

  /** Marks what would change. A wall is marked along the grid, even where it is drawn rough. */
  function mark(target, moved = 0) {
    holder.querySelector('.map-mark')?.remove();
    holder.style.cursor = !target ? '' : target.type === 'wall' ? (target.wall.side === 'west' ? 'ew-resize' : 'ns-resize') : { number: 'move', lay: 'crosshair' }[target.type] ?? 'pointer';
    if (!target) return;
    const path = document.createElementNS(NS, 'path');
    const draw = ({ x, y, side }) => {
      const [across, down] = side === 'west' ? [x + moved, y] : [x, y + moved];
      return `M${(across + MARGIN) * UNIT} ${(down + MARGIN) * UNIT}${side === 'west' ? 'v' : 'h'}${UNIT}`;
    };
    path.setAttribute('class', `map-mark ${target.type}`);
    path.setAttribute('d', 'x' in target ? `M${(target.x + MARGIN) * UNIT + 2} ${(target.y + MARGIN) * UNIT + 2}h${(target.width ?? 1) * UNIT - 4}v${(target.height ?? 1) * UNIT - 4}h${4 - (target.width ?? 1) * UNIT}z`
      : (target.type === 'wall' ? target.wall.lines.filter(getEditor().isDrawn) : [target.line]).map(draw).join(''));
    holder.querySelector('svg').append(path);
  }

  const lineStep = (letter, { x, y, side }) => `${letter}${x}.${y}.${side[0]}`;

  const numberStep = ({ target, to }) => (to && String(to) !== `${target.x},${target.y}` ? `n${target.x}.${target.y}.${to.join('.')}` : null);

  /**
   * The squares to fill for a drag that has got this far. The way it first goes is downhill, and going sideways after that
   * makes it wider. It stops at whatever is in the way.
   */
  function layTo([px, py]) {
    const { start, target } = drag;
    const moved = [px - start[0], py - start[1]];
    if (Math.max(...moved.map(Math.abs)) < NEAR.lay) drag.axis = undefined;
    else drag.axis ??= Math.abs(moved[0]) >= Math.abs(moved[1]) ? 0 : 1;
    if (drag.axis === undefined) return null;
    const from = [target.x, target.y];
    const to = [Math.floor(px), Math.floor(py)];
    const areaTo = ([x, y]) => ({ x: Math.min(x, from[0]), y: Math.min(y, from[1]), width: Math.abs(x - from[0]) + 1, height: Math.abs(y - from[1]) + 1 });
    const end = [...from];
    for (const axis of [drag.axis, 1 - drag.axis]) {
      const way = Math.sign(to[axis] - from[axis]);
      while (end[axis] !== to[axis]) {
        end[axis] += way;
        if (getEditor().canLay(areaTo(end))) continue;
        end[axis] -= way;
        break;
      }
    }
    const direction = drag.axis ? (moved[1] < 0 ? 'n' : 's') : (moved[0] < 0 ? 'w' : 'e');
    return { step: `${getTool() === 'stairs' ? 't' : 'g'}${[...from, ...end].join('.')}.${direction}`, area: areaTo(end) };
  }

  function stop() {
    cancelAnimationFrame(waiting);
    drag = null;
  }

  holder.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const start = locate(event);
    const target = find(start);
    if (!target) return;
    if (event.pointerType === 'mouse') event.preventDefault(); // or it would select the numbers
    drag = { target, start, by: 0, moved: 0 };
    if (['wall', 'number', 'lay'].includes(target.type)) holder.setPointerCapture(event.pointerId);
    mark(target);
  });

  holder.addEventListener('pointermove', (event) => {
    if (!drag) {
      if (event.pointerType === 'mouse') mark(find(locate(event)));
      return;
    }
    const now = locate(event);
    if (drag.target.type === 'number') {
      const { x, y, room } = drag.target;
      const inside = Math.floor(now[0]) === x && Math.floor(now[1]) === y;
      if (inside && !drag.dragged) return;
      drag.dragged = true;
      const to = inside ? [x, y] : getEditor().nearestIn(room, ...now);
      if (String(to) === String(drag.to)) return;
      drag.to = to;
      cancelAnimationFrame(waiting);
      waiting = requestAnimationFrame(() => {
        preview(numberStep(drag));
        mark({ type: 'number', x: to[0], y: to[1] });
      });
      return;
    }
    if (drag.target.type === 'lay') {
      const laid = layTo(now);
      if (laid?.step === drag.laid?.step) return;
      drag.laid = laid;
      drag.dragged = true;
      cancelAnimationFrame(waiting);
      waiting = requestAnimationFrame(() => {
        if (laid) preview(laid.step);
        else cancel();
        mark({ type: 'lay', x: drag.target.x, y: drag.target.y, ...laid?.area });
      });
      return;
    }
    if (drag.target.type !== 'wall') return;
    const axis = drag.target.wall.side === 'west' ? 0 : 1;
    const by = Math.max(-60, Math.min(60, Math.round(now[axis] - drag.start[axis])));
    if (by === drag.by) return;
    drag.by = by;
    drag.dragged = true;
    cancelAnimationFrame(waiting);
    waiting = requestAnimationFrame(() => {
      drag.moved = by ? preview(`${lineStep('m', drag.target.line)}.${by}`) : cancel();
      mark(drag.target, drag.moved);
    });
  });

  holder.addEventListener('pointerup', (event) => {
    if (!drag) return;
    const { target, by, dragged, laid } = drag;
    const step = target.type === 'number' && numberStep(drag);
    stop();
    if (target.type === 'lay') {
      if (dragged && !laid) cancel();
      commit(laid?.step ?? null, { type: laid ? 'lay' : dragged ? 'same' : 'hint' });
    } else if (dragged && target.type === 'number') {
      if (!step) cancel();
      commit(step, { type: step ? 'number' : 'same' });
    } else if (dragged) {
      const moved = by ? preview(`${lineStep('m', target.line)}.${by}`) : 0;
      if (moved) commit(`${lineStep('m', target.line)}.${moved}`, { type: 'move', moved });
      else {
        cancel();
        commit(null, { type: by ? 'stuck' : 'same' });
      }
    } else {
      const now = find(locate(event));
      const same = now?.type === target.type && ('x' in target ? now.x === target.x && now.y === target.y : lineStep('l', now.line) === lineStep('l', target.line));
      if (same && target.type === 'flight') commit(`c${target.x}.${target.y}`, target);
      else if (same && 'x' in target) commit(`s${target.x}.${target.y}`, target);
      else if (same) commit(target.clicks ? lineStep('l', target.line) : null, target);
    }
    mark(event.pointerType === 'mouse' ? find(locate(event)) : null);
  });

  const abandon = () => {
    if (!drag) return;
    const { dragged } = drag;
    stop();
    if (dragged) cancel();
    mark(null);
  };
  holder.addEventListener('pointercancel', abandon);
  holder.addEventListener('pointerleave', () => { if (!drag) mark(null); });
  // A finger on a wall or a number drags it, as does one on the floor with the stairs or slope tool. Anywhere else, it still scrolls the page.
  holder.addEventListener('touchstart', (event) => {
    if (event.touches.length === 1 && find(locate(event.touches[0]))?.type.match(/wall|number|lay/) && event.cancelable) event.preventDefault();
  }, { passive: false });

  return { abandon };
}
