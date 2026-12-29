/**
 * The snowball: sizes, places and times of everything, no drawing. Metres and seconds; +x is downhill.
 * The ball picks up snow with every metre, so its radius grows with the way it has gone: r = GROW * x.
 */
export const TAP = 0.55;
/** The ball has eaten the city; from here on we watch the globe. */
export const GLOBE = 9.3;
/** Back on the hill, in front of the cat. */
export const BACK = 11.7;
/** It rolls over her: white. */
export const WHUMP = 13.35;
export const CLEAR = 13.65;
export const SECONDS = 14.75;

export const GROW = 0.13;
export const R0 = 0.045;
export const R1 = 900;
/** The middle of the ball, in radii: it sinks into the snow a little. */
export const MID = 0.87;
const RAMP = 0.7;
const RATE = Math.log(R1 / R0) / (GLOBE - TAP - RAMP / 2);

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

/** How often it has grown by e since the tap. */
const grown = (t) => {
  const d = t - TAP;
  if (d <= 0) return 0;
  const u = Math.min(d, RAMP) / RAMP;
  return RATE * (RAMP * (u ** 3 - u ** 4 / 2) + Math.max(0, d - RAMP));
};
/** The moment at which the ball has come this far. */
const when = (x) => {
  let [a, b] = [TAP, GLOBE + 1];
  for (let i = 0; i < 30; i++) {
    const c = (a + b) / 2;
    if (way(c) < x) a = c;
    else b = c;
  }
  return a;
};
export const radius = (t) => R0 * Math.exp(grown(t));
export const way = (t) => radius(t) / GROW;
/** Rolling without slipping while it grows: the turn is the logarithm of the size. */
export const turned = (t) => grown(t) / GROW;
/** The hill gets flatter on the way to the city. */
export const slope = (t) => lerp(0.27, 0.06, smooth(3, 8, t));

/** How far in front of its middle the ball touches a thing of height h that stands z beside the track. */
export function reach(r, h, z = 0) {
  const low = Math.max(0, MID * r - h);
  const q = r * r - low * low - z * z;
  return q > 0 ? Math.sqrt(q) : 0;
}

/** Eaten on the beat, each about as big as the ball at that moment: [name, moment, height, half depth, sideways in radii]. */
const MEALS = [
  ['mitten', 1.5, 0.1, 0.05, 0.1, 'MITTEN'],
  ['duck', 2, 0.17, 0.08, 0.2, 'RUBBER DUCK'],
  ['gnome', 2.5, 0.42, 0.11, 0.25, 'GNOME'],
  ['sled', 3, 0.5, 0.5, 0.2, 'SLED'],
  ['snowman', 3.5, 1.7, 0.4, 0.25, 'SNOWMAN'],
  ['tree', 4, 3, 0.85, 0.2, 'CHRISTMAS TREE'],
  ['taxi', 4.5, 1.6, 2.4, 0.3, 'TAXI'],
  ['cabin', 5, 6.5, 4, 0.2, 'CABIN'],
  ['chalet', 5.5, 10, 6, 0.2, 'HOTEL'],
  ['church', 6, 37, 11, 0.25, 'CHURCH'],
];
export const meals = MEALS.map(([id, at, h, half, side, name]) => {
  const r = radius(at);
  const z = side * r;
  return {
    id,
    at,
    h,
    half,
    z,
    name,
    x: way(at) + reach(r, h, Math.max(0, Math.abs(z) - half)) + half,
    turn: 0,
  };
});
/** Words under the number; the last two are whole crowds. */
export const WORDS = [
  ...meals.filter((m) => m.name).map(({ at, name }) => ({ at, name })),
  { at: 6.5, name: 'VILLAGE' },
  { at: 7.5, name: 'CITY' },
];

