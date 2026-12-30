/** A room that turns once around, everything in it, and a cat that stays. Units: the cat is 2.1 tall. No drawing. */

export const FPS = 60;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Inside of the room: x from -HALF to HALF, y from 0 to 2 HALF, z from BACK to FRONT (a pane of glass). */
export const HALF = 4.6;
export const [BACK, FRONT] = [-2.5, 1.75];
/** Where the cat sits. */
export const CAT = [-0.5, 0, -0.1];

/** Before the film begins the room has already started to turn. */
export const LEAD = 1.35;
/** How fast it turns, in degrees a second: [film time, speed]. First one can watch every thing slide, then it spins like a dryer, then it brakes. */
const SPEED = [
  [-LEAD, 0],
  [-0.7, 17],
  [1.6, 25],
  [3.4, 50],
  [7.6, 54],
  [10.4, 90],
  [13.4, 1],
  [15.2, 1],
  [17.4, 0],
];
export const STOP = SPEED.at(-1)[0];
/** The fast part gets as fast as it must, so that the room stops upright. */
export const TURNS = 4;
const TICK = 1 / 480;
function speeds(top) {
  const at = (t) => {
    let i = 0;
    while (i < SPEED.length - 2 && t > SPEED[i + 1][0]) i++;
    const [[t0, a], [t1, b]] = [SPEED[i], SPEED[i + 1]].map(([t, v]) => [t, v === 1 ? top : v]);
    const k = clamp((t - t0) / (t1 - t0));
    // Straight where it gets faster, soft where the fast part begins and ends.
    return a + (b - a) * (b === top || a === top ? k * k * (3 - 2 * k) : k);
  };
  const table = new Float64Array(Math.round((STOP + LEAD) / TICK) + 1);
  for (let i = 1; i < table.length; i++)
    table[i] = table[i - 1] + at(-LEAD + (i - 0.5) * TICK) * TICK;
  return table;
}
const sum = (top) => speeds(top).at(-1);
const TOP = ((360 * TURNS - sum(0)) / (sum(1000) - sum(0))) * 1000;
export const FASTEST = TOP;
const TABLE = speeds(TOP);
/** How far the room has turned, in degrees; it never turns back. */
export function angle(t) {
  const x = clamp((t + LEAD) / TICK, 0, TABLE.length - 1);
  const i = Math.floor(x);
  return i >= TABLE.length - 1 ? 360 * TURNS : TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (x - i);
}
/** Everything has come to rest; the cat has had enough; everything flies back. */
export const REST = STOP + 1.7;
export const REWIND = 2.4;
export const SECONDS = REST + REWIND;
/** Which moment of the physics the picture shows at time t of the film. */
export function moment(t) {
  if (t <= REST) return t;
  const k = clamp((t - REST) / REWIND);
  return REST * (1 - k * k * (3 - 2 * k));
}

const box = (w, h, d, x = 0, y = 0, z = 0, more = {}) => ({
  kind: 'box',
  size: [w, h, d],
  at: [x, y, z],
  ...more,
});
const ball = (r, x = 0, y = 0, z = 0, more = {}) => ({
  kind: 'ball',
  size: [r],
  at: [x, y, z],
  ...more,
});
const pipe = (r, h, x = 0, y = 0, z = 0, more = {}) => ({
  kind: 'pipe',
  size: [r, h],
  at: [x, y, z],
  ...more,
});
const legs = (x, z, h, r, y, more) =>
  [-1, 1].flatMap((a) => [-1, 1].map((b) => pipe(r, h, a * x, y, b * z, more)));

const [RED, BLUE, YELLOW, GREEN, WHITE, WOOD, PINK] = [
  '#e2382c',
  '#2f7fd6',
  '#ffc61a',
  '#3fae5a',
  '#fff4e2',
  '#c98546',
  '#f28fb4',
];
/** Every thing: its parts are what one sees and also what bumps. `at` is where its origin stands, `sound` how it knocks. */
export const THINGS = [];
const add = (id, at, sound, parts, more = {}) =>
  THINGS.push({ id, at, sound, parts, density: 1, grip: 0.45, bounce: 0.15, ...more });

