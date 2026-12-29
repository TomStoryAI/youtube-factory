/**
 * Try to stay awake: a hamster and five soft tuning forks, every one twice as big, so one octave lower, and every tone does
 * something that calms down. One unit is 4 cm; the hamster is two units high. Times, places and sizes, no drawing.
 */
export const SECONDS = 24;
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

/** A fork of height 1: stem from the ground, then the U. */
export const FORK = { stem: 0.026, bend: 0.4, wide: 0.1, thick: 0.062, deep: 0.075 };

/** When his nose touches the fork, and when he walks on. The last one is not left on foot. */
export const TOUCH = [0.3, 4.1, 8.0, 11.7, 15.2];
export const LEAVE = [3.1, 7.05, 10.8, 14.2, 15.75];
/** The second pattern of the sand. */
export const SHIFT = TOUCH[1] + 1.45;
/** His head drops, and he jerks awake once more. */
export const NOD = 10.0;
/** He slides over the grass and softly into the cat. */
export const BUMP = 17.5;
export const PURR = 17.75;
/** Her paw comes down on him like a blanket. */
export const PAW = [20.1, 21.0];
/** Is he still awake? Yes! He shoots up and runs all the way back to the first fork: the end is the beginning. */
export const WAKE = 22.3;
export const BACK = 22.62;

const YAW = [66, 68, 70, 74, 80].map((x) => (x * Math.PI) / 180);
/** From his middle to the tip of his nose. */
export const REACH = 1.5;
const SIDE = [0, 0.13, -0.1, 0.12, -0.05];
const FIRST = 2.6;

export const FORKS = TOUCH.map((at, i) => {
  const high = FIRST * 2 ** i;
  const depth = 0.85 * (high - FIRST) + 5 * i;
  const n = [Math.sin(YAW[i]), Math.cos(YAW[i])];
  // He touches a tine of the first one, the stem of all others.
  const r = i < 1 ? FORK.wide * high : FORK.stem * high;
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
    hertz: 512 / 2 ** i,
    centre,
    spot: [centre[0] - n[0] * (r + REACH), 0, centre[2] - n[1] * (r + REACH)],
  };
});

/** What each tone moves: it lies in front of him. r is how much room it needs. */
export const THINGS = [
  { name: 'water', r: 1.42 },
  { name: 'sand', r: 1.5 },
  { name: 'jelly', r: 1.05 },
].map((o, i) => ({
  ...o,
  at: [FORKS[i].spot[0] + [-0.52, -0.46, 0.5][i], 0, FORKS[i].spot[2] + 2.95],
}));

export const BLOWBALLS = [
  [-1.6, 2.3, 1.2],
  [1.2, 2.6, 1.0],
  [1.55, 1.5, 1.7],
].map(([x, z, h]) => [FORKS[3].spot[0] + x, FORKS[3].spot[2] + z, h]);

/** The cat: five units to one of hers. She has been sitting there all the time. */
export const CAT = 5;
const LAST = FORKS[4].spot;
/** Where he comes to rest: between her front paws. */
export const REST = [LAST[0] - 4.6, 0, LAST[2] + 1.6];
export const CATPLACE = [REST[0] + 0.92, 0, REST[2] + 0.2];

/** How far a tine is bent, in fork heights. */
export function bent(f, t) {
  const d = t - f.at;
  return d < 0
    ? 0
    : (0.018 + 0.003 * f.i) *
        Math.min(1, d * 60) *
        Math.exp(-d * 0.7) *
        Math.sin(Math.PI * 2 * f.hertz * d);
}
/** How strongly the tone of fork i is heard and felt, 0 to 1. */
export const tone = (i, t) => {
  const d = t - TOUCH[i];
  return d < 0 ? 0 : Math.min(1, d * 30) * Math.exp(-d * 0.62);
};

