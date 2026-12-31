/** When what happens in film 041, and where everybody is. No drawing. The sea stands still at height 0; only the animals move. */
export const SECONDS = 21;
export const TIMES = {
  hop1: 0.27,
  hop2: 2.3,
  twitch: 4.2,
  hop3: 4.62,
  peek: 6.3,
  sneeze: 8.6,
  wake: 8.95,
  eyes: 10.7,
  lift: 12.1,
  up: 14.7,
  nod: 15.55,
  drowsy: 17.45,
  down1: 17.5,
  sink: 18.05,
  back: 20.7,
};
/** The film is a circle. The story is told from the first breath of the turtle; the film begins here, when the giant nods off. */
export const FIRST = 15.5;
export const story = (film) => (film + FIRST) % SECONDS;
/** She nods off for a moment and starts up: 1 is as deep as she drops. */
export const nod = (t) =>
  smooth(TIMES.nod + 0.05, TIMES.nod + 0.7, t) *
  (1 - smooth(TIMES.nod + 0.95, TIMES.nod + 1.75, t));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** The one below sleeps: with every breath the island drops by STEP. One unit is the sitting kitten without ears. */
export const BREATH = SECONDS / 10;
export const STEP = 0.41;
const START = 0.34;
/** How high the giant lifts them all. */
export const HIGH = 9;
/** How deep they all drop when she nods off: the kitten on the highest stone keeps her paws just dry. */
export const DEEP = -1.27;
/** Where the kitten stands, in the island's own measure: [x, height, z]: on the sand, then on three stones. */
export const SPOTS = [
  [-0.92, 0.18, 0.3],
  [-0.34, 0.44, 1.04],
  [0.74, 0.86, 0.72],
  [-0.02, 1.47, -0.22],
];
/** How wide the tops of the stones are. */
export const STONES = [0, 0.43, 0.46, 0.68];
/** Height of the sand, `r` from the middle. */
export const sand = (r) => 0.36 - 0.2 * r * r;
/** Height of the island over the sea. */
export function level(t) {
  const { lift, up, sink } = TIMES;
  const out = (d) => 1 - Math.exp(-Math.max(0, d) / 0.2);
  const four = 4 * BREATH;
  const n = Math.min(3, Math.floor(t / BREATH));
  // The fifth breath stops short: she sneezes.
  const low = START - STEP * (n + out(t - n * BREATH)) - 0.06 * out(t - four);
  if (t < lift) return low;
  if (t < up) return lerp(level(lift - 1e-6), HIGH, smooth(lift, up, t));
  if (t < sink) return lerp(HIGH, DEEP, nod(t));
  // Down in one curve that ends as fast as the first breath begins: so the last picture runs into the first.
  const long = SECONDS - sink;
  const u = (t - sink) / long;
  const [u2, u3] = [u * u, u * u * u];
  return HIGH * (2 * u3 - 3 * u2 + 1) + START * (3 * u2 - 2 * u3) - (STEP / 0.2) * long * (u3 - u2);
}
/** How far her paws are over the sea, in centimetres: she sits 30 cm high. */
export const dry = (t) => {
  const { at } = kid(t);
  return Math.max(1, Math.round(30 * (at[1] + level(t) - swell(at[0], at[2], t))));
};
/** The turtle kicks in its sleep: how far it tilts. */
export const tilt = (t) => {
  const d = t - TIMES.twitch;
  const wave = d > 0 && d < 3 ? 0.15 * Math.exp(-d * 1.7) * Math.sin(d * 5.2) : 0;
  const { lift, sink } = TIMES;
  const lifted = smooth(lift, lift + 1, t) * (1 - smooth(sink - 1.5, sink, t));
  return wave + lifted * 0.025 * Math.sin((t - lift) * 3.1);
};
const HOPS = [
  { at: TIMES.hop1, long: 0.42, from: 0, to: 1, high: 0.55 },
  { at: TIMES.hop2, long: 0.45, from: 1, to: 2, high: 0.55 },
  { at: TIMES.hop3, long: 0.48, from: 2, to: 3, high: 0.6 },
  // Down again when the lids get heavy, because she knows now what comes.
  { at: TIMES.down1, long: 0.4, from: 3, to: 1, high: 0.4 },
  { at: TIMES.down1 + 0.62, long: 0.4, from: 1, to: 0, high: 0.4 },
];

