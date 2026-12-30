/** Everything of the film "Every Firework Is 10x Bigger" that picture and sound share. Metres; the cat sits at 0, 0, 0. */
import { clamp, hash, lerp, smooth } from '../snow/model.mjs';

export { clamp, hash, lerp, smooth };

/** The camera flies out so that the picture gets ten times wider in this time, from the first to the last picture. */
export const STEP = 1.5;
/** Fourteen times ten: then the solar system is a spark on the sparkler, and the film starts anew. */
export const STEPS = 14;
export const SECONDS = STEP * STEPS;
export const LENGTH = 22;
export const WIDE = 0.86;
/** The first picture is closer than the flight starts: 60 cm wide, for the face, the paw and the fuse. */
export const CLOSE = 0.6;
const START = STEP * Math.log10(CLOSE / WIDE);
/** The last moment of the flight: the picture of the bigger world is the first one. */
export const END = SECONDS + START;
/** The camera hardly moves while the fuse burns, flies, and comes to rest again on the cat. Seconds of the film. */
const SLOW = 0.07;
const GO = [1.65, 2.3];
const REST = [LENGTH - 0.8, LENGTH - 0.2];
const FAST = SLOW + (SECONDS - SLOW * LENGTH) / ((REST[0] + REST[1] - GO[0] - GO[1]) / 2);
const ramp = ([from, to], t) => {
  const u = clamp((t - from) / (to - from));
  return (to - from) * (u ** 3 - u ** 4 / 2) + Math.max(0, t - to);
};
/** clock() turns the time of the film into the time of the flight, real() turns it back. */
export function clock(t) {
  const round = Math.floor(t / LENGTH);
  const at = t - round * LENGTH;
  return round * SECONDS + START + SLOW * at + (FAST - SLOW) * (ramp(GO, at) - ramp(REST, at));
}
export function real(t) {
  let [a, b] = [((t - START) / SECONDS) * LENGTH - 3, ((t - START) / SECONDS) * LENGTH + 3];
  for (let i = 0; i < 45; i++) {
    const m = (a + b) / 2;
    if (clock(m) < t) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
export const WORLD = 10 ** STEPS;
/** How wide the picture is, in metres. */
export const width = (t) => WIDE * 10 ** (t / STEP);

/** One unit of the cat in metres. */
export const CAT = 0.21;
/** The paw, the length of the stick, and where it points at `t` seconds of the film: down to the fuse, then up and away from it. */
export const HAND = [0.6, 1.05, 0.14];
export const STICK = 0.8;
export function stick(t) {
  const up = 8 - 14 * smooth(-0.12, TOUCH, t) + 58 * smooth(0.55, 1.05, t);
  const [e, y] = [(up * Math.PI) / 180, 0.35];
  const back = 0.12 * smooth(0.55, 1.05, t);
  const hand = [HAND[0] - back, HAND[1] + back, HAND[2]];
  const dir = [Math.cos(e) * Math.cos(y), Math.sin(e), Math.cos(e) * Math.sin(y)];
  return { hand, dir, tip: hand.map((x, i) => x + STICK * dir[i]) };
}
/** Seconds of the film: the fuse catches, the small rocket jumps, it goes off, the big fuse burns, the big rocket leaves. */
export const TOUCH = 0.28;
export const JUMP = 1.0;
export const POP = 1.2;
export const NEXT = 1.34;
export const LEAVE = 1.85;
export const tip = stick(0).tip.map((x) => x * CAT);
/** The small rocket stands in a bottle; the big one is exactly ten times as big in every direction. Units of the cat: r, high. */
export const SMALL = { r: 0.085, high: 0.65 };
export const BIG = { r: 0.85, high: 6.5 };
const end = stick(TOUCH).tip;
export const BOTTLE = [end[0] + 0.23, 0, end[2] + 0.01];
/** The bottoms of the two rockets. */
export const FEET = [
  [BOTTLE[0], 0.98, BOTTLE[2]],
  [2.02, 0.95, -1.75],
];
export const FUSES = [
  [end, [end[0] + 0.05, end[1] - 0.1, end[2]], [FEET[0][0] - 0.12, 0.86, end[2]], FEET[0]],
  [
    // It lies in the snow and climbs up at the end.
    [1.02, 0.04, -0.35],
    [1.3, 0.04, -0.75],
    [1.45, 0.05, -1.2],
    [1.62, 0.4, -1.5],
    [FEET[1][0] - 0.25, FEET[1][1], FEET[1][2] + 0.1],
  ],
];
/** Where the small one goes off, and how wide: 30 centimetres. */
export const PUFF = [BOTTLE[0] + 0.02, 2.25, BOTTLE[2]];
export const EARTH = 6_371_000;
/** The middle of the earth, and the sun: behind it, a little to the right. The moon is so near the way of the camera that it whizzes past. */
export const GLOBE = [0, -EARTH, 0];
export const SUN = [0.17, 0.2, -0.965].map((x, i) => x * 1.496e11 + GLOBE[i]);
export const MOON = [-1.25e7, -1.9e7, 3.63e8];
/** The burning ball of the sparkler. */
export const SPARKLE = 0.3;

const names = [
  '30 CM',
  '3 M',
  '30 M',
  '300 M',
  '3 KM',
  '30 KM',
  '300 KM',
  '3,000 KM',
  '30,000 KM',
  '300,000 KM',
  '3 MILLION KM',
  '30 MILLION KM',
  '300 MILLION KM',
  '3 BILLION KM',
  '30 BILLION KM',
];
/** at: when it goes off; size: across, metres; high: where its middle is. The last one is the sparkler itself. */
export const BURSTS = names.map((name, k) => {
  const size = SPARKLE * 10 ** k;
  return {
    k,
    name,
    size,
    at: k ? STEP * Math.log10((0.75 * size) / WIDE) : 0,
    high: 0.74 * size,
    // Over the ground, then round the earth, at last round the sun.
    mid:
      k < 8
        ? // The first one goes off straight above the place where the big rocket stood.
          [k === 1 ? FEET[1][0] * CAT : 0.04 * size, 0.74 * size, -0.1 * size]
        : k < 12
          ? GLOBE
          : k < 13
            ? SUN
            : [SUN[0], SUN[1] + 0.33 * size, SUN[2]],
  };
});
/** A rocket climbs so long before it goes off. */
export const CLIMB = 0.55;
/** How long a firework can be seen. */
export const LIFE = 1.6;
/** How far a star has flown after `a` seconds, 0 to 1. */
export const flown = (a) => 1 - Math.exp(-6.5 * Math.max(0, a));
/** How bright a firework shines on the world. */
export const flash = (a) => (a < 0 || a > LIFE ? 0 : Math.min(1, a * 40) * Math.exp(-a * 2.6));

/** Where the middle of the picture is, in metres. */
const FIRST = [0.125, 0.33];
export function look(t) {
  const w = width(t);
  // First the cat, then the place where the rockets start, then the middle of the earth.
  const start = 1 - smooth(-0.1, 1.5, t);
  const end = smooth(END - 3.4, END - 0.1, t);
  const down = smooth(9.9, 11.2, t);
  const over = smooth(16.1, 17.1, t);
  const rest = [0, 0.5 * (1 - smooth(10.1, 12.6, t))];
  const first = FIRST.map((x) => x / CLOSE);
  const last = [0, 1].map((i) => (FIRST[i] - tip[i]) / CLOSE);
  const mid = [0, 1].map((i) => lerp(lerp(rest[i], first[i], start), last[i], end));
  // The last picture is the first one, seen from the tip of the sparkler.
  const to = GLOBE.map((x, i) => lerp(x * down, SUN[i], over));
  return [mid[0] * w + to[0], mid[1] * w + to[1], to[2]];
}
/** The same place in the big world, in which our solar system is the tip of the sparkler. */
export function bigger(t) {
  const [x, y, z] = look(t);
  return {
    w: width(t) / WORLD,
    look: [(x - SUN[0]) / WORLD + tip[0], (y - SUN[1]) / WORLD + tip[1], (z - SUN[2]) / WORLD],
  };
}
/** 1 on the ground, 0 in space; at the end we are back on the ground of the bigger world. */
export const air = (t) => 1 - smooth(8.2, 10, t) + smooth(END - 1.1, END - 0.3, t);

/** What the film promises, until the first firework that is bigger than her. */
const PROMISE = 'EACH ONE IS|10x BIGGER';
/** The size is written there as soon as the rocket flies; nothing while the solar system turns into a spark; at last the truth. */
export const LABELS = [
  { name: PROMISE, from: START },
  ...BURSTS.slice(1, STEPS).map(({ k, name, at }) => ({
    name,
    from: k > 1 && k < 8 ? at - CLIMB : at,
  })),
  { name: '', from: END - 0.8 },
  { name: names[0], from: END - 0.5 },
];
const now = (t) => LABELS.findLast((l) => t >= l.from) ?? LABELS[0];
export const label = (t) => now(t).name;
export const popped = (t) => {
  const { from } = now(t);
  return from > START ? 0.26 * Math.exp(-Math.max(0, t - from) * 9) : 0;
};

/** The whole world joins in: small fireworks near the ground, [x, y, z, size, when, colour], from the village to the continents. */
export function crowd() {
  const list = [];
  for (let i = 0; i < 270; i++) {
    const when = 2.15 + 8.15 * ((i + 0.6 * hash(i, 31)) / 270);
    const w = width(when);
    const size = w * (0.05 + 0.08 * hash(i, 32) ** 2);
    const z = w * (0.6 - 5.6 * hash(i, 33));
    const x = (2.35 * w - z) * 0.3 * (2 * hash(i, 34) - 1);
    const far = Math.hypot(x, z);
    const q = Math.min(1.3, far / EARTH);
    const up = size * (0.8 + 0.9 * hash(i, 35));
    const out = ((EARTH + up) * Math.sin(q)) / Math.max(far, 1e-6);
    list.push([
      x * out,
      -2 * EARTH * Math.sin(q / 2) ** 2 + up * Math.cos(q),
      z * out,
      size,
      when,
      Math.floor(5 * hash(i, 36)),
    ]);
  }
  // Out there somebody celebrates too, all around the way of the camera.
  for (let i = 0; i < 230; i++) {
    const when = 10.9 + 8 * ((i + 0.6 * hash(i, 41)) / 230);
    const w = width(when + 0.2);
    const [x, y, z] = look(when + 0.2);
    const near = 1.5 * hash(i, 42) - 0.9;
    const wide = (2.35 - near) / 2.35;
    const a = hash(i, 43) * Math.PI * 2;
    const far = 0.24 + 0.5 * hash(i, 44);
    list.push([
      x + w * wide * far * 0.75 * Math.cos(a),
      y + w * wide * far * 1.15 * Math.sin(a),
      z + w * near,
      w * wide * (0.035 + 0.07 * hash(i, 45) ** 2),
      when,
      Math.floor(5 * hash(i, 46)),
    ]);
  }
  return list;
}

// ---- What stands around the cat: [x, z, wide, deep, high, colour].
export const TOWER = [-150, -215];
export const CABINS = [
  [-13, -17, 0.5],
  [15, -22, -0.45],
  [-31, -30, 0.7],
  [36, -37, -0.5],
  [3, -46, 0.05],
];
export function town() {
  const list = [];
  for (const [step, from, to, low, high] of [
    [36, 85, 640, 8, 22],
    [88, 640, 4600, 24, 150],
  ])
    for (let x = -to; x <= to; x += step)
      for (let z = -to; z <= to; z += step) {
        const px = x + (hash(x, z) - 0.5) * step * 0.3;
        const pz = z + (hash(z, x) - 0.5) * step * 0.3;
        const far = Math.hypot(px, pz);
        if (far < from || far > to || hash(x + 9, z) < 0.18 + 0.8 * smooth(2300, 4600, far))
          continue;
        const a = hash(x + 1, z + 3);
        // Downtown lies behind the cat, not in front of it.
        const down = 0.45 + 1.2 * Math.exp(-(((pz + 900) / 800) ** 2 + (px / 900) ** 2));
        let h = low + (high - low) * a ** 2 * (step > 50 ? down : 1);
        if (pz > -0.2 * Math.abs(px)) h = Math.min(h, 0.07 * far);
        const w = step * (0.44 + 0.2 * hash(x, z + 7));
        if (h < 5 || Math.hypot(px - TOWER[0], pz - TOWER[1]) < 75) continue;
        list.push([
          px,
          pz,
          w,
          step * (0.44 + 0.2 * hash(x + 2, z)),
          h,
          Math.floor(6 * hash(z, x + 4)),
        ]);
      }
  return list;
}
export function trees() {
  const list = [];
  for (let i = 0; i < 260; i++) {
    const a = hash(i, 1) * Math.PI * 2;
    const far = 5 + 75 * hash(i, 2) ** 0.8;
    const [x, z] = [Math.sin(a) * far, Math.cos(a) * far];
    const h = 2.6 + 4.5 * hash(i, 3);
    if (z > -3 && h > 0.16 * far) continue;
    if (CABINS.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 8)) continue;
    // Free sight on the cat and its spark.
    if (Math.abs(x) < 7 && z > -24) continue;
    list.push([x, z, h]);
  }
  return list;
}

// ---- The stars of a firework: [x, y, z] of a ball with the radius 1 (or a drawing), [colour number], speed.
const ball = (i, n) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  const a = i * 2.39996;
  const s = Math.sqrt(1 - y * y);
  return [Math.cos(a) * s, y, Math.sin(a) * s];
};
/** Pictures made of dots, in a field from -1 to 1. */
const line = (points, n, closed) => {
  const all = closed ? [...points, points[0]] : points;
  const long = all.slice(1).map((p, i) => Math.hypot(p[0] - all[i][0], p[1] - all[i][1]));
  const sum = long.reduce((s, x) => s + x, 0);
  return Array.from({ length: n }, (_, i) => {
    let s = (i / (closed ? n : n - 1)) * sum;
    let k = 0;
    while (k < long.length - 1 && s > long[k]) s -= long[k++];
    const u = Math.min(1, s / long[k]);
    return [lerp(all[k][0], all[k + 1][0], u), lerp(all[k][1], all[k + 1][1], u)];
  });
};
const ring = (x, y, a, b, n) =>
  Array.from({ length: n }, (_, i) => {
    const q = (i / n) * Math.PI * 2;
    return [x + a * Math.cos(q), y + b * Math.sin(q)];
  });