/** The meter: it falls with every tone, once he fights back, and it never helps. */
export function awake(t) {
  const STEPS = [
    [0, 1],
    [TOUCH[0] + 0.3, 1],
    [LEAVE[0], 0.84],
    [TOUCH[1] + 0.2, 0.82],
    [LEAVE[1], 0.61],
    [TOUCH[2] + 0.2, 0.58],
    [NOD, 0.24],
    [NOD + 0.22, 0.66],
    [LEAVE[2], 0.6],
    [TOUCH[3] + 0.2, 0.5],
    [LEAVE[3], 0.25],
    [TOUCH[4], 0.21],
    [BUMP, 0.08],
    [19.6, 0.01],
    [20.3, 0],
    [WAKE, 0],
    [WAKE + 0.42, 1],
    [SECONDS, 1],
  ];
  let n = 0;
  while (n < STEPS.length - 2 && t >= STEPS[n + 1][0]) n++;
  const [a, b] = [STEPS[n], STEPS[n + 1]];
  return lerp(a[1], b[1], smooth(a[0], b[0], t));
}

/** How far he stands from the fork, and how much of it is left when the hammer hits. */
const OFF = 0.6;
export const GAP = OFF / 2;
const lean = (t, at) => smooth(at - 0.24, at, t) * (1 - smooth(at + 0.06, at + 0.36, t));
const turnTo = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};
/** When he looks at the thing, his body turns to it. */
const FRONT = 0.16;
const back = (f, k) => [f.spot[0] - f.n[0] * OFF * (1 - k), 0, f.spot[2] - f.n[1] * OFF * (1 - k)];

/** The way home. He arrives a moment after the film has started again. */
function home(t) {
  const end = SECONDS + TOUCH[0] - 0.26;
  const u = clamp((t - BACK) / (end - BACK));
  const k = u * u * (3 - 2 * u);
  const f = FORKS[0];
  const b = back(f, 0);
  // Straight out between her paws, then left of everything that stands in the meadow.
  const p1 = [REST[0] - 3, REST[2] + 20];
  const p2 = [b[0] - 9, b[2] - 12];
  const on = (x) =>
    [0, 1].map(
      (j) =>
        (1 - x) ** 3 * REST[j * 2] +
        3 * x * (1 - x) ** 2 * p1[j] +
        3 * x * x * (1 - x) * p2[j] +
        x ** 3 * b[j * 2],
    );
  const [p, q] = [on(clamp(k - 0.01)), on(clamp(k + 0.01))];
  const way = Math.atan2(q[0] - p[0], q[1] - p[1]);
  const [x, z] = on(k);
  return {
    i: t < SECONDS ? 4 : 0,
    at: [x, 0, z],
    yaw: turnTo(turnTo(0.05, way, smooth(0, 0.2, t - BACK)), f.yaw, smooth(end - 0.2, end, t)),
    run: smooth(0, 0.12, t - BACK) * (1 - smooth(end - 0.12, end, t)),
    lean: 0,
  };
}

/** Where he is, which way he looks, how fast he runs (0 to 1). */
export function hamster(t) {
  if (t >= BACK) return home(t);
  if (t < TOUCH[0] - 0.26) return home(t + SECONDS);
  let i = 0;
  while (i < 4 && t >= LEAVE[i]) i++;
  const f = FORKS[i];
  const to = f.at - 0.26;
  if (i && t < to) {
    const from = LEAVE[i - 1];
    const a = back(FORKS[i - 1], 0);
    const b = back(f, 0);
    const u = (t - from) / (to - from);
    const k = u * u * (3 - 2 * u);
    // Out to the left and in again, around the things that stand in front of the forks.
    const far = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const p1 = [a[0] - 2.4, a[2] - 0.16 * far];
    const p2 = [b[0] - 5.6, b[2] + 0.1 * far];
    const on = (x) =>
      [0, 1].map(
        (j) =>
          (1 - x) ** 3 * a[j * 2] +
          3 * x * (1 - x) ** 2 * p1[j] +
          3 * x * x * (1 - x) * p2[j] +
          x ** 3 * b[j * 2],
      );
    const [p, q] = [on(clamp(k - 0.01)), on(clamp(k + 0.01))];
    const way = Math.atan2(q[0] - p[0], q[1] - p[1]);
    let yaw = turnTo(FRONT, way, smooth(0, 0.22, t - from));
    yaw = turnTo(yaw, f.yaw, smooth(to - 0.16, to, t));
    const [x, z] = on(k);
    return {
      i,
      at: [x, 0, z],
      yaw,
      run: smooth(0, 0.12, t - from) * (1 - smooth(to - 0.12, to, t)),
    };
  }
  if (i === 4 && t > LEAVE[4]) {
    // Like a phone on a table: a slow half turn, then backwards into the fur.
    const u = (t - LEAVE[4]) / (BUMP - LEAVE[4]);
    const k = u >= 1 ? 1 : u * u * (3 - 2 * u);
    const a = back(f, 0);
    // Out to the front, around her paw, and backwards in between her legs.
    const on = (j, p, q) =>
      (1 - k) ** 3 * a[j] + 3 * k * (1 - k) ** 2 * p + 3 * k * k * (1 - k) * q + k ** 3 * REST[j];
    return {
      i,
      at: [on(0, a[0] + 0.9, REST[0]), 0, on(2, a[2] + 7.4, REST[2] + 6)],
      yaw: lerp(FRONT, 0.05 - Math.PI * 2, smooth(0, 1, k)),
      run: 0,
      lean: 0,
      slide: clamp((t - LEAVE[4]) * 3) * (1 - smooth(BUMP - 0.05, BUMP + 0.1, t)),
    };
  }
  return {
    i,
    at: back(f, 0.5 * lean(t, f.at)),
    yaw: turnTo(f.yaw, FRONT, smooth(f.at + 0.15, f.at + 0.65, t)),
    run: 0,
    lean: lean(t, f.at),
  };
}

