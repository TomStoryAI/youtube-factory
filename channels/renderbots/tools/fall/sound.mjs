/** All sound of the film, computed: the air in the shaft, and everybody the ball passes. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import { CORE, clamp, LONG, lerp, place, ROOMS, SECONDS, smooth, TAP, TOP } from './model.mjs';

const TAU = Math.PI * 2;
let seed = 47;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** The moment at which the ball passes a place: on the way there, or on the way back. */
export const when = (s, back = false) => {
  let [a, b] = back ? [TAP, SECONDS] : [0, TOP];
  for (let i = 0; i < 40; i++) {
    const c = (a + b) / 2;
    if (back ? place(c) > s : place(c) < s) a = c;
    else b = c;
  }
  return (a + b) / 2;
};
export const speed = (t) => Math.abs(place(t + 0.004) - place(t - 0.004)) / 0.008;
const middle = (id) => (ROOMS[id].from + ROOMS[id].to) / 2;
export const MOMENTS = Object.fromEntries(
  Object.keys(ROOMS).map((id) => [id, [when(middle(id)), when(middle(id), true)]]),
);
/** The jaws close just behind it. */
export const SNAP = when(middle('dino') + 0.7);
export const SPLASH = when(ROOMS.iron.to - 4.6);

const puff = (seconds, bright) =>
  wind(
    seconds,
    () => bright,
    () => 0.02,
    (u) => (1 - u) ** 3,
  );
const swell = (seconds, bright) =>
  wind(
    seconds,
    (u) => bright * (0.3 + 0.7 * Math.sin(Math.PI * u)),
    () => 0.03,
    (u) => Math.sin(Math.PI * u) ** 2,
  );
const metal = (f, seconds, bright = 1) =>
  partials(
    seconds,
    [
      [f, 0.6],
      [f * 2.76, 0.4 * bright, 1.4],
      [f * 5.4, 0.28 * bright, 2],
    ],
    5 / seconds,
  );
/** A voice through a small nose. */
const voice = (seconds, from, to, buzz, curve = 1) => {
  let p = 0;
  return shape(seconds, (t) => {
    const u = t / seconds;
    p += lerp(from, to, u ** curve) / RATE;
    const saw =
      Math.tanh(2.6 * Math.sin(TAU * p)) +
      buzz * Math.sin(TAU * 3 * p) +
      0.5 * buzz * Math.sin(TAU * 5 * p);
    return saw * 0.5 * Math.min(1, t * 70) * Math.min(1, (seconds - t) * 25);
  });
};

