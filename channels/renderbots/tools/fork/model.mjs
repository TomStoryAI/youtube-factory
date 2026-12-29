/**
 * The hamster and the tuning forks: every fork is twice as big as the last one, so it sounds one octave lower.
 * One unit is 4 cm; the hamster is two units high. The camera looks along -z. Times, places and sizes, no drawing.
 */
export const SECONDS = 21.8;
export const METRE = 25;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A fork of height 1: stem from the ground, then the U. Real steel of this shape at 5.2 cm sounds close to 4096 Hz. */
export const FORK = { stem: 0.026, bend: 0.4, wide: 0.1, thick: 0.062, deep: 0.075 };
/** Hertz of a steel fork: 840 * thickness / length² (metres), the first way a bar swings that is held at one end. */
export const pitch = (metres) => (840 * FORK.thick * metres) / (0.5 * metres) ** 2;

/** When his nose touches the fork. */
export const TOUCH = [0.14, 1.65, 2.95, 4.2, 5.6, 7.1, 8.75, 10.6, 13.6];

export const RUMBLE = 15.65;
export const REVEAL = [17.3, 18.2];
export const PAW = 19.55;
export const BOOP = 20.35;
/** How long he stays after the touch. */
const STAY = [0.95, 0.85, 0.8, 0.95, 1.0, 1.1, 1.25, 1.25];

/** What the picture shows him from: at every fork the direction of his nose, 90° = to the right. */
const YAW = [66, 66, 66, 68, 70, 74, 80, 86, 90].map((x) => (x * Math.PI) / 180);
/** From his middle to the tip of his nose. */
export const REACH = 1.5;
/** Where the row stands seen from the first picture: sideways, per depth. */
const SIDE = [0, 0.16, -0.13, 0.2, -0.17, 0.07, -0.02, -0.24, 0.02];
const FIRST = 1.3;

export const FORKS = TOUCH.map((at, i) => {
  const high = FIRST * 2 ** i;
  const depth = 1.75 * (high - FIRST) + 2.6 * i;
  const n = [Math.sin(YAW[i]), Math.cos(YAW[i])];
  // He touches a tine of the first two, the stem of all others.
  const r = i < 2 ? FORK.wide * high : FORK.stem * high;
  const centre = i
    ? [SIDE[i] * (depth + 8), 0, -depth]
    : [n[0] * (r + REACH), 0, n[1] * (r + REACH)];
  return {
    i,
    at,
    high,
    r,
    n,
    yaw: YAW[i],
    hertz: 4096 / 2 ** i,
    centre,
    spot: [centre[0] - n[0] * (r + REACH), 0, centre[2] - n[1] * (r + REACH)],
  };
});

/** How far a tine is bent, in fork heights. High ones are a blur, the last one can be watched. */
export function bent(f, t) {
  const go = (from, k) => {
    const d = t - from;
    return d < 0
      ? 0
      : k * Math.min(1, d * 60) * Math.exp(-d * 0.9) * Math.sin(Math.PI * 2 * f.hertz * d);
  };
  const size = 0.022 + 0.003 * f.i;
  return go(f.at, size);
}

const OFF = 0.34;
/** How far he swings out on the way to a fork, in parts of the way. */
const BOW = [0, 0.1, 0.45, 0.15, 0.4, 0.1, 0.1, 0.35, 0.1];
/** Leaning forward to touch: 0 stands back, 1 the nose is on the steel. */
const lean = (t, at, from = 0.26) =>
  smooth(at - from, at, t) * (1 - smooth(at + 0.05, at + 0.22, t));
const turnTo = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};
/** Where he is, which way he looks, how fast he runs (0 to 1). */
export function hamster(t) {
  let i = 0;
  while (i < 8 && t >= TOUCH[i] + STAY[i]) i++;
  const f = FORKS[i];
  const back = (x, k) => [
    x.spot[0] - x.n[0] * OFF * (1 - k),
    0,
    x.spot[2] - x.n[1] * OFF * (1 - k),
  ];
  const from = i ? TOUCH[i - 1] + STAY[i - 1] : -1;
  const to = f.at - 0.28;
  if (i && t < to) {
    const a = back(FORKS[i - 1], 0);
    const b = back(f, 0);
    const u = (t - from) / (to - from);
    const k = i > 5 ? u ** 2 * (3 - 2 * u) : u * u * (2 - u) * 0.5 + u * 0.5;
    // A bow, so that he always comes from the side of the fork he will touch.
    const far = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const via = [0, 2].map((j) => b[j] - f.n[j >> 1] * far * BOW[i]);
    const on = (x) => [
      (1 - x) ** 2 * a[0] + 2 * x * (1 - x) * via[0] + x * x * b[0],
      0,
      (1 - x) ** 2 * a[2] + 2 * x * (1 - x) * via[1] + x * x * b[2],
    ];
    const [p, q] = [on(clamp(k - 0.01)), on(clamp(k + 0.01))];
    const way = Math.atan2(q[0] - p[0], q[2] - p[2]);
    let yaw = turnTo(FORKS[i - 1].yaw, way, smooth(0, 0.18, t - from));
    yaw = turnTo(yaw, f.yaw, smooth(to - 0.16, to, t));
    return {
      i,
      at: on(k),
      yaw,
      run: smooth(0, 0.08, t - from) * (1 - smooth(to - 0.08, to, t)),
    };
  }
  const k = lean(t, f.at);
  let yaw = f.yaw;
  if (i === 8) yaw = turnTo(yaw, 0.32, smooth(15.75, 16.2, t));
  return { i, at: back(f, k), yaw, run: 0, lean: k };
}

