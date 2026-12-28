/** The hamster, his wheel and the cat: times, speeds and turns. No drawing. */
export const SECONDS = 13;
/** When the paw has hit the wheel, and how fast it goes from then on, in km/h. What is written under it has to be true. */
export const START = 5;
export const PUSHES = [
  { at: 1, speed: 500, says: 'FASTER THAN A RACE CAR', turns: 3 },
  { at: 3, speed: 5000, says: 'FASTER THAN A FIGHTER JET', turns: 8 },
  { at: 5, speed: 50_000, says: 'FAST ENOUGH TO LEAVE EARTH', turns: 14 },
];
/** Turns of the wheel per second at the start and at the end. Real speeds would only be a grey disc. */
const TROT = 0.42;
export const STOP = 8;
/** From his paw round the rim to the cat's paw, then up the arm. Everybody has to see where the speed goes. */
export const LEAP = { from: 8.16, paw: 8.52, body: 8.75 };
/** Then the cat turns. */
export const SPIN = { from: LEAP.body, top: 9.1, slow: 10.5, end: 11.55 };
/** He starts to trot again; from then on the picture runs into its own beginning. */
export const AGAIN = 11.8;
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
  t >= STOP ? 0.55 * smooth(AGAIN, AGAIN + 0.4, t) : 0.55 + 0.45 * smooth(1, 1.75, t);

/**
 * Where the paw is around the axle: angle in degrees (180 is left, 90 on top) and how far off the rim.
 * It strikes from the left over the top to the right, which makes him run to the right.
 */
export function pawAround(t) {
  const REST = { angle: 152, off: 0.62 };
  const n = PUSHES.findIndex((p) => t < p.at + 1.05 && t > p.at - 0.6);
  if (t > SPIN.from - 0.05 && t < SPIN.end) return REST;
  // After the last push the paw stays on the wheel and gets the whole speed when he stops it.
  const last = PUSHES.length - 1;
  const stays = t > PUSHES[last].at + 0.6 && t < SPIN.from;
  if (stays) return { angle: 140, off: lerp(0.5, 0, smooth(0.6, 1.0, t - PUSHES[last].at)) };
  if (n < 0) return REST;
  const d = t - PUSHES[n].at;
  const { before, after } = STROKE;
  if (d < -before) {
    const k = smooth(-0.6, -before, d);
    return {
      angle: lerp(REST.angle, 160, k),
      off: lerp(REST.off, 0.85, Math.sin(k * Math.PI)) * (1 - k * k),
    };
  }
  if (d < after) {
    const k = (d + before) / (before + after);
    return { angle: lerp(160, 78, k * k * (3 - 2 * k)), off: 0 };
  }
  const k = smooth(after, n === last ? 0.6 : 1.05, d);
  const goal = n === last ? { angle: 140, off: 0.5 } : REST;
  return {
    angle: lerp(78, goal.angle, k),
    off: lerp(0, goal.off, k) + 1.1 * Math.sin(Math.PI * k),
  };
}