/** Camera: moment, place, what it looks at, angle, lens opening; in radii, the ball touches the ground at 0. */
const PATH = [
  [-1.2, 15.5, 3.4, 13.4, -1.1, 3.9, -0.3, 34, 0.2],
  [0.5, 14.6, 3.3, 12.8, -0.9, 3.7, -0.3, 34, 0.2],
  [1.45, 4.6, 3.4, 11.5, 0.5, 1.6, 0, 40, 0.08],
  [2.4, -3.4, 3.3, 7.0, 0.9, 1.15, 0, 47, 0.05],
  [4.1, -5.0, 3.2, 5.2, 1.0, 1.15, 0, 50, 0.04],
  [5.6, -4.2, 2.8, 5.8, 1.0, 1.15, 0, 50, 0.03],
  [7.1, -5.6, 3.8, 4.6, 1.2, 1.1, 0, 52, 0.02],
  [8.5, -6.4, 4.8, 4.6, 1.4, 1.0, 0, 53, 0.02],
  [9.4, -10.5, 8.6, 5.5, 1.2, 0.7, 0, 55, 0.02],
];
export function camera(t) {
  let i = 0;
  while (i < PATH.length - 2 && t > PATH[i + 1][0]) i++;
  const [a, b, c, d] = [
    PATH[Math.max(0, i - 1)],
    PATH[i],
    PATH[i + 1],
    PATH[Math.min(PATH.length - 1, i + 2)],
  ];
  const span = c[0] - b[0];
  const u = clamp((t - b[0]) / span);
  const k = b.map((x, n) => {
    const m0 = i ? ((c[n] - a[n]) / (c[0] - a[0])) * span : 0;
    const m1 = i < PATH.length - 2 ? ((d[n] - b[n]) / (d[0] - b[0])) * span : 0;
    return (
      (2 * u ** 3 - 3 * u * u + 1) * x +
      (u ** 3 - 2 * u * u + u) * m0 +
      (3 * u * u - 2 * u ** 3) * c[n] +
      (u ** 3 - u * u) * m1
    );
  });
  return { from: k.slice(1, 4), look: k.slice(4, 7), fov: k[7], open: k[8] };
}
/** A point next to the ball, in radii, as a place on the hill in metres. */
export function onHill([x, y, z], t) {
  const [r, a] = [radius(t), slope(t)];
  return [
    way(t) + r * (x * Math.cos(a) - y * Math.sin(a)),
    r * (x * Math.sin(a) + y * Math.cos(a)),
    r * z,
  ];
}

/** A stuck thing never sticks through the ground: under the ball it is pressed into the snow. `down` is how steeply it points down. */
export const pressed = (h, r, down) => (down > 0 ? Math.max(0, h + r - (MID * r) / down) : 0);

/** How deep the ball reaches into a thing (metres); below 0 there is air between them. */
export function overlap({ x, z, h, half }, t) {
  const r = radius(t);
  const low = Math.max(0, MID * r - h);
  const wide = Math.sqrt(Math.max(0, r * r - low * low));
  const ahead = Math.max(0, Math.abs(x - way(t)) - half);
  const side = Math.max(0, Math.abs(z) - half);
  return wide - Math.hypot(ahead, side);
}
/** The moment the ball touches a thing, or nothing if it rolls past. */
export function touch(o) {
  // From one ball in front of it to one ball behind it.
  let a = when((o.x - o.half) * 0.8);
  const end = when((o.x + o.half) * 1.25);
  const step = 0.004;
  while (a < end && overlap(o, a + step) < 0) a += step;
  if (a >= end) return undefined;
  let b = a + step;
  for (let i = 0; i < 24; i++) {
    const c = (a + b) / 2;
    if (overlap(o, c) < 0) a = c;
    else b = c;
  }
  return b;
}

const views = [];
for (let t = 0; t < GLOBE; t += 0.03) {
  const c = camera(t);
  views.push([onHill(c.from, t), onHill([0, 0.6, 0], t), radius(t)]);
}
/** True if a thing neither touches the camera nor hides the ball from it. */
export function outOfSight({ x, z, h, half }) {
  for (const [a, b, r] of views) {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const u = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz));
    const off = Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z);
    const wide = half + r * (0.35 + 0.75 * u);
    if (off < wide && h > lerp(a[1], b[1], u) - r * 0.5) return false;
  }
  return true;
}

/** Everything that stands around by the dozen. kind, how many, from, to (metres downhill), size at a place. */
const CROWDS = [
  ['rock', 170, 0.7, 90, (x, a) => [Math.min(1.6, x * (0.012 + 0.035 * a * a)), 0.75]],
  [
    'pine',
    620,
    2.2,
    2600,
    (x, a) => [Math.min(17, 0.12 + x * (0.05 + 0.1 * a)) * (0.75 + 0.4 * a), 0.21],
  ],
  ['cabin', 120, 150, 1300, (_, a) => [6.5 * (0.85 + 0.6 * a), 0.62]],
  ['block', 1300, 1000, 14000, (x, a) => [Math.min(440, 10 + x * 0.1) * (0.3 + 0.8 * a * a), 0]],
];
/** One turn of the ball. */
const TURN = 2 * Math.PI * (GROW / RATE);
/** Something big on the ball would be in front again, and stick in a meal, just before that is reached. */
const inTheWay = ({ at, h }) =>
  at !== undefined &&
  h > 0.25 * radius(at) &&
  meals.some((m) => {
    const before = m.at - at;
    return (before > -0.06 && before < 0.13) || Math.abs(before - TURN) < 0.17;
  });