/** The camera, relative to the hamster and in units of the zoom. The world is drawn 1/zoom as big. */
const CLOSE = { off: [-0.9, 2.1, 7.6], look: [0.62, 1.75, 0], fov: 46 };
const key = (at, zoom, more = {}) => ({ at, zoom, ...CLOSE, ...more });
const KEYS = [
  key(0, 0.92),
  key(1.05, 0.92),
  key(1.45, 1.02),
  key(2.45, 1.02),
  key(2.8, 1.12),
  key(3.7, 1.12),
  key(4.05, 1.22),
  key(5.1, 1.18),
  key(5.45, 1.32),
  key(6.55, 1.28),
  key(6.95, 1.45),
  key(8.15, 1.35),
  key(8.6, 1.6),
  key(9.95, 1.5),
  key(10.45, 1.7),
  key(11.8, 1.6),
  // The whole row, then down to him again.
  key(12.5, 74, { off: [-3.4, 1.5, 6.6], look: [0.35, 1.75, 0], fov: 58 }),
  key(12.95, 74, { off: [-3.4, 1.5, 6.6], look: [0.35, 1.75, 0], fov: 58 }),
  key(13.5, 1.3, { off: [-1.6, 2, 7.8], look: [0.35, 1.7, 0] }),
  key(14.0, 1.3, { off: [-1.6, 2, 7.8], look: [0.35, 1.7, 0] }),
  // Up the last fork: it swings, and nothing is heard.
  key(14.55, 26, { off: [-4.6, 0.6, 9.6], look: [0.3, 6.5, 0], fov: 62 }),
  key(15.15, 26, { off: [-4.6, 0.6, 9.6], look: [0.3, 6.5, 0], fov: 62 }),
  key(15.5, 1.08, { off: [-1.4, 1.9, 7.4], look: [0.25, 1.5, 0] }),
  key(15.7, 1.08, { off: [-1.4, 1.9, 7.4], look: [0.25, 1.5, 0] }),
  key(16.3, 0.95, { off: [-0.5, 1.7, 7.2], look: [0, 1.75, 0] }),
  key(REVEAL[0], 0.92, { off: [-0.5, 1.6, 7.2], look: [0, 1.75, 0] }),
  key(REVEAL[1], 1.3, { off: [-0.4, 1.5, 8.4], look: [0, 3.5, 0], fov: 52 }),
  key(19.6, 1.24, { off: [-0.4, 1.5, 8.4], look: [0, 3.5, 0], fov: 52 }),
  key(BOOP, 1.0, { off: [-0.4, 1.5, 7.8], look: [-0.1, 2.75, 0], fov: 48 }),
  key(SECONDS, 0.86, { off: [-0.4, 1.7, 7.6], look: [0, 2.0, 0], fov: 46 }),
];
export function camera(t) {
  let n = 0;
  while (n < KEYS.length - 2 && t >= KEYS[n + 1].at) n++;
  const [a, b] = [KEYS[n], KEYS[n + 1]];
  const k = smooth(a.at, b.at, t);
  const mix = (x, y) => x.map((p, j) => lerp(p, y[j], k));
  const h = hamster(t).at;
  // It does not follow every little lean.
  return {
    zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)),
    centre: h,
    off: mix(a.off, b.off),
    look: mix(a.look, b.look),
    fov: lerp(a.fov, b.fov, k),
  };
}

/** The cat: five units to one of hers. She sits behind him. */
export const CAT = 5;
export const CATPLACE = [FORKS[8].spot[0] - OFF + 1.6, 0, FORKS[8].spot[2] - 1.35];
export const PURR = 27;
/** Loudness of the purr: out, in, out. */
export const purr = (t) =>
  t < RUMBLE || t > BOOP + 0.05
    ? 0
    : smooth(RUMBLE, RUMBLE + 0.5, t) *
      (0.72 + 0.28 * Math.cos(((t - RUMBLE - 0.5) / 1.5) * Math.PI * 2)) *
      (1 - smooth(BOOP - 0.12, BOOP, t));
