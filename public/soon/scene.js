// A wizard levitates a heap of blocks into a castle, and a goblin knocks it back into the heap, for ever.
// Every frame is worked out from the time alone, so the end of the loop is exactly its beginning.

const [WIDTH, HEIGHT, GROUND] = [284, 112, 106];
const SHARPNESS = 5; // pixels to each of the scene's own, so that it is clear when it is shown large
const BLOCK = 8;

// ---------- What happens when, in seconds ----------

const LIFT = 0.5; // the first block
const EVERY = 0.145; // then another
const FLIGHT = 1;
const FLAG = 9.4;
const PEEK = 10.2; // the goblin comes in,
const CHARGE = 11.7; // thinks about it, and goes
const HIT = 12.2;
const LEAVE = 14.9;
export const LOOP = 17;
/** A moment with the castle finished, for anybody who would rather nothing moved. */
export const RESTING = 10;

// ---------- Sprites: # is ink, . is paper and a space is nothing ----------

const WIZARD = [
  '     ##        ',
  '    ####       ',
  '    #####      ',
  '   ###.##      ',
  '   ##...##     ',
  '   ###.###     ',
  '  #########    ',
  '#############  ',
  '   #.....#     ',
  '   #..#.#.#    ',
  '   #.....##    ',
  '  #.......#    ',
  '  #.......#    ',
  '  ##.....##    ',
  '  ###...###    ',
  ' #####.#####   ',
  ' ###########   ',
  ' ###########   ',
  '  #########    ',
  '  ###...###    ',
  '  #########    ',
  ' ###########   ',
  ' ###########   ',
  ' ###########   ',
  '#############  ',
  '#############  ',
];
const HAT_ROWS = 8; // it comes off by itself

const GOBLIN = [
  '    ######    ',
  '#  ########  #',
  '#####..##..###',
  ' ####.###.### ',
  '  ##########  ',
  '   #.#.#.##   ',
  '   ##.#.###   ',
  '    ######    ',
  '   ########   ',
  '  ## #### ##  ',
  '  #  ####  #  ',
  '    ######    ',
];
const LEGS = {
  still: ['    ##  ##    ', '    #    #    ', '   ##   ##    '],
  apart: ['   ##    ##   ', '  ##      #   ', '  #      ##   '],
  together: ['     ####     ', '     ##       ', '    ###       '],
};
const HA = ['# #  # ', '# # # #', '### ###', '# # # #', '# # # #'];
const SHOUT = ['##', '##', '##', '  ', '##'];

// ---------- Where the blocks go ----------

// From the ground up. The gap at the bottom is the gate.
const CASTLE = ['##### #####', '##### #####', '###########', '### # # ###', '###     ###', '###     ###', '# #     # #'];
const HEAP = [12, 11, 10, 9, 7, 6]; // how many are in each layer
const [CASTLE_X, HEAP_X] = [142, 36];

// The same scatter every time
const scatter = (i, salt) => (((Math.sin(i * 127.1 + salt * 311.7) * 43758.5453) % 1) + 1) % 1;

// Blocks come off the top of the heap, and the castle goes up from the ground.
const heap = HEAP.flatMap((count, layer) => Array.from({ length: count }, (_, i) => ({
  x: HEAP_X + ((HEAP[0] - count) / 2 + i) * BLOCK + (layer ? scatter(i, layer) * 3 - 1.5 : 0), y: GROUND - (layer + 1) * BLOCK, tilt: layer ? (scatter(i, layer + 9) - 0.5) * 0.3 : 0, layer,
}))).sort((a, b) => b.layer - a.layer || b.x - a.x);
const castle = CASTLE.flatMap((row, layer) => [...row].flatMap((mark, i) => (mark === '#' ? [{ x: CASTLE_X + i * BLOCK, y: GROUND - (layer + 1) * BLOCK, column: i, layer }] : [])));
export const BLOCKS = heap.map((from, i) => ({ from, to: castle[i], lifted: LIFT + i * EVERY }));

const between = (from, to, part) => from + (to - from) * part;
const within = (time, from, length) => Math.min(1, Math.max(0, (time - from) / length));
const smooth = (part) => part * part * (3 - 2 * part);