/** How big he is; the hammer is measured in his own units, x to his left, z to the front. */
export const SIZE = 2.08;
/** From the paw to the middle of the head, half the length of the head, its radius. */
export const HAMMER = { long: 0.5, half: 0.11, thick: 0.085 };
const unit = (a) => a.map((x) => x / Math.hypot(...a));
const pose = (paw, up) => ({ paw, up: unit(up) });
const SHOULDER = pose([-0.42, 0.3, 0.42], [-0.35, 0.93, -0.1]);
const WIND = pose([-0.4, 0.62, 0.3], [-0.2, 0.75, -0.63]);
const ASLEEP = pose([-0.34, 0.12, 0.44], [0.42, 0.05, 0.89]);
/** Around his cheek, on the way down and up. */
const ASIDE = pose([-0.5, 0.2, 0.5], [-0.42, 0.42, 0.8]);
/** The face of the head looks to the front, as far as the handle lets it. */
const facing = (up) => unit([0, 0, 1].map((x, j) => x - up[2] * up[j]));
/** Over his head and onto the steel in front of his nose. */
const HIT = (() => {
  const up = unit([0.32, 0.31, 0.255]);
  const face = facing(up);
  const tip = [0, 0.9, (REACH + GAP) / SIZE];
  return pose(
    tip.map((x, j) => x - face[j] * HAMMER.half - up[j] * HAMMER.long),
    up,
  );
})();
const SWINGS = [
  [0, SHOULDER],
  ...TOUCH.flatMap((at) => [
    [at - (at < 1 ? 0.28 : 0.42), SHOULDER],
    [at - 0.13, WIND],
    [at, HIT],
    [at + 0.05, HIT],
    [at + 0.55, SHOULDER],
  ]),
  [BUMP + 0.3, SHOULDER],
  [BUMP + 0.95, ASIDE],
  [BUMP + 1.5, ASLEEP],
  [WAKE - 0.02, ASLEEP],
  [WAKE + 0.1, ASIDE],
  [WAKE + 0.26, SHOULDER],
  [SECONDS + 1, SHOULDER],
];
/** Where his paw is, where the handle points, where the face of the hammer looks. */
export function hammer(t) {
  let n = 0;
  while (n < SWINGS.length - 2 && t >= SWINGS[n + 1][0]) n++;
  const [[a, p], [b, q]] = [SWINGS[n], SWINGS[n + 1]];
  const u = clamp((t - a) / (b - a));
  // It is fastest when it hits.
  const k = q === HIT ? u * u : u * u * (3 - 2 * u);
  const up = unit(p.up.map((x, j) => lerp(x, q.up[j], k)));
  const paw = p.paw.map((x, j) => lerp(x, q.paw[j], k));
  const face = facing(up);
  return {
    paw,
    up,
    face,
    tip: paw.map((x, j) => x + up[j] * HAMMER.long + face[j] * HAMMER.half),
  };
}