const FACE = () => {
  const head = [];
  for (let i = 0; i <= 60; i++) {
    const q = -Math.PI / 2 + (i / 60) * Math.PI * 2;
    head.push([0.82 * Math.cos(q), 0.68 * Math.sin(q) - 0.12]);
  }
  const ears = [
    [
      [-0.76, 0.12],
      [-0.72, 0.92],
      [-0.26, 0.5],
    ],
    [
      [0.76, 0.12],
      [0.72, 0.92],
      [0.26, 0.5],
    ],
  ];
  return [
    [line(head, 110), 0],
    ...ears.map((e) => [line(e, 34), 0]),
    [ring(-0.32, 0, 0.13, 0.19, 24), 1],
    [ring(0.32, 0, 0.13, 0.19, 24), 1],
    [
      line(
        [
          [-0.09, -0.22],
          [0.09, -0.22],
          [0, -0.33],
        ],
        12,
        true,
      ),
      2,
    ],
    [
      line(
        [
          [-0.26, -0.44],
          [-0.13, -0.5],
          [0, -0.36],
          [0.13, -0.5],
          [0.26, -0.44],
        ],
        24,
      ),
      2,
    ],
    ...[-1, 1].flatMap((s) =>
      [0.06, -0.08].map((y) => [
        line(
          [
            [0.48 * s, -0.26 + y],
            [1.06 * s, -0.24 + 2.2 * y],
          ],
          14,
        ),
        3,
      ]),
    ),
  ];
};
const PAW = () => [
  ...[1, 0.72, 0.4].map((k) => [ring(0, -0.36, 0.5 * k, 0.4 * k, Math.round(64 * k)), 0]),
  ...[
    [-0.66, 0.16, 0.17, 0.23],
    [-0.25, 0.56, 0.18, 0.26],
    [0.25, 0.56, 0.18, 0.26],
    [0.66, 0.16, 0.17, 0.23],
  ].flatMap(([x, y, a, b]) => [
    [ring(x, y, a, b, 34), 1],
    [ring(x, y, a * 0.5, b * 0.5, 16), 1],
  ]),
];
const YEAR = () => {
  const two = [
    [0, 0.72],
    [0.14, 0.95],
    [0.42, 1],
    [0.6, 0.86],
    [0.6, 0.62],
    [0, 0],
    [0.64, 0],
  ];
  const seven = [
    [0, 1],
    [0.64, 1],
    [0.24, 0],
  ];
  const at = (p, i) =>
    p.map(([x, y]) => [(x - 0.32) * 0.64 + (i - 1.5) * 0.55 - 0.06, (y - 0.5) * 0.8]);
  return [
    [line(at(two, 0), 70), 0],
    [ring(-0.5 * 0.55 - 0.06, 0, 0.19, 0.4, 72), 1],
    [line(at(two, 2), 70), 0],
    [line(at(seven, 3), 58), 1],
  ];
};
const FISH = () => {
  // What she thinks of when she sees the sea of stars.
  const parts = [
    [
      line(
        [
          [-0.5, 0],
          [0.62, 0],
        ],
        44,
      ),
      0,
    ],
  ];
  for (const [x, h] of [
    [-0.3, 0.3],
    [-0.1, 0.4],
    [0.1, 0.4],
    [0.3, 0.32],
    [0.48, 0.2],
  ])
    parts.push([
      line(
        [
          [x - 0.08, h],
          [x, 0],
          [x - 0.08, -h],
        ],
        26,
      ),
      0,
    ]);
  parts.push([
    line(
      [
        [-0.42, 0.36],
        [-0.72, 0.3],
        [-0.97, 0],
        [-0.72, -0.3],
        [-0.42, -0.36],
      ],
      60,
      true,
    ),
    1,
  ]);
  parts.push([ring(-0.7, 0.08, 0.07, 0.07, 16), 2]);
  parts.push([
    line(
      [
        [0.62, 0],
        [0.97, 0.38],
        [0.85, 0],
        [0.97, -0.38],
      ],
      56,
      true,
    ),
    1,
  ]);
  return parts;
};
const EYES = () =>
  [-1, 1].flatMap((s) => {
    const x = 0.5 * s;
    const lid = Array.from({ length: 25 }, (_, i) => {
      const q = (i / 24) * Math.PI;
      return [x - 0.42 * Math.cos(q), 0.34 * Math.sin(q) - 0.12 * s * Math.cos(q)];
    });
    const low = lid.map(([a, b]) => [a, -b - 0.24 * s * -((a - x) / 0.42)]).reverse();
    return [
      [line([...lid, ...low], 120, true), 0],
      [ring(x, 0, 0.24, 0.27, 56), 1],
      [ring(x, 0, 0.055, 0.22, 34), 2],
    ];
  });