function stand() {
  const all = [];
  for (const [n, [kind, count, from, to, size]] of CROWDS.entries())
    for (let i = 0; i < count * 6; i++) {
      if (all.filter((o) => o.kind === kind).length >= count) break;
      const x = from * (to / from) ** hash(i, n + 1);
      const wide = kind === 'block' ? 0.75 : 0.95;
      const z = (hash(i, n + 11) * 2 - 1) * x * wide;
      const [h, slim] = size(x, hash(i, n + 21));
      const half = kind === 'block' ? h * 0.12 + 14 : h * slim;
      const one = {
        kind,
        x,
        z,
        h,
        half,
        turn: hash(i, n + 31) * Math.PI * 2,
        seed: hash(i, n + 41),
      };
      // The cat sits on the first metre.
      if (x - half < 0.75 && Math.abs(z) < 0.5) continue;
      const near = (o) =>
        Math.hypot(o.x - x, o.z - z) < (o.half + half) * 1.1 + (o.id ? 0.35 * o.h : 0);
      if (meals.some(near) || all.some(near)) continue;
      one.at = touch(one);
      if (inTheWay(one)) continue;
      if (one.at === undefined && !outOfSight(one)) continue;
      all.push(one);
    }
  return all;
}
export const crowd = stand();

/** The globe seen from the side: way round it (radians, clockwise from the cat at the top) and size of the ball in globe radii. */
export const ROUND = { from: 0.33, to: Math.PI * 2 - 0.5 };
export const orbit = (t) => {
  const u = clamp((t - GLOBE) / (BACK - GLOBE));
  return lerp(ROUND.from, ROUND.to, 0.55 * u + 0.45 * u ** 2.2);
};
export const ballOnGlobe = (a) =>
  0.07 + 0.33 * ((a - ROUND.from) / (ROUND.to - ROUND.from)) ** 1.25;

/** The big one behind the cat: 0 it is still below the horizon, 1 it is on her. */
export const rise = (t) => {
  const u = clamp((t - BACK) / (WHUMP - BACK));
  return u ** 1.5;
};
/** How much of the sun it takes away. */
export const shade = (t) => smooth(WHUMP - 0.8, WHUMP - 0.35, t);
/** The moment she understands. */
export const OH = BACK + 0.95;

const EARTH = 12742;
/** Diameter as a label. */
export function label(t) {
  let d = 2 * radius(Math.min(t, GLOBE));
  if (t >= CLEAR - 0.1) d = 2 * R0;
  else if (t > GLOBE)
    d = lerp(d, ballOnGlobe(orbit(t)) * EARTH * 1000, smooth(GLOBE, GLOBE + 0.25, t));
  if (d < 1) return `${Math.round(d * 100)} cm`;
  if (d < 10) return `${d.toFixed(1)} m`;
  if (d < 1000) return `${Math.round(d)} m`;
  if (d < 10_000) return `${(d / 1000).toFixed(1)} km`;
  return `${(Math.round(d / 1e4) * 10).toLocaleString('en-US')} km`;
}

/** The paw in cat units, relative to the middle of the ball: over it, back, against it, away. */
export function paw(t) {
  const now = t > CLEAR - 0.1 ? t - SECONDS : t;
  const up = [0.0, 0.62, -0.4];
  const at = up.slice();
  at[1] += -0.5 * (1 - smooth(-0.95, -0.35, now)) + 0.02 * Math.sin(now * 5);
  at[2] -= 0.12 * (1 - smooth(-0.95, -0.35, now));
  const go = (to, a, b) => {
    const k = smooth(a, b, now);
    for (const i of [0, 1, 2]) at[i] = lerp(at[i], to[i], k);
  };
  go([0, 0.62, -0.62], 0.12, 0.36);
  go([0, 0.12, -0.47], 0.38, TAP);
  go([0, 0.1, -0.3], TAP, TAP + 0.14);
  go([0.02, -0.12, -0.62], TAP + 0.25, TAP + 0.8);
  return { at, press: smooth(0.4, TAP, now) * (1 - smooth(TAP + 0.1, TAP + 0.5, now)) };
}
