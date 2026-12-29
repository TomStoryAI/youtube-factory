/**
 * The magnet: every press makes it ten times stronger. Times, places and sizes, no drawing.
 * y = 0 is the table top; about one unit is the width of the cat. The camera looks along -z.
 */
export const SECONDS = 20.4;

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

/** The poles point down; their faces are at y = MAGNET[1]. */
export const MAGNET = [-0.1, 3.75, -0.95];
export const POLE = { at: 0.52, wide: 0.36, deep: 0.4, tall: 0.75 };
export const BUTTON = [0.62, 0, 0.18];

/** When the button goes down, and what the wall counter says from then on. The last press is the cucumber's. */
export const PRESSES = [0.02, 1.8, 3.4, 5.1, 7.1, 9.4, 11.9, 14.2, 17.3];
export const POWER = [
  'x1',
  'x10',
  'x100',
  'x1,000',
  'x10,000',
  'x100,000',
  'x1,000,000',
  'x10,000,000',
  'x100,000,000',
];
/** How hard everything trembles, 0 to 1. */
export const force = (t) => {
  let k = 0;
  PRESSES.forEach((p, i) => {
    if (t >= p) k = (i + 1) / PRESSES.length;
  });
  return k;
};

/**
 * What flies: from where, when, how long, to where; turn = rotation x, y, z at the end, spin = turns on the way,
 * half = half width, height, depth of the box it fills around its middle.
 */
const [mx, my, mz] = MAGNET;
const front = mz + POLE.deep / 2;
const clips = Array.from({ length: 14 }, (_, i) => {
  const right = i % 2;
  const n = i >> 1;
  const low = n < 4;
  return {
    id: 'clip',
    n: i,
    from: [0.05 + 0.5 * (hash(i, 1) - 0.5) * 2 + 0.15, 0.02, 0.35 + 0.3 * hash(i, 2)],
    lies: [Math.PI / 2, 0, hash(i, 3) * 6],
    at: -0.38 + 0.055 * i,
    long: 0.5,
    to: low
      ? [
          mx + (right ? POLE.at : -POLE.at) + (n - 1.5) * 0.12,
          my - 0.23,
          mz - 0.08 + 0.16 * ((n % 2) - 0.5),
        ]
      : [
          mx + (right ? POLE.at : -POLE.at) + (n - 5) * 0.14,
          my + 0.2 + 0.05 * (n % 2),
          front + 0.03,
        ],
    turn: [0, low ? 1.2 * (hash(i, 4) - 0.5) : 0, (hash(i, 5) - 0.5) * 0.7],
    spin: [1 + (i % 3), 1, 0],
    half: [0.075, 0.23, 0.025],
  };
});
export const THINGS = [
  ...clips,
  {
    id: 'spoon',
    from: [-3.4, 0.6, -0.4],
    at: 1.88,
    long: 0.42,
    to: [mx - 0.62, my - 0.6, mz + 0.13],
    turn: [0, 0.2, 0.05],
    spin: [0, 0, -2],
    big: 1.3,
    half: [0.13, 0.6, 0.06],
  },
  {
    id: 'knife',
    from: [3.6, 1.6, 0.35],
    at: 2.08,
    long: 0.42,
    to: [mx + 0.58, my - 0.6, mz + 0.13],
    turn: [0, 0, -0.05],
    spin: [0, 0, 2],
    big: 1.3,
    half: [0.08, 0.6, 0.04],
  },
  {
    id: 'fork',
    from: [-3.4, 2.4, 0.1],
    at: 2.3,
    long: 0.42,
    to: [mx - 0.33, my - 0.6, mz + 0.13],
    turn: [0, -0.15, -0.04],
    spin: [0, 0, -2],
    big: 1.3,
    half: [0.09, 0.6, 0.05],
  },
  {
    id: 'pan',
    from: [-4, 0.8, -1.6],
    at: 3.5,
    long: 0.55,
    to: [mx - 1.16, my + 0.62, mz + 0.05],
    turn: [Math.PI / 2 - 0.12, 0, 0.5],
    spin: [0, 0, 2],
    half: [0.5, 0.08, 0.5],
  },
  {
    id: 'pot',
    from: [4, 0.4, -1.4],
    at: 3.85,
    long: 0.55,
    to: [mx + 1.12, my + 0.55, mz + 0.02],
    turn: [0.35, 0, 0.12],
    spin: [0, 0, -1],
    half: [0.42, 0.32, 0.42],
  },
  {
    id: 'fridge',
    from: [5.6, 0.45, -2.2],
    at: 5.2,
    long: 0.95,
    to: [mx + 2.36, my - 0.42, mz - 0.3],
    turn: [0, -0.12, 0.09],
    spin: [0, 0, 0],
    half: [0.72, 1.6, 0.66],
  },
  {
    id: 'taxi',
    from: [-1.1, 5, -20],
    at: 7.2,
    long: 1.2,
    to: [-1.28, 5.62, -3.86],
    turn: [0.1, Math.PI / 2, 0],
    spin: [0, 0, 0],
    // Its long side is x before it is turned towards us.
    half: [2.45, 0.68, 0.92],
  },
  {
    id: 'ship',
    from: [1, -2.2, -21],
    at: 9.5,
    long: 1.4,
    to: [0.62, 0.55, -2.62],
    turn: [-0.2, 0, 0],
    spin: [0, 0, 0],
    // Its stem is the origin; it reaches back.
    half: [1.7, 1.75, 4],
  },
  {
    id: 'ufo',
    from: [-7, 3.6, -1.9],
    at: 12,
    long: 1.05,
    to: [-1.9, 2.95, -1.85],
    turn: [0.24, 0, 0.2],
    spin: [0, 0, 0],
    half: [0.95, 0.2, 0.95],
  },
];
export const by = Object.fromEntries(THINGS.filter((x) => x.id !== 'clip').map((x) => [x.id, x]));
/** Blows in the order in which they happen: [moment, how hard 0 to 1, name]. */
export const HITS = THINGS.map((x) => [
  x.at + x.long,
  {
    clip: 0.02,
    spoon: 0.1,
    knife: 0.1,
    fork: 0.1,
    pan: 0.25,
    pot: 0.25,
    fridge: 0.6,
    taxi: 0.9,
    ufo: 0.8,
  }[x.id] ?? 1,
  x.id,
]).sort((a, b) => a[0] - b[0]);