const MEOW = () => {
  const L = {
    M: [
      [0, 0],
      [0, 1],
      [0.38, 0.4],
      [0.76, 1],
      [0.76, 0],
    ],
    E: [
      [0.56, 1],
      [0, 1],
      [0, 0.5],
      [0.48, 0.5],
      [0, 0.5],
      [0, 0],
      [0.56, 0],
    ],
    W: [
      [0, 1],
      [0.2, 0],
      [0.42, 0.62],
      [0.64, 0],
      [0.84, 1],
    ],
  };
  const at = (p, x) => p.map(([a, b]) => [x + a * 0.55, (b - 0.5) * 0.72]);
  return [
    [line(at(L.M, -0.96), 84), 0],
    [line(at(L.E, -0.43), 78), 1],
    [ring(0.18, 0, 0.21, 0.36, 72), 2],
    [line(at(L.W, 0.49), 88), 3],
  ];
};
const drawn = (parts) =>
  parts.flatMap(([points, colour]) =>
    points.map(([x, y]) => ({ dir: [x, y, 0], colour, sharp: 1 })),
  );

/** What goes up: the stars, their colours, how long their tails are, how much they fall. */
export function shell(k) {
  const many = (n, colour, speed = () => 1) =>
    Array.from({ length: n }, (_, i) => {
      const s = speed(i);
      return { dir: ball(i, n).map((x) => x * s), colour, sharp: 0 };
    });
  const KINDS = {
    1: {
      stars: many(260, 0, (i) => 0.75 + 0.3 * hash(i, 1)),
      tint: ['#ff4b5c'],
      tail: 0.1,
      fall: 0.1,
    },
    2: {
      stars: [...many(300, 0, (i) => 0.94 + 0.1 * hash(i, 2)), ...many(120, 1, () => 0.5)],
      tint: ['#3fa2ff', '#ffffff'],
      tail: 0.07,
      fall: 0.08,
    },
    3: {
      stars: many(360, 0, (i) => 0.8 + 0.25 * hash(i, 3)),
      tint: ['#ffb43c'],
      tail: 0.3,
      fall: 0.3,
    },
    4: {
      stars: drawn(FACE()),
      tint: ['#ff9a2e', '#5dff7a', '#ff7ab8', '#ffffff'],
      tail: 0.04,
      fall: 0.03,
    },
    5: {
      stars: [
        ...many(280, 0),
        ...Array.from({ length: 170 }, (_, i) => {
          const q = (i / 170) * Math.PI * 2;
          return {
            dir: [1.02 * Math.cos(q), 0.3 * Math.sin(q), 0.98 * Math.sin(q)],
            colour: 1,
            sharp: 1,
          };
        }),
      ].map((s) => (s.colour === 0 ? { ...s, dir: s.dir.map((x) => x * 0.66) } : s)),
      tint: ['#c65bff', '#6dffd2'],
      tail: 0.09,
      fall: 0.06,
    },
    6: { stars: drawn(PAW()), tint: ['#ff4f9e', '#ff9ad0'], tail: 0.04, fall: 0.03 },
    7: { stars: drawn(YEAR()), tint: ['#ffd23c', '#ffffff'], tail: 0.04, fall: 0.02 },
    8: {
      stars: many(520, 0, (i) => 0.55 + 0.5 * hash(i, 8)).map((s, i) => ({ ...s, colour: i % 3 })),
      tint: ['#ffcf5a', '#ff5a6e', '#58b6ff'],
      tail: 0.16,
      fall: 0,
    },
    9: { stars: drawn(FISH()), tint: ['#8fe3ff', '#4d9bff', '#ffffff'], tail: 0.04, fall: 0 },
    10: {
      stars: [0, 1, 2].flatMap((r) =>
        Array.from({ length: 150 }, (_, i) => {
          // A ball of wool, wound three ways.
          const q = (i / 150) * Math.PI * 2;
          const [c, s] = [Math.cos(q), Math.sin(q)];
          const lean = (r * Math.PI) / 3;
          return {
            dir: [
              0.95 * (c * Math.cos(lean) - 0.34 * s * Math.sin(lean)),
              0.95 * (c * Math.sin(lean) + 0.34 * s * Math.cos(lean)),
              0.9 * s,
            ],
            colour: r,
            sharp: 1,
          };
        }),
      ),
      tint: ['#ff5a4d', '#ffb03c', '#ff6fae'],
      tail: 0.12,
      fall: 0,
    },
    11: { stars: drawn(EYES()), tint: ['#ffffff', '#58ff7e', '#ffe14d'], tail: 0.04, fall: 0 },
    12: {
      stars: many(560, 0, (i) => (i % 3 ? 0.95 : 0.5) + 0.08 * hash(i, 12)).map((s, i) => ({
        ...s,
        colour: i % 3,
      })),
      tint: ['#ff7a2e', '#ffd23c', '#ffef9a'],
      tail: 0.24,
      fall: 0,
    },
    13: {
      stars: drawn(MEOW()),
      tint: ['#ff5a7d', '#ffd23c', '#5fe8ff', '#8dff7a'],
      tail: 0.04,
      fall: 0,
    },
  };
  return KINDS[k];
}