/** The camera, relative to the hamster and in units of the zoom. The world is drawn 1/zoom as big. */
const DOWN = { off: [-0.35, 5.2, 8.6], look: [0.02, 0.8, 1.3], fov: 47 };
const RUN = { off: [-1.7, 1.5, 8.2], look: [0.5, 2.0, 0], fov: 52 };
const key = (at, zoom, more = DOWN) => ({ at, zoom, ...more });
const KEYS = [
  key(0, 0.88, { off: [-0.1, 3.6, 8.9], look: [0.85, 1.3, 0.9], fov: 47 }),
  key(0.5, 0.88, { off: [-0.1, 3.6, 8.9], look: [0.85, 1.3, 0.9], fov: 47 }),
  key(1.3, 0.8),
  key(2.9, 0.76),
  key(3.55, 1.25, RUN),
  key(4.2, 0.95),
  key(5.0, 0.84),
  key(6.9, 0.8),
  key(7.45, 1.5, RUN),
  key(8.1, 0.95),
  key(8.8, 0.88, { off: [-0.5, 3.4, 8.6], look: [0.78, 1.2, 1.0], fov: 47 }),
  key(10.7, 0.84, { off: [-0.5, 3.4, 8.6], look: [0.78, 1.2, 1.0], fov: 47 }),
  key(11.2, 1.8, { ...RUN, off: [-2.8, 1.5, 8.2] }),
  key(11.8, 0.95, { off: [-0.7, 2.0, 8.0], look: [0.1, 1.7, 0.3], fov: 46 }),
  key(14.1, 0.9, { off: [-0.7, 2.0, 8.0], look: [0.1, 1.7, 0.3], fov: 46 }),
  key(14.75, 2.3, RUN),
  key(15.3, 1.0, { off: [-0.6, 2.4, 8.2], look: [0.15, 1.5, 0], fov: 46 }),
  key(16.4, 1.15, { off: [-0.3, 3.0, 8.4], look: [-0.1, 1.6, 0], fov: 48 }),
  key(BUMP, 1.12, { off: [-0.3, 2.5, 8.4], look: [0, 1.7, 0], fov: 48 }),
  key(18.7, 1.3, { off: [-0.2, 2.3, 8.6], look: [-0.15, 2.9, -0.6], fov: 50 }),
  key(20.4, 1.27, { off: [-0.2, 2.3, 8.6], look: [-0.15, 2.9, -0.6], fov: 50 }),
  key(WAKE, 1.21, { off: [-0.2, 2.3, 8.6], look: [-0.15, 2.95, -0.6], fov: 50 }),
  key(BACK, 1.1, { off: [-0.3, 2.2, 8.6], look: [0, 2.3, 0], fov: 50 }),
  key(23.3, 1.9, { off: [-0.9, 2.3, 8.4], look: [0.1, 2.2, 0], fov: 52 }),
  // The last picture is the first one.
  key(SECONDS, 0.88, { off: [-0.1, 3.6, 8.9], look: [0.85, 1.3, 0.9], fov: 47 }),
];
export function camera(t) {
  let n = 0;
  while (n < KEYS.length - 2 && t >= KEYS[n + 1].at) n++;
  const [a, b] = [KEYS[n], KEYS[n + 1]];
  const k = smooth(a.at, b.at, t);
  const mix = (x, y) => x.map((p, j) => lerp(p, y[j], k));
  return {
    zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)),
    centre: hamster(t).at,
    off: mix(a.off, b.off),
    look: mix(a.look, b.look),
    fov: lerp(a.fov, b.fov, k),
  };
}

/** Loudness of the purr; it stops when he shoots up. */
export const purr = (t) => smooth(PURR, PURR + 0.25, t) * (1 - smooth(WAKE - 0.03, WAKE + 0.2, t));

/** A point of the plate where the metal stands still: the sand walks there and stays. */
export const still = (n, m, x, y) =>
  Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) -
  Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
/** Two patterns of a square plate that is held in the middle, x and y from -1 to 1. */
export const PATTERNS = [
  [0.5, 1.5],
  [1.5, 2.5],
];
export function settle(pattern, x, y) {
  const [n, m] = PATTERNS[pattern];
  const f = (a, b) => still(n, m, a, b);
  for (let k = 0; k < 160; k++) {
    const h = 0.003;
    const here = f(x, y);
    const [gx, gy] = [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
    const g = gx * gx + gy * gy + 0.25;
    x = clamp(x - (0.5 * here * gx) / g, -0.96, 0.96);
    y = clamp(y - (0.5 * here * gy) / g, -0.96, 0.96);
  }
  return [x, y];
}
