/** The hamster, his wheel and the cat: times, speeds and turns. No drawing. */
export const SECONDS = 14;
/** When the paw has hit the wheel, and how fast it goes from then on, in km/h. What is written under it has to be true. */
export const START = 5;
export const PUSHES = [
  { at: 1, speed: 50, says: 'FASTER THAN ANY HUMAN', turns: 1.1 },
  { at: 2, speed: 150, says: 'FASTER THAN A CHEETAH', turns: 1.9 },
  { at: 3, speed: 500, says: 'FASTER THAN A RACE CAR', turns: 3.2 },
  { at: 4.5, speed: 5000, says: 'FASTER THAN A FIGHTER JET', turns: 8 },
  { at: 6, speed: 50_000, says: 'FAST ENOUGH TO LEAVE EARTH', turns: 14 },
];
/** From here on things fly around, from here on it glows. */
export const STORM = PUSHES[3].at;
export const HOT = PUSHES[4].at;
/** Turns of the wheel per second at the start and at the end. Real speeds would only be a grey disc. */
const TROT = 0.42;
export const STOP = 9;
/** From his paw round the rim to the cat's paw, then up the arm. Everybody has to see where the speed goes. */
export const LEAP = { from: 9.16, paw: 9.52, body: 9.75 };
/** Then the cat turns. */
export const SPIN = { from: LEAP.body, top: 10.1, slow: 11.5, end: 12.55 };
/** He starts to trot again; from then on the picture runs into its own beginning. */
export const AGAIN = 12.8;
export const STROKE = { before: 0.16, after: 0.2 };

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
const RISE = 0.4;

/** What the counter shows for the wheel. */
export function speed(t) {
  if (t >= STOP) return START * smooth(AGAIN, AGAIN + 0.4, t);
  const n = PUSHES.findLastIndex((p) => t >= p.at);
  if (n < 0) return START;
  const from = n ? PUSHES[n - 1].speed : START;
  return from * (PUSHES[n].speed / from) ** smooth(0, RISE, t - PUSHES[n].at);
}
/** How far the counter has climbed, 0 to 4: a tenfold speed is one step. */
export const heat = (t) => (t >= STOP ? 0 : Math.log10(speed(t) / START));

/** Turns per second of the wheel. */
export function rate(t) {
  if (t >= STOP) return TROT * smooth(AGAIN, AGAIN + 0.4, t);
  const n = PUSHES.findLastIndex((p) => t >= p.at);
  if (n < 0) return TROT;
  const from = n ? PUSHES[n - 1].turns : TROT;
  return lerp(from, PUSHES[n].turns, smooth(0, RISE * 0.7, t - PUSHES[n].at));
}
/** Steps per second: his legs keep up as long as legs can. */
const steps = (t) => 1.9 * Math.min(4.6, rate(t) / TROT) ** 0.75;
/** Turns per second of the cat. */
export function catRate(t) {
  const { from, top, slow, end } = SPIN;
  if (t < from || t > end) return 0;
  return 7.5 * smooth(from, top, t) * (1 - smooth(slow, end, t)) ** 1.3;
}

const FINE = 960;
/** Adds up a rate, and stretches it a little so that the film ends where it began: after whole turns. */
function added(f) {
  const n = Math.round(SECONDS * FINE);
  const sum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + f((i + 0.5) / FINE) / FINE;
  const all = Math.max(1, Math.round(sum[n]));
  const more = all / sum[n];
  return {
    all,
    more,
    at(t) {
      const x = clamp(t, 0, SECONDS) * FINE;
      const i = Math.min(n - 1, Math.floor(x));
      return lerp(sum[i], sum[i + 1], x - i) * more;
    },
  };
}
export const wheelTurns = added(rate);
export const strides = added((t) => (rate(t) > 0 ? steps(t) : 0));
export const catTurns = added(catRate);

/** How big he is running: 0 stands, 1 gallops. */
export const running = (t) =>
  t >= STOP ? 0.55 * smooth(AGAIN, AGAIN + 0.4, t) : 0.55 + 0.45 * smooth(1, 3.4, t);

/**
 * Where the paw is around the axle: angle in degrees (180 is left, 90 on top) and how far off the rim.
 * It strikes from the left over the top to the right, which makes him run to the right.
 */
export function pawAround(t) {
  const REST = { angle: 152, off: 0.62 };
  if (t > SPIN.from - 0.05) return REST;
  const { before, after } = STROKE;
  const last = PUSHES.length - 1;
  const n = PUSHES.findLastIndex((p) => t >= p.at - before);
  const next = PUSHES[n + 1];
  if (n >= 0) {
    const d = t - PUSHES[n].at;
    if (d < after) {
      const k = (d + before) / (before + after);
      return { angle: lerp(160, 78, k * k * (3 - 2 * k)), off: 0 };
    }
    // After the last push the paw comes back to the wheel and gets the whole speed when he stops it.
    const quick = next && next.at - PUSHES[n].at < 1.6;
    const until = n === last ? 0.85 : quick ? next.at - PUSHES[n].at - before : 1.05;
    const goal = n === last ? { angle: 140, off: 0 } : quick ? { angle: 160, off: 0 } : REST;
    const k = smooth(after, until, d);
    if (d < until || n === last)
      return {
        angle: lerp(78, goal.angle, k),
        off: lerp(0, goal.off, k) + (quick ? 0.75 : 1.1) * Math.sin(Math.PI * k),
      };
  }
  const k = next ? smooth(-0.6, -before, t - next.at) : 0;
  return {
    angle: lerp(REST.angle, 160, k),
    off: lerp(REST.off, 0.85, Math.sin(k * Math.PI)) * (1 - k * k),
  };
}
