/** Everything of the film "Save the Vase" that picture and sound share. Results come from tools/arena/vase.mjs. */
export const EPISODE = 'episodes/021-3-ais-vs-1-cat';
export const SECONDS = 23.8;
export const FPS = 60;
export const TEMPO = 1.07;

/** The best of three tries each: most swipes, then the vase that moved less. */
export const AIS = [
  { id: 'chatgpt', name: 'ChatGPT', color: '#17b67c', brick: '#1fae7a' },
  { id: 'gemini', name: 'Gemini', color: '#4a90ff', brick: '#3f7fe8' },
  { id: 'opus', name: 'Claude', color: '#ff8a4c', brick: '#e8743b' },
];

/** The voice, cut at its pauses: [words, from and to in the recording, when it is heard]. */
export const SPOKEN = [
  ['THREE AIs.', 0.1, 1.44, 0.08],
  ['SAVE THE VASE FROM THE CAT.', 2.87, 4.36, 1.4],
  ['ChatGPT BUILT A WALL.', 4.82, 6.22, 2.86],
  ['GEMINI BUILT A HOUSE.', 6.44, 7.76, 4.2],
  ['CLAUDE BUILT A BRIDGE.', 7.88, 9.13, 5.46],
  ['TEN BRICKS EACH.', 9.39, 10.5, 6.66],
  ['1', 12.09, 12.72, 7.7],
  ['2', 12.88, 13.5, 8.4],
  ['3', 13.65, 14.3, 9.1],
  ['EASY.', 14.46, 15.45, 9.72],
  ['4', 15.52, 16.1, 10.65],
  ['5', 16.2, 16.77, 11.28],
  ['6', 16.85, 17.57, 11.9],
  ['EVERYTHING IS SLIDING.', 17.75, 19.09, 12.58],
  ['7', 19.23, 20.0, 13.9],
  ['ALL THREE ARE STILL STANDING!', 20.12, 22.33, 14.62],
  ['SO THE CAT GOT SERIOUS.', 22.63, 24.35, 16.74],
  ['CAT: 1', 24.73, 25.8, 20.55],
  ['ARTIFICIAL INTELLIGENCE: 0', 26.17, 28.25, 21.55],
];

/** When the cat strikes: 1 to 7, and the eighth in slow motion, one shelf after the other. */
export const SWIPES = [7.7, 8.4, 9.1, 10.65, 11.28, 11.9, 13.9, 18.4];
export const LAST = { every: 0.2, slow: 0.5 };
export const STRIPS = [6.62, 16.68, 18.26, 20.45];
export const BUILD = [2.8, 4.17, 5.42, 6.62];
/** The unprotected vase at the start: the second swipe of its own test. */
export const BARE = { at: 0.02, swipe: 2 };
export const RETURN = 1.34;

export const clamp = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const inStrips = (t) =>
  (t >= STRIPS[0] && t < STRIPS[1]) || (t >= STRIPS[2] && t < STRIPS[3]);

/** Which swipe a shelf is in at a moment, and how far into it (seconds of the test). */
export function swipeAt(t, shelf) {
  const starts = SWIPES.map((s, i) => (i === 7 ? s + shelf * LAST.every : s));
  const n = starts.findLastIndex((s) => t >= s);
  if (n < 0) return { n: 0, into: 0 };
  return { n: n + 1, into: (t - starts[n]) * (n === 7 ? LAST.slow : 1) };
}

/** Number of the recorded picture (with fraction) that a shelf shows. */
export function frameAt(t, shelf, test) {
  const { n, into } = swipeAt(t, shelf);
  if (!n) return 0;
  const { from } = test.swipes[n - 1];
  const end = (test.swipes[n]?.from ?? test.pictures.length) - 1;
  return Math.min(end, from + into * FPS);
}

/** The body between two recorded pictures: straight line, shortest turn. */
export function between(a, b, k) {
  const out = a.map((x, i) => (i < 3 ? lerp(x, b[i], k) : 0));
  const same = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1;
  for (let i = 3; i < 7; i++) out[i] = lerp(a[i], b[i] * same, k);
  const long = Math.hypot(...out.slice(3));
  for (let i = 3; i < 7; i++) out[i] /= long;
  return out;
}

/** Seconds after the last swipe began until the vase is off the shelf or has fallen over. */
export function leaves(test) {
  const { from } = test.swipes.at(-1);
  const f = test.pictures.findIndex(
    ({ bodies: [[x, , z, qx, qy]] }, i) =>
      i > from && (x > 5.1 || z < 0.5 || 1 - 2 * (qx * qx + qy * qy) < 0.4),
  );
  return (f - from) / FPS;
}

/** Everything that bumps into something: [picture, how hard, where], from sudden changes of speed. */
export function bumps(test, first, last, hard = 5) {
  const out = [];
  const { pictures } = test;
  for (let b = 0; b < pictures[0].bodies.length; b++) {
    let quiet = 0;
    for (let f = Math.max(2, first); f < Math.min(last, pictures.length); f++) {
      const [p, q, r] = [f - 2, f - 1, f].map((i) => pictures[i].bodies[b]);
      const jump = Math.hypot(r[0] - 2 * q[0] + p[0], r[2] - 2 * q[2] + p[2]) * FPS;
      if (jump < hard || f < quiet || r[2] < 0.2) continue;
      out.push([f, jump, r[0], b]);
      quiet = f + 5;
    }
  }
  return out;
}