/** Where a block is, as { x, y, turn, isFlying }. */
export function blockAt({ from, to, lifted }, time, i = 0) {
  const falls = HIT + (CASTLE[0].length - 1 - to.column) * 0.035 + (CASTLE.length - to.layer) * 0.015; // the side that is hit goes first
  if (time >= falls) {
    const part = within(time, falls, 0.75 + scatter(i, 3) * 0.45);
    const high = 14 + scatter(i, 5) * 34;
    const bounce = part === 1 ? Math.abs(Math.sin(within(time, falls + 1.2, 0.25) * Math.PI)) * 1.5 * scatter(i, 7) : 0;
    return {
      x: between(to.x, from.x, part), y: between(to.y, from.y, part * part) - Math.sin(part * Math.PI) * high - bounce,
      turn: between(0, from.tilt - Math.PI * (1 + Math.round(scatter(i, 4))), part), isFlying: false,
    };
  }
  const part = smooth(within(time, lifted, FLIGHT));
  const wobble = Math.sin(part * Math.PI);
  return {
    x: between(from.x, to.x, part), y: between(from.y, to.y, part) - wobble * (26 + scatter(i, 2) * 16),
    turn: between(from.tilt, 0, part) + wobble * Math.sin(time * 7 + i) * 0.25, isFlying: part > 0 && part < 1,
  };
}

// ---------- Drawing ----------

export function drawScene(canvas, time, { fore, back }) {
  if (canvas.width !== WIDTH * SHARPNESS) Object.assign(canvas, { width: WIDTH * SHARPNESS, height: HEIGHT * SHARPNESS });
  const pen = canvas.getContext('2d');
  pen.setTransform(SHARPNESS, 0, 0, SHARPNESS, 0, 0);
  pen.clearRect(0, 0, WIDTH, HEIGHT);
  const dot = (x, y, width = 1, height = 1, ink = fore) => {
    pen.fillStyle = ink;
    pen.fillRect(Math.round(x), Math.round(y), width, height);
  };
  const sprite = (rows, x, y) => rows.forEach((row, down) => [...row].forEach((mark, across) => {
    if (mark !== ' ') dot(x + across, y + down, 1, 1, mark === '#' ? fore : back);
  }));

  // The ground, and a few stones on it
  dot(0, GROUND, WIDTH, 1);
  for (let i = 0; i < 26; i += 1) dot(scatter(i, 21) * WIDTH, GROUND + 2 + scatter(i, 22) * 3, 1 + Math.round(scatter(i, 23) * 3));

  // The flag goes up last, and is the first thing to go.
  if (time > FLAG && time < HIT + 1.2) {
    const up = smooth(within(time, FLAG, 0.4));
    const gone = within(time, HIT, 1.2);
    pen.save();
    pen.translate(CASTLE_X + 1.5 * BLOCK - gone * 40, GROUND - 6 * BLOCK - Math.sin(gone * Math.PI * 0.75) * 50 + gone * 8);
    pen.rotate(-gone * 9);
    if (gone < 1) {
      dot(0, -22 * up, 1, 22 * up);
      for (let i = 0; i < 9 && up === 1; i += 1) dot(1 + i, -22 + (i > 2 ? Math.round(Math.sin(time * 8 - i * 0.6) * 0.9) : 0), 1, i < 7 ? 6 : 2 * (9 - i));
    }
    pen.restore();
  }

  const placed = BLOCKS.map((block, i) => blockAt(block, time, i));
  for (const [i, { x, y, turn, isFlying }] of placed.entries()) {
    pen.save();
    pen.translate((turn ? x : Math.round(x)) + BLOCK / 2, (turn ? y : Math.round(y)) + BLOCK / 2);
    pen.rotate(turn);
    pen.fillStyle = fore;
    pen.fillRect(-4, -4, 8, 8);
    pen.fillStyle = back;
    pen.fillRect(-3, -3, 6, 6);
    pen.fillStyle = fore;
    pen.fillRect(i % 3 - 2, 0, 2, 1); // a chip in each
    pen.restore();
    if (isFlying) {
      for (let spark = 0; spark < 3; spark += 1) {
        const round = time * 5 + spark * 2.1 + i;
        dot(x + 4 + Math.cos(round) * 8, y + 4 + Math.sin(round) * 8);
      }
    }
  }

  drawWizard(time, { dot, sprite });
  drawGoblin(time, { dot, sprite });

  // Dust, where the castle was
  const dust = within(time, HIT, 0.9);
  if (dust > 0 && dust < 1) {
    for (let i = 0; i < 34; i += 1) {
      dot(CASTLE_X + scatter(i, 31) * 92 + (scatter(i, 32) - 0.6) * dust * 50, GROUND - 1 - scatter(i, 33) * 52 * Math.sin(dust * Math.PI * 0.6), dust < 0.6 ? 2 : 1, dust < 0.6 ? 2 : 1);
    }
  }
}

