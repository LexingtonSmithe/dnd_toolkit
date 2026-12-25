// A wizard summons blocks and levitates them into a castle, and a goblin smashes them to bits, for ever.
// Every frame is worked out from the time alone, and the loop begins and ends with nothing built.

const [WIDTH, HEIGHT, GROUND] = [210, 88, 82];
const SHARPNESS = 5; // pixels to each of the scene's own, so that it is clear when it is shown large
const BLOCK = 12;

// ---------- What happens when, in seconds ----------

const SUMMON = 0.4; // the first block
const EVERY = 0.12; // then another
const FLIGHT = 0.7;
const FLAG = 3.7;
const PEEK = 4.2; // the goblin comes in,
const CHARGE = 5.1; // thinks about it, and goes
const HIT = 5.5;
const CRUMBLE = 0.9; // how long a block's pieces last
const LEAVE = 6.9;
export const LOOP = 8;
/** A moment with the castle finished, for anybody who would rather nothing moved. */
export const RESTING = 4.15;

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
const CASTLE = ['### ###', '#######', '## # ##', '##   ##'];
const CASTLE_X = 78;
const STAFF = { x: 21, y: GROUND - 30 }; // the top of it, held up

// The same scatter every time
const scatter = (i, salt) => (((Math.sin(i * 127.1 + salt * 311.7) * 43758.5453) % 1) + 1) % 1;

export const BLOCKS = CASTLE.flatMap((row, layer) => [...row].flatMap((mark, column) => (mark === '#'
  ? [{ x: CASTLE_X + column * BLOCK, y: GROUND - (layer + 1) * BLOCK, column, layer }] : [])))
  .map((to, i) => ({ to, summoned: SUMMON + i * EVERY, smashed: HIT + (CASTLE[0].length - 1 - to.column) * 0.04 + to.layer * 0.015 })); // the side that is hit goes first

const between = (from, to, part) => from + (to - from) * part;
const within = (time, from, length) => Math.min(1, Math.max(0, (time - from) / length));
const smooth = (part) => part * part * (3 - 2 * part);

/** Where a block is, as { x, y, size, turn, isFlying } with size from 0 to 1, or null before it is summoned and once it is smashed. */
export function blockAt({ to, summoned, smashed }, time, i = 0) {
  if (time <= summoned || time >= smashed) return null;
  const part = within(time, summoned, FLIGHT);
  const along = smooth(part);
  const lift = Math.sin(along * Math.PI);
  return {
    x: between(STAFF.x - BLOCK / 2, to.x, along), y: between(STAFF.y - BLOCK / 2, to.y, along) - lift * (10 + scatter(i, 2) * 14),
    size: Math.min(1, part * 2.5), turn: lift * Math.sin(time * 7 + i) * 0.35, isFlying: part < 1,
  };
}

/** What is left of a block for a moment after it is smashed, as [{ x, y, size }], with size in pixels. */
export function piecesAt({ to, smashed }, time, i = 0) {
  const since = time - smashed;
  if (since < 0 || since >= CRUMBLE) return [];
  return Array.from({ length: 9 }, (_, piece) => {
    const [across, down] = [piece % 3, Math.floor(piece / 3)];
    const chance = (salt) => scatter(i * 9 + piece, salt);
    return {
      x: to.x + across * 4 + ((across - 1) * 22 - 14 + (chance(41) - 0.5) * 60) * since,
      y: Math.min(GROUND - 2, to.y + down * 4 - (20 + chance(42) * 55) * since + 190 * since * since),
      size: Math.ceil((3 + chance(43)) * (1 - since / CRUMBLE)),
    };
  });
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
  if (time > FLAG && time < HIT + 0.9) {
    const up = smooth(within(time, FLAG, 0.4));
    const gone = within(time, HIT + 0.2, 0.7);
    pen.save();
    pen.translate(CASTLE_X + BLOCK - gone * 34, GROUND - CASTLE.length * BLOCK + gone * gone * 48);
    pen.rotate(-gone * 1.5);
    if (gone < 1) {
      dot(0, -22 * up, 1, 22 * up);
      for (let i = 0; i < 9 && up === 1; i += 1) dot(1 + i, -22 + (i > 2 ? Math.round(Math.sin(time * 8 - i * 0.6) * 0.9) : 0), 1, i < 7 ? 6 : 2 * (9 - i));
    }
    pen.restore();
  }

  for (const [i, block] of BLOCKS.entries()) {
    for (const { x, y, size } of piecesAt(block, time, i)) {
      dot(x, y, size, size);
      if (size > 3) dot(x + 1, y + 1, size - 2, size - 2, back);
    }
    const now = blockAt(block, time, i);
    if (now) {
      const { x, y, size, turn, isFlying } = now;
      pen.save();
      pen.translate((isFlying ? x : Math.round(x)) + BLOCK / 2, (isFlying ? y : Math.round(y)) + BLOCK / 2);
      pen.rotate(turn);
      pen.scale(size, size);
      pen.fillStyle = fore;
      pen.fillRect(-BLOCK / 2, -BLOCK / 2, BLOCK, BLOCK);
      pen.fillStyle = back;
      pen.fillRect(1 - BLOCK / 2, 1 - BLOCK / 2, BLOCK - 2, BLOCK - 2);
      pen.fillStyle = fore;
      pen.fillRect(i % 3 - 3, -2, 3, 1); // a chip or two in each
      pen.fillRect(2 - i % 2 * 3, 2, 2, 1);
      pen.restore();
      if (isFlying) {
        for (let spark = 0; spark < 4; spark += 1) {
          const round = time * 5 + spark * 1.57 + i;
          dot(x + BLOCK / 2 + Math.cos(round) * 11, y + BLOCK / 2 + Math.sin(round) * 11);
        }
      }
    }
    // A flash where one is summoned
    const flash = within(time, block.summoned, 0.2);
    if (flash > 0 && flash < 1) for (let i = 0; i < 8; i += 1) dot(STAFF.x + Math.cos(i * 0.785) * (3 + flash * 8), STAFF.y + Math.sin(i * 0.785) * (3 + flash * 8));
  }

  drawWizard(time, { dot, sprite });
  drawGoblin(time, { dot, sprite });

  // Dust, where the castle was
  const dust = within(time, HIT, 1.1);
  if (dust > 0 && dust < 1) {
    for (let i = 0; i < 30; i += 1) {
      const size = dust < 0.5 ? 2 : 1;
      dot(CASTLE_X + scatter(i, 31) * CASTLE[0].length * BLOCK + (scatter(i, 32) - 0.6) * dust * 40, GROUND - 1 - scatter(i, 33) * 40 * Math.sin(dust * Math.PI * 0.6), size, size);
    }
  }
}

function drawWizard(time, { dot, sprite }) {
  const isCasting = time > SUMMON - 0.25 && time < SUMMON + EVERY * BLOCKS.length + FLIGHT - 0.2;
  const isProud = time > FLAG && time < HIT;
  const since = time - HIT;
  const isShocked = since > 0.1 && since < 1;
  const isCross = since >= 1 && since < 2.2;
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
  const [away, waiting, there] = [WIDTH + 4, edge + 24, edge + 5];
  const x = time < CHARGE ? between(away, waiting, smooth(within(time, PEEK, 0.6)))
    : time < LEAVE ? between(waiting, there, within(time, CHARGE, HIT - CHARGE - 0.1) ** 2)
      : between(there, away, within(time, LEAVE, 0.9));
  const isLaughing = time > HIT + 0.5 && time < LEAVE;
  const isMoving = time < PEEK + 0.6 || (time > CHARGE && time < HIT - 0.1) || time > LEAVE;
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