/** Way flown, 0 to 1: slow at first, then faster and faster, like everything that comes near a magnet. */
export const flown = (x, t) => clamp((t - x.at) / x.long) ** 2.4;
/** It bounces back a little and sticks. */
export const bounce = (x, t) => {
  const d = t - x.at - x.long;
  return d <= 0 ? 0 : Math.abs(Math.sin(d * 24)) * Math.exp(-d * 13);
};
/** Everything that sticks trembles after a blow. */
export const shudder = (t) =>
  HITS.reduce((s, [at, hard]) => {
    const d = t - at;
    return d > 0 && d < 1.2 ? s + hard * Math.exp(-d * 7) : s;
  }, 0);

/** Where the middle of a thing is; before it is called it lies or waits out of sight. */
export function spot(x, t) {
  const k = flown(x, t);
  const u = clamp((t - x.at) / x.long);
  const high = x.id === 'clip' ? 0.25 : ['ship', 'taxi', 'ufo'].includes(x.id) ? 0 : 0.4;
  const p = x.from.map((a, i) => lerp(a, x.to[i], k));
  p[1] += high * Math.sin(Math.PI * k) * (1 - u * 0.3);
  const back = bounce(x, t) * { fridge: 0.1, taxi: 0.16, ship: 0.12, ufo: 0.12 }[x.id] || 0;
  const way = [0, 1, 2].map((i) => x.to[i] - x.from[i]);
  const long = Math.hypot(...way);
  return p.map((a, i) => a - (way[i] / long) * back);
}

// ---- The surprise: the smallest thing in the room is the bell on her own collar.
export const DING = 14.8;
export const LIFT = 15.2;
export const STUCK = 15.8;
/** How far the cat is from her seat: 0 sits, 1 hangs. */
export const lifted = (t) => clamp((t - LIFT) / (STUCK - LIFT)) ** 2.4;
/** The way from her seat to where the bell sticks. */
export const HANG = [-0.36, 2.42, 0.92];
/** Forward first, then up: past the spoon, not through it. */
export const carried = (t) => {
  const k = lifted(t);
  return [HANG[0] * k, HANG[1] * k, HANG[2] * smooth(0, 0.22, k)];
};
export const swing = (t) => {
  const d = t - STUCK;
  return d < 0 ? 0 : 0.3 * Math.cos(d * 5.2) * Math.exp(-d * 0.75);
};
/** How far the bell stands away from her chest: it knows it first. */
export const tug = (t) => {
  if (t > DING) return smooth(DING, DING + 0.12, t);
  const near = (at, k) => k * smooth(at, at + 0.1, t) * (1 - smooth(at + 0.45, at + 0.7, t));
  return (
    near(PRESSES[3], 0.25) + near(PRESSES[4], 0.4) + near(PRESSES[5], 0.55) + near(PRESSES[6], 0.7)
  );
};