export { HOPS };
/** The kitten on the island: place, squash, and how far she is in a jump. */
export function kid(t) {
  let at = SPOTS[0];
  let flat = 0;
  for (const { at: t0, long, from, to, high } of HOPS) {
    const d = t - t0;
    if (d > -0.18 && d < 0) flat += 0.8 * smooth(-0.18, -0.03, d);
    if (d >= 0 && d < long) {
      const u = d / long;
      const [a, b] = [SPOTS[from], SPOTS[to]];
      return {
        at: a.map((x, i) => lerp(x, b[i], u) + (i === 1 ? 4 * high * u * (1 - u) : 0)),
        flat: 0.8 * (1 - smooth(0, 0.09, d)) - 0.4 * Math.sin(Math.PI * u) * smooth(0, 0.12, d),
        air: u,
      };
    }
    if (d >= long) {
      at = SPOTS[to];
      const e = d - long;
      if (e < 1.2) flat += 0.8 * Math.exp(-e * 8) * Math.cos(e * 16) * smooth(0, 0.05, e);
    }
  }
  return { at: [...at], flat: clamp(flat, -0.6, 1), air: 0 };
}
/** A nod that throws her head forward. */
export const sneeze = (t) => {
  const d = t - TIMES.sneeze;
  if (d < -0.45 || d > 0.5) return 0;
  return d < 0 ? -0.5 * smooth(-0.45, -0.05, d) : Math.exp(-d * 9) * (1 - Math.exp(-d * 70));
};
/** At once it looks up at her, then at us, and pretends to sleep again: how far it is awake, and how far it looks up. */
export const tease = (t) => {
  const awake = smooth(0.08, 0.38, t) * (1 - smooth(1.85, 2.25, t));
  return { awake, up: awake * (1 - smooth(1.1, 1.3, t)) };
};
/** Lids of the turtle, 0 open, 1 shut. */
export const turtleLid = (t) => {
  const { wake, sink } = TIMES;
  // Once it opens half an eye and sleeps on; only we see it.
  const { peek } = TIMES;
  if (t < 3) return clamp(1 - 0.92 * tease(t).awake + 0.8 * Math.exp(-(((t - 1.2) / 0.07) ** 2)));
  if (t < wake)
    return 1 - 0.5 * smooth(peek, peek + 0.3, t) * (1 - smooth(peek + 0.9, peek + 1.2, t));
  const open = 1 - 0.92 * smooth(wake, wake + 0.45, t);
  const wide = open - 0.08 * smooth(TIMES.eyes + 0.4, TIMES.eyes + 0.6, t);
  const blink = [10.1, 15.1].reduce((s, x) => s + 0.85 * Math.exp(-(((t - x) / 0.09) ** 2)), 0);
  return clamp(wide + blink + smooth(sink + 1.2, sink + 2.4, t));
};
/** The terrible fin that swims to and fro before her, until she sneezes. x to the right, facing 1 = right, -1 = left. */
const PATH = [
  [4.95, 3],
  [6.15, -0.95],
  [6.45, -0.95],
  [7.45, 0.95],
  [7.75, 0.95],
  [8.35, 0.12],
  [8.66, 0.12],
  [9.35, 3.4],
];
export const fin = (t) => {
  if (t <= PATH[0][0] || t >= PATH.at(-1)[0]) return { on: false, x: 3.4, facing: 1 };
  let i = 0;
  while (t > PATH[i + 1][0]) i++;
  const x = lerp(PATH[i][1], PATH[i + 1][1], smooth(PATH[i][0], PATH[i + 1][0], t));
  const turn = (at) => smooth(at, at + 0.3, t);
  return { on: true, x, facing: -1 + 2 * turn(6.15) - 2 * turn(7.45) + 2 * turn(8.62) };
};
/** Lids of the giant. */
export const giantLid = (t) => {
  const { eyes, up, nod: nodAt, drowsy, sink } = TIMES;
  if (t < eyes) return 1;
  const open = 1 - 0.95 * smooth(eyes, eyes + 0.4, t);
  const bored = 0.45 * smooth(up - 0.3, up + 0.3, t);
  const falls = 0.6 * smooth(nodAt - 0.02, nodAt + 0.22, t);
  const starts =
    1.05 * smooth(nodAt + 0.8, nodAt + 0.92, t) * (1 - smooth(drowsy - 0.1, sink - 0.05, t));
  return clamp(open + bored + falls - starts);
};
const TURN = (Math.PI * 2) / SECONDS;
/** Height of the sea. The same sum stands in sea.js. Every wave fits into the film, so that its end is its beginning. */
export const swell = (x, z, t) =>
  0.032 * Math.sin(1.3 * x + 0.7 * z + 11 * TURN * t) +
  0.022 * Math.sin(-0.9 * x + 1.9 * z + 14 * TURN * t) +
  0.014 * Math.sin(2.9 * x + 2.3 * z - 19 * TURN * t);