add('ball', [0.95, 0.42, 0.7], 'ball', [ball(0.42, 0, 0, 0, { color: RED, look: 'beach' })], {
  density: 0.25,
  bounce: 0.6,
});
// A tower of blocks: the first thing that is in danger.
[RED, YELLOW, BLUE, GREEN, PINK].forEach((color, i) => {
  add(
    `block${i}`,
    [1.9 + 0.03 * (i % 2), 0.27 + i * 0.54, 0.55],
    'block',
    [box(0.52, 0.52, 0.52, 0, 0, 0, { color, look: 'block', sign: 'ABCDE'[i] })],
    { density: 0.6, grip: 0.4 },
  );
});
add(
  'table',
  [3.1, 0, -1.1],
  'wood',
  [
    box(1.9, 0.14, 1.5, 0, 1.18, 0, { color: WOOD }),
    ...legs(0.78, 0.58, 1.11, 0.08, 0.555, { color: WOOD }),
  ],
  { grip: 0.6 },
);
add(
  'bowl',
  [3.1, 1.26, -1.1],
  'cup',
  [
    box(1.0, 0.07, 1.0, 0, 0.035, 0, { color: BLUE }),
    ...[-1, 1].map((s) => box(0.07, 0.4, 1.0, s * 0.465, 0.2, 0, { color: BLUE })),
    ...[-1, 1].map((s) => box(0.86, 0.4, 0.07, 0, 0.2, s * 0.465, { color: BLUE })),
  ],
  { density: 0.5, grip: 0.5 },
);
const GLASS = ['#ff4d3d', '#ffd21f', '#37b6ff', '#5bd66b', '#ff8ad0', '#ffffff'];
for (let i = 0; i < 27; i++) {
  const [a, b, c] = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)];
  add(
    `marble${i}`,
    [2.85 + a * 0.25 + 0.01 * (i % 2), 1.46 + c * 0.25, -1.35 + b * 0.25],
    'marble',
    [ball(0.12, 0, 0, 0, { color: GLASS[(i * 5 + c) % 6], look: 'glass' })],
    { density: 2, grip: 0.25, bounce: 0.45 },
  );
}
add(
  'chair',
  // Close to the glass: further back it falls into her face and stays there for four seconds.
  [-2.35, 0, 1.22],
  'wood',
  [
    box(0.95, 0.12, 0.95, 0, 0.8, 0, { color: YELLOW }),
    ...legs(0.38, 0.38, 0.76, 0.065, 0.38, { color: YELLOW }),
    box(0.1, 0.95, 0.9, -0.42, 1.32, 0, { color: YELLOW }),
  ],
  { density: 0.8, grip: 0.55 },
);
add(
  'duck',
  [-2.3, 0.86, 1.22],
  'duck',
  [ball(0.27, 0.03, 0.25, 0), ball(0.21, -0.18, 0.555, 0), ball(0.1, -0.4, 0.52, 0)],
  {
    density: 0.3,
    bounce: 0.4,
    look: 'duck',
  },
);
add(
  'sofa',
  [-3.05, 0, -1.35],
  'soft',
  [
    box(2.5, 0.62, 1.7, 0, 0.45, 0, { color: '#8e6bd1', look: 'cloth' }),
    box(2.5, 1.1, 0.42, 0, 1.2, -0.62, { color: '#8e6bd1', look: 'cloth' }),
    ...[-1, 1].map((s) =>
      box(0.38, 0.95, 1.7, s * 1.1, 0.75, 0, { color: '#7a58bf', look: 'cloth' }),
    ),
    ...legs(1.05, 0.65, 0.16, 0.09, 0.08, { color: WOOD }),
  ],
  { density: 0.45, grip: 0.95, bounce: 0.05 },
);
for (const [i, color] of ['#ffb02e', '#48b7b2'].entries())
  add(
    `cushion${i}`,
    [-3.45 + i * 0.85, 1.05, -1.0],
    'soft',
    [box(0.75, 0.7, 0.3, 0, 0, 0, { color, look: 'cushion' })],
    { density: 0.15, grip: 0.7, bounce: 0.1 },
  );
