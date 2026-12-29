/**
 * A ball falls through the whole Earth: where it is when, what it passes, how deep that really is. No drawing.
 * s = way from the rim here (0) to the rim on the other side (LONG), in units of the picture; the ball is always in the middle of it.
 */
export const SECONDS = 20.6;
export const BALL = 0.44;
/** Half as wide as the shaft. */
export const SHAFT = 0.72;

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

/** Caves the shaft goes through: from, to, name, true depth in metres at the middle. */
export const ROOMS = {
  mole: { from: 2.7, to: 6.9 },
  metro: { from: 12.4, to: 17 },
  dino: { from: 22.4, to: 28 },
  drill: { from: 32.6, to: 37.6 },
  iron: { from: 42.5, to: 50.5 },
  core: { from: 56, to: 67 },
  far: { from: 72.5, to: 78 },
};
export const LONG = 88;
export const CORE = (ROOMS.core.from + ROOMS.core.to) / 2;

/** The ball: moment, place, speed. It is thrown by nothing but gravity and one paw at each end. */
const KEYS = [
  [0, -0.3, 0],
  [0.55, 0.9, 3.6],
  [1.7, 5, 4],
  [3.45, 14.9, 5.6],
  [5.15, 25.6, 5.8],
  [6.75, 35.4, 6.2],
  [8.3, 46.4, 7.4],
  [10.2, 61.5, 7.2],
  [11.9, 75.4, 8.6],
  [13, 84.6, 6.4],
  [13.9, LONG + 0.3, 0],
];
/** On the far side it hangs in the air for a moment, then a second paw sends it home. */
export const TOP = 13.9;
export const TAP = 14.75;
const BACK = [
  [TAP, LONG + 0.3, 0],
  [15.5, LONG - 6, 17],
  [17.1, CORE, 20],
  [18.7, 26, 24],
  [19.75, 4.6, 14],
  [SECONDS, -0.3, 0],
];
const curve = (keys, t) => {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const way = b[0] - a[0];
  const u = clamp((t - a[0]) / way);
  const sign = Math.sign(b[1] - a[1]);
  return (
    (2 * u ** 3 - 3 * u * u + 1) * a[1] +
    (u ** 3 - 2 * u * u + u) * way * a[2] * sign +
    (3 * u * u - 2 * u ** 3) * b[1] +
    (u ** 3 - u * u) * way * b[2] * sign
  );
};
export const place = (t) =>
  t < TOP
    ? curve(KEYS, t)
    : t < TAP
      ? LONG +
        0.3 +
        0.03 * Math.sin((t - TOP) * 7) * smooth(TOP, TOP + 0.2, t) * (1 - smooth(TAP - 0.2, TAP, t))
      : curve(BACK, t);
/** How far the picture has turned over: after the core, down is up. */
export const turned = (t) =>
  Math.PI *
  (t < TOP ? smooth(CORE + 0.5, CORE + 9, place(t)) : smooth(CORE - 6, CORE + 6, place(t)));
/** Where the camera looks, ahead of the ball or behind it. */
export const ahead = (t) => {
  const k = 1 - smooth(0.2, 1, t) * (1 - smooth(TOP - 1, TOP - 0.1, t));
  const back = 1 - smooth(TAP + 0.1, TAP + 0.7, t) * (1 - smooth(SECONDS - 0.9, SECONDS - 0.1, t));
  return Math.min(k, back);
};

/** True depths, metres, at the places the ball passes. */
const TRUE = [
  [-0.3, 0],
  [2, 1],
  [4.8, 3],
  [14.7, 30],
  [25.2, 120],
  [35.1, 12262],
  [46.5, 2.9e6],
  [CORE, 6.371e6],
];
export function depth(s) {
  const at = s > CORE ? Math.max(-0.3, LONG - s) * (CORE / (LONG - CORE)) : s;
  let i = 0;
  while (i < TRUE.length - 2 && at > TRUE[i + 1][0]) i++;
  const [a, b] = [TRUE[i], TRUE[i + 1]];
  const k = clamp((at - a[0]) / (b[0] - a[0]));
  return Math.exp(lerp(Math.log(a[1] + 1), Math.log(b[1] + 1), k)) - 1;
}
export function label(m) {
  if (m < 1000) return `${Math.round(m)} m`;
  if (m < 100000) return `${(Math.round(m / 100) / 10).toFixed(1)} km`;
  return `${Math.round(m / 1000).toLocaleString('en-US')} km`;
}

/** The underground passes behind the shaft: place of its middle, once on the way there, once on the way back. */
export const TRAIN = [
  { at: 3.35, speed: 9, from: -1 },
  { at: 19.15, speed: 9, from: 1 },
];
export const train = (t) => {
  const { at, speed, from } = TRAIN[t < TOP ? 0 : 1];
  return from * (at - t) * speed;
};
/** The hamster runs until the ball frightens him. */
export const startled = (t) => {
  const at = 9.95;
  return smooth(at, at + 0.15, t) * (1 - smooth(at + 1.1, at + 1.5, t));
};
/** Glowing after the liquid iron, then it cools. 1 white hot, 0 cold. */
export const heat = (t) =>
  smooth(7.8, 8.8, t) * (1 - 0.55 * smooth(11, 13.6, t)) * (1 - smooth(14.8, 17.6, t));