/** only: 'hits' leaves out music and air, so a test can look at the hits alone. */
export function compose(only) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music, hits] = [lane(), lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.12, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      to[0][n] += l;
      to[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };

  // The air: the faster the ball, the louder and brighter; in the caves it opens up.
  {
    let [a, b, low] = [0, 0, 0];
    const fast = Float32Array.from({ length: Math.ceil(SECONDS * 200) + 2 }, (_, i) =>
      speed(i / 200),
    );
    const open = Float32Array.from(fast, (_, i) => {
      const s = place(i / 200);
      if (s < 0.6 || s > LONG - 0.6) return 1;
      return Object.values(ROOMS).some((r) => s > r.from && s < r.to) ? 1 : 0;
    });
    let air = 0;
    put(
      shape(SECONDS, (t) => {
        const i = Math.floor(t * 200);
        const v = lerp(fast[i], fast[i + 1], t * 200 - i);
        air += (open[i] - air) * 0.0006;
        const k = 0.012 + 0.006 * Math.min(24, v) + 0.03 * air;
        a += (noise() - a) * k;
        b += (a - b) * k;
        low += (b - low) * 0.004;
        // A round shaft hums like a bottle.
        const hum = Math.sin(TAU * (70 + 5 * v) * t) * 0.02 * (1 - air);
        return ((b - low) * (2.4 - 0.9 * air) + hum) * clamp(v / 9) ** 1.2;
      }),
      0,
      0.75,
      0,
      0.1,
    );
  }
  // In and out of every cave: a whoosh.
  for (const { from, to } of Object.values(ROOMS))
    for (const back of [false, true])
      for (const s of [from, to]) {
        const v = clamp(speed(when(s, back)) / 14);
        put(
          swell(0.34 - 0.16 * v, 0.2 + 0.25 * v),
          when(s, back) - 0.15,
          0.3 + 0.2 * v,
          back ? 0.2 : -0.2,
          0.2,
        );
      }

  // The push: a paw, then a stone falls into a well.
  put(thud(150, 0.16, 0.8), 0.02, 0.5, -0.1, 0.1, hits);
  put(slide(980, 330, 1.25, 0.8), 0.12, 0.075, 0, 0.4);
  // The mole: paper, and a question.
  {
    const [at] = MOMENTS.mole;
    for (let i = 0; i < 7; i++)
      put(puff(0.05, 0.9), at - 0.1 + i * 0.055 + 0.02 * rand(), 0.35, -0.35);
    put(voice(0.3, 210, 330, 0.3, 1.6), at + 0.32, 0.12, -0.35, 0.2);
  }
  // The underground: a bell, a rumble, wheels over joints.
  for (const [k, at] of MOMENTS.metro.entries()) {
    put(
      wind(
        1.7,
        () => 0.05,
        () => 0.004,
        (u) => Math.sin(Math.PI * u) ** 1.5,
      ),
      at - 0.85,
      k ? 1.1 : 1.7,
      0,
      0.2,
    );
    for (let i = 0; i < 9; i++)
      put(thud(88, 0.07, 1), at - 0.62 + i * 0.14 + (i % 2) * -0.05, 0.22, 0.6 - i * 0.14, 0.2);
    if (k) continue;
    put(
      shape(
        0.5,
        (t) =>
          (Math.tanh(2 * Math.sin(TAU * 311 * t)) + Math.tanh(2 * Math.sin(TAU * 370 * t))) *
          0.3 *
          Math.min(1, t * 40) *
          Math.min(1, (0.5 - t) * 12),
      ),
      at - 0.62,
      0.13,
      0.4,
      0.35,
    );
  }
  // The dinosaur: a creak, a snap, an empty mouth.
  put(slide(120, 260, 0.75, 1.5), SNAP - 1, 0.12, -0.3, 0.3);
  put(wood(420, 0.14), SNAP, 0.75, -0.2, 0.3, hits);
  put(thud(120, 0.2, 1), SNAP, 0.65, -0.2, 0.2, hits);
  for (let i = 0; i < 5; i++)
    put(wood(900 + 130 * i, 0.06), SNAP + 0.05 + i * 0.045, 0.16, -0.2, 0.3, hits);
  // The drill: metal in a big cold room, and a drop.
  put(metal(196, 1.4, 0.7), MOMENTS.drill[0] - 0.35, 0.13, 0.4, 0.5);
  put(slide(700, 1500, 0.07), MOMENTS.drill[0] + 0.25, 0.14, 0.4, 0.6);
  // The liquid iron: a hiss, bubbles, and a duck who had just fallen asleep.
  put(puff(0.7, 0.8), SPLASH, 0.75, 0, 0.2, hits);
  put(thud(66, 0.5, 1.2), SPLASH, 0.6, 0, 0.2, hits);
  for (let i = 0; i < 22; i++) {
    const f = 130 + 260 * rand();
    put(
      slide(f, f * 1.9, 0.08 + 0.05 * rand()),
      SPLASH - 0.45 + 1.5 * rand(),
      0.13,
      rand() - 0.5,
      0.25,
    );
  }
  put(voice(0.13, 560, 470, 0.9), SPLASH + 0.1, 0.17, -0.4, 0.2);
  put(voice(0.2, 600, 400, 0.9), SPLASH + 0.27, 0.17, -0.4, 0.2);
  // The middle: a wheel that squeaks, gears that tick, a hamster that jumps.
  const [core] = MOMENTS.core;
  for (let i = 0; i < 13; i++) {
    const at = core - 0.9 + i * 0.16;
    if (at > core - 0.32 && at < core + 0.45) continue;
    put(slide(1500, 1750, 0.05), at, 0.035, 0, 0.25);
    put(wood(620 + 90 * (i % 2), 0.04), at + 0.04, 0.16, i % 2 ? 0.4 : -0.4, 0.25);
  }
  put(voice(0.24, 1500, 2300, 0.15, 0.6), core - 0.25, 0.13, 0, 0.3);
  // The whole Earth holds its breath: a chord as wide as it is.
  for (const [i, m] of [36, 43, 48, 52, 55, 60].entries())
    put(
      shape(2.6, (t) => {
        const f = midi(m);
        const u = t / 2.6;
        return (
          (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.004 * t)) *
          Math.sin(Math.PI * u) ** 1.4
        );
      }),
      core - 1.25,
      0.1 - 0.008 * i,
      (i % 2 ? 1 : -1) * 0.4,
      0.5,
    );
  // Two birds.
  for (const [i, [d, f]] of [
    [0.0, 1900],
    [0.16, 2150],
    [0.34, 1700],
  ].entries())
    put(slide(f, f * 1.35, 0.11), MOMENTS.far[0] - 0.12 + d, 0.07, i % 2 ? 0.5 : -0.5, 0.3);

  // Out into the night: plop, a hiss, crickets, and nobody says a word.
  put(slide(300, 900, 0.1), when(LONG - 0.4), 0.22, 0, 0.3, hits);
  put(puff(0.9, 0.7), TOP - 0.3, 0.3, 0, 0.2);
  for (let i = 0; i < 5; i++)
    put(
      shape(0.14, (t) => Math.sin(TAU * 4300 * t) * Math.max(0, Math.sin(TAU * 36 * t)) * 0.5),
      TOP - 0.35 + i * 0.27,
      0.07,
      i % 2 ? 0.6 : -0.5,
      0.3,
    );
  put(voice(0.34, 390, 620, 0.35, 0.7), TOP + 0.24, 0.12, -0.3, 0.2);
  // Tock. Return to sender.
  put(thud(150, 0.16, 0.8), TAP, 0.6, -0.1, 0.1, hits);
  put(slide(980, 420, 0.5, 0.8), TAP + 0.08, 0.07, 0, 0.3);
  // On the way back everybody gets one short sound.
  put(voice(0.12, 1700, 2300, 0.15), MOMENTS.core[1] - 0.05, 0.09, 0, 0.3);
  put(voice(0.11, 560, 430, 0.9), MOMENTS.iron[1], 0.13, -0.4, 0.2);
  put(wood(420, 0.12), MOMENTS.dino[1] + 0.05, 0.5, -0.2, 0.3, hits);
  put(voice(0.14, 260, 200, 0.3), MOMENTS.mole[1] + 0.02, 0.1, -0.35, 0.2);
  put(slide(360, 1150, 0.45, 1.6), SECONDS - 0.62, 0.08, 0, 0.3);

  if (only === 'hits') return hits;

  // Music: plucked. One step lower in every cave, from the core on one step higher.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let a = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      a += (saw - a) * (0.03 + bright * Math.exp(-t * 26));
      return a * Math.min(1, t * 900) * Math.exp(-t * 11) * Math.min(1, (seconds - t) * 50);
    });
  };
  const BASS = [48, 55, 52, 55, 50, 57, 53, 55];
  const TUNE = [72, 0, 76, 79, 0, 76, 74, 0, 77, 0, 74, 71, 0, 74, 72, 0];
  const steps = 16 * Math.round(SECONDS / 0.143 / 16);
  const beat = SECONDS / steps;
  for (let k = 0; k < steps; k++) {
    const at = k * beat;
    // It is silent at the core, and while the ball hangs in the night.
    if (at > core - 0.95 && at < core + 0.75) continue;
    if (at > TOP - 0.45 && at < TAP + 0.02) continue;
    const s = place(at);
    const near = Object.values(ROOMS).filter((r) => (s < CORE ? r.from < s : r.to > s)).length;
    const down = -Math.min(5, near);
    const full = at > TAP ? 1 : clamp(at / 7);
    if (k % 2 === 0)
      put(pluck(BASS[(k / 2) % 8] - 12 + down, 0.3, 0.2), at, 0.62, -0.1, 0.12, music);
    const m = TUNE[k % 16];
    if (m) put(pluck(m + down, 0.22, 0.42), at, 0.32, 0.2, 0.25, music);
    if (k % 4 === 0) put(thud(56, 0.16, 0.2), at, 0.28 + 0.3 * full, 0, 0.02, music);
    put(
      wind(
        0.045,
        () => 0.95,
        () => 0.5,
        (u) => (1 - u) ** 2,
      ),
      at,
      (k % 2 ? 0.34 : 0.16) * smooth(0, 1, full),
      0.2,
      0.05,
      music,
    );
  }

  const wet = send.map(hall);
  let level = 0;
  const duck = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const want = Math.min(1, Math.abs(hits[0][i] + hits[1][i]) * 1.6);
    level += (want - level) * (want > level ? 0.02 : 0.00012);
    duck[i] = level;
  }
  return dry.map((side, s) =>
    side.map((x, i) =>
      Math.tanh(
        (x + hits[s][i] * 1.1 + music[s][i] * 0.6 * (1 - 0.5 * duck[i]) + wet[s][i] * 0.9) * 0.85,
      ),
    ),
  );
}