add(
  'piano',
  [1.05, 0, -1.75],
  'piano',
  [
    box(1.9, 1.75, 0.6, 0, 0.98, -0.25, { color: '#22242c', look: 'lacquer' }),
    box(1.9, 0.16, 0.55, 0, 0.86, 0.3, { color: '#22242c', look: 'lacquer' }),
    box(1.7, 0.06, 0.42, 0, 0.97, 0.32, { color: WHITE, look: 'keys' }),
    ...[-1, 1].map((s) =>
      box(0.14, 0.82, 0.5, s * 0.85, 0.41, 0.3, { color: '#22242c', look: 'lacquer' }),
    ),
  ],
  { density: 1.3, grip: 0.85, bounce: 0.05 },
);
[
  ['#d8463a', 1.0],
  ['#2f7fd6', 0.92],
  ['#f2b430', 1.05],
  ['#3f9c6b', 0.88],
].forEach(([color, w], i) => {
  add(
    `book${i}`,
    [0.75 + 0.03 * i, 1.86 + 0.09 + i * 0.18, -2.0],
    'book',
    [box(w, 0.17, 0.62, 0, 0, 0, { color, look: 'book' })],
    { density: 0.7, grip: 0.55 },
  );
});
add(
  'plant',
  [-4.0, 0, 0.85],
  'pot',
  [
    pipe(0.36, 0.62, 0, 0.31, 0, { color: '#e07a4a', look: 'pot' }),
    ball(0.42, 0, 1.05, 0, { color: '#4ca64c', look: 'leaves' }),
    ball(0.3, 0.22, 1.42, 0.05, { color: '#66bd52', look: 'leaves' }),
  ],
  { density: 0.7, grip: 0.7 },
);
add(
  'lamp',
  [3.95, 0, 0.8],
  'wood',
  [
    pipe(0.4, 0.1, 0, 0.05, 0, { color: '#f2f2ee' }),
    pipe(0.05, 2.5, 0, 1.3, 0, { color: '#f2f2ee' }),
    pipe(0.46, 0.7, 0, 2.7, 0, { color: '#ffdf9a', look: 'shade' }),
  ],
  { density: 0.5, grip: 0.4 },
);

/** What hangs on the back wall on a nail, and the lamp under the ceiling: [x, y of the nail, z, width, height, picture]. */
export const FRAMES = [
  [-2.7, 6.6, -2.42, 1.5, 1.8, 'fish'],
  [0.1, 7.0, -2.42, 1.8, 1.5, 'cat'],
  [2.8, 6.4, -2.42, 1.3, 1.7, 'sun'],
];
export const PENDANT = { x: 1.2, z: 0.1, cord: 1.25, r: 0.55 };

/** Her height without ears, and her outline as balls [x, y, z, r] of a cat of height 1; nothing gets closer. */
export const TALL = 2.1;
export const BODY = [
  [0, 0.42, -0.02, 0.22],
  [0, 0.22, -0.02, 0.21],
  [0.14, 0.16, -0.02, 0.17],
  [-0.14, 0.16, -0.02, 0.17],
  [0.12, 0.08, 0.17, 0.11],
  [-0.12, 0.08, 0.17, 0.11],
  [-0.2, 0.06, -0.12, 0.09],
  [-0.31, 0.06, 0.03, 0.09],
  [-0.28, 0.06, 0.17, 0.09],
  [-0.14, 0.06, 0.27, 0.09],
  [0.02, 0.06, 0.27, 0.09],
  [0.08, 0.77, 0.05, 0.26],
  [-0.08, 0.77, 0.05, 0.26],
  [0.19, 1.01, 0, 0.08],
  [-0.19, 1.01, 0, 0.08],
];
/** Which of the takes from takes.mjs the film shows. */
export const TAKE = 19;
/** All that moves her in the whole film: a little push at the very end. */
export const NUDGE = STOP - 0.15;
export const slide = (t) => 0.16 * smooth(NUDGE, NUDGE + 0.12, t);

/** The clock of the music: it goes faster when the room does, but never as much. beat(t) counts from the start of the film. */
const PER = 1 / 240;
const CLOCK = [0];
for (let i = 1; i * PER <= STOP + PER; i++) {
  const speed = (angle(i * PER) - angle((i - 1) * PER)) / PER;
  CLOCK.push(CLOCK[i - 1] + 2.35 * Math.sqrt(speed / 24) * PER);
}
export const BEATS = CLOCK.at(-1);
/** When beat n sounds; undefined when the room has stopped before it. */
export function when(n) {
  if (n >= BEATS) return undefined;
  let [a, b] = [0, CLOCK.length - 1];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (CLOCK[m] <= n) a = m;
    else b = m;
  }
  return (a + (n - CLOCK[a]) / (CLOCK[b] - CLOCK[a] || 1)) * PER;
}