function drawWizard(time, { dot, sprite }) {
  const isCasting = time > LIFT - 0.3 && time < LIFT + EVERY * BLOCKS.length + FLIGHT - 0.2;
  const isProud = time > FLAG && time < HIT;
  const since = time - HIT;
  const isShocked = since > 0.1 && since < 1;
  const isCross = since >= 1 && since < 3.6;
  const hop = isShocked ? Math.sin(within(since, 0.1, 0.45) * Math.PI) * 9
    : isProud ? Math.abs(Math.sin((time - FLAG) * 6)) * (time < FLAG + 1.05 ? 3 : 0)
      : isCross ? Math.abs(Math.sin(since * 11)) * 2 : 0;
  const [x, y] = [6, GROUND - WIZARD.length - Math.round(hop)];
  const hat = isShocked ? Math.round(Math.sin(within(since, 0.1, 0.85) * Math.PI) * 9) : 0;

  sprite(WIZARD.slice(HAT_ROWS), x, y + HAT_ROWS);
  sprite(WIZARD.slice(0, HAT_ROWS), x, y - hat);
  if (hat) dot(x + 4, y + HAT_ROWS - 1, 5, 1); // a head under it

  // The staff is held up to cast, out in delight, and shaken at goblins.
  const lift = isCasting ? 8 + Math.sin(time * 6) * 1.5 : isProud ? 6 : isCross ? 6 + Math.sin(since * 24) * 3 : isShocked ? 4 : 0;
  const [handX, handY] = [x + 15, y + 17 - Math.round(lift)];
  for (let i = 0; i <= 5; i += 1) dot(x + 10 + i, between(y + 16, handY, i / 5), 1, 2); // the arm
  dot(handX, handY - 9, 1, isCasting || lift ? 20 : 18);
  sprite([' # ', '#.#', ' # '], handX - 1, handY - 12);
  if (isCasting) {
    for (let i = 0; i < 6; i += 1) {
      const out = (time * 1.6 + i / 6) % 1;
      const angle = i * 1.05 + Math.floor(time * 1.6 + i / 6) * 0.6;
      dot(handX + Math.cos(angle) * (3 + out * 7), handY - 11 + Math.sin(angle) * (3 + out * 7));
    }
  }
  if (isShocked || (isCross && Math.floor(since * 3) % 2)) sprite(SHOUT, x + 5, y - 9 - hat);
}

function drawGoblin(time, { dot, sprite }) {
  if (time < PEEK || time > LOOP - 0.2) return;
  const edge = CASTLE_X + CASTLE[0].length * BLOCK;
  const [away, waiting, there] = [WIDTH + 4, edge + 32, edge + 5];
  const x = time < CHARGE ? between(away, waiting, smooth(within(time, PEEK, 0.9)))
    : time < LEAVE ? between(waiting, there, within(time, CHARGE, HIT - CHARGE - 0.1) ** 2)
      : between(there, away, within(time, LEAVE, 1.5));
  const isLaughing = time > HIT + 0.5 && time < LEAVE;
  const isMoving = time < PEEK + 0.9 || (time > CHARGE && time < HIT - 0.1) || time > LEAVE;
  const hop = isLaughing ? Math.abs(Math.sin((time - HIT) * 9)) * 4 : 0;
  const pace = time < CHARGE ? 7 : 14;
  const legs = !isMoving ? LEGS.still : Math.floor(time * pace) % 2 ? LEGS.apart : LEGS.together;
  const y = GROUND - GOBLIN.length - legs.length - Math.round(hop) - (isMoving && legs === LEGS.together ? 1 : 0);
  sprite([...GOBLIN, ...legs], x, y);

  // The club: over the shoulder, then back, then round
  const swing = time < CHARGE ? 0.5 : time < HIT - 0.12 ? between(0.5, 0.95, within(time, CHARGE, 0.3)) : time < LEAVE ? between(0.95, -1.25, within(time, HIT - 0.12, 0.14)) : 0.5;
  const raised = isLaughing ? Math.sin((time - HIT) * 9) * 0.35 + 1.5 : 0;
  const angle = swing + raised;
  const [handX, handY] = [x + 2, y + 10];
  for (let i = 0; i < 14; i += 1) {
    const size = i < 6 ? 1 : 3;
    dot(handX + Math.sin(angle) * i - (size - 1) / 2, handY - Math.cos(angle) * i - (size - 1) / 2, size, size);
  }
  if (isLaughing) {
    for (const [i, side] of [[0, 0], [1, 9]]) if (Math.floor((time - HIT) * 5 + i) % 2) sprite(HA, x + side - 2, y - 9 - i * 4);
  }
}