// ---- Cucumbers are not magnetic.
export const OPEN = 16.3;
export const CUCUMBER = { from: [1.72, 3.05, 0.2], at: 16.6, hit: PRESSES[8] };
export function cucumber(t) {
  const { from, at, hit } = CUCUMBER;
  const long = hit - at;
  const land = [BUTTON[0], 0.3, BUTTON[2]];
  const g = (2 * (from[1] - land[1])) / long ** 2;
  const d = t - at;
  if (d < 0) return { p: from, turn: 0 };
  if (d < long)
    return {
      p: [
        lerp(from[0], land[0], d / long),
        from[1] - (g * d * d) / 2,
        lerp(from[2], land[2], d / long),
      ],
      turn: (d / long) * Math.PI * 2,
    };
  // It hops off the button, over the edge of the table.
  const e = d - long;
  return {
    p: [land[0] + 0.7 * e, land[1] + 2.6 * e - 5.5 * e * e, land[2] + 1.6 * e],
    turn: Math.PI * 2 + e * 5,
  };
}

// ---- And then it wants what the film is seen on.
export const PHONE = 18;
export const GRAB = 18.9;
export const CLUNK = 19.88;
/** 0 to 1: the camera is torn towards the magnet. */
export const torn = (t) => clamp((t - GRAB) / (CLUNK - GRAB)) ** 2.6;
/** Before that it only twitches. */
export const twitch = (t) =>
  [18.05, 18.38, 18.66].reduce((s, at, i) => {
    const d = t - at;
    return d > 0 ? s + (0.35 + 0.3 * i) * Math.exp(-d * 8) * Math.min(1, d * 25) : s;
  }, 0);

/** Camera: moment, where from, what it looks at. */
const VIEWS = [
  [0, [0.32, 2.4, 11.2], [0.05, 2.5, -0.2]],
  [1.8, [0.3, 2.4, 10.9], [0.05, 2.56, -0.2]],
  [2.4, [0.3, 2.5, 12.6], [0, 2.7, -0.5]],
  [5, [0.3, 2.5, 12.3], [0, 2.7, -0.5]],
  [5.9, [0.3, 2.4, 15.2], [0.25, 2.95, -0.8]],
  [7.3, [0.3, 2.4, 14.9], [0.25, 2.95, -0.8]],
  [8.6, [0.2, 2.4, 15.9], [0.05, 3.05, -0.8]],
  [13.9, [0.2, 2.4, 15.6], [0.05, 3, -0.8]],
  [14.75, [0.1, 2.3, 11.6], [-0.05, 2.35, -0.4]],
  [15.2, [0.1, 2.3, 11.4], [-0.05, 2.35, -0.4]],
  [15.85, [0.2, 2.8, 12.6], [0.05, 3.15, -0.4]],
  [16.4, [0.3, 2.5, 14.6], [0.3, 2.75, -0.4]],
  [17.8, [0.3, 2.5, 14.6], [0.3, 2.75, -0.4]],
  [18.4, [0.1, 2.9, 13], [0.1, 3, -0.4]],
];
/** Flies in front of the right pole. */
export const FACE = [mx + POLE.at, my + 0.75, front + 0.42];
export function camera(t) {
  let i = 0;
  while (i < VIEWS.length - 2 && t > VIEWS[i + 1][0]) i++;
  const [a, b] = [VIEWS[i], VIEWS[i + 1]];
  const k = smooth(a[0], b[0], t);
  let from = a[1].map((x, n) => lerp(x, b[1][n], k));
  let look = a[2].map((x, n) => lerp(x, b[2][n], k));
  const pull = torn(t);
  const jerk = twitch(t) * 0.09 * (1 - pull);
  const target = [FACE[0], FACE[1], FACE[2] - 1];
  from = from.map((x, n) => lerp(x, FACE[n], Math.max(pull, jerk)));
  look = look.map((x, n) => lerp(x, target[n], Math.max(smooth(0, 0.35, pull), jerk)));
  return { from, look, roll: 0.5 * pull * (1 - pull) * 4 * 0.35 + 0.05 * twitch(t) };
}
