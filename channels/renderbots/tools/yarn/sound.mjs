/** All sound of the film, computed: one tick for every turn of the thread, one little voice for whatever is left. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  BAA,
  CHEESE,
  clamp,
  EEP,
  FLEE,
  LAMP,
  LANDS,
  left,
  OH,
  PULLS,
  pullOf,
  QUACK,
  REWIND,
  SECONDS,
  STROKES,
  smooth,
  TAUT,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 41;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const bell = (f, seconds, decay) =>
  partials(
    seconds,
    [
      [f, 0.6],
      [f * 2.76, 0.3, 1.7],
      [f * 5.4, 0.15, 2.6],
    ],
    decay,
  );
/** A small mouth: a buzzing voice of the height `pitch(u)` through two openings `open(u)`. */
function mouth(seconds, pitch, open, shake) {
  let voice = 0;
  const f = [
    [0, 0],
    [0, 0],
  ];
  return shape(seconds, (t) => {
    const u = t / seconds;
    voice += pitch(u, t) / RATE;
    const buzz = 2 * (voice % 1) - 1;
    return (
      open(u).reduce((s, [hz, g], j) => {
        const w = 2 * Math.sin((Math.PI * hz) / RATE);
        f[j][0] += w * f[j][1];
        f[j][1] += w * (buzz - f[j][0] - 0.18 * f[j][1]);
        return s + f[j][1] * g;
      }, 0) *
      0.3 *
      shake(t) *
      Math.sin(u * Math.PI) ** 0.5
    );
  });
}
/** The thread, plucked. */
const twang = (f, seconds, decay) =>
  shape(seconds, (t) => {
    const bend = 1 + 0.06 * Math.exp(-t * 14);
    return (
      [1, 2, 3, 4, 5].reduce(
        (s, n) =>
          s + (Math.sin(TAU * f * n * bend * t) / n) * Math.exp(-t * decay * (0.6 + 0.4 * n)),
        0,
      ) *
      Math.min(1, t * 700) *
      Math.min(1, (seconds - t) * 30)
    );
  });
const pop = (f) => slide(f, f * 2.4, 0.07);

/** Moments at which something must be heard exactly in its picture. */
export const HITS = [
  ...PULLS.slice(0, 7).map((p) => p.to),
  LANDS,
  BAA,
  EEP,
  QUACK,
  LAMP,
  CHEESE,
  pullOf('earth').to,
  TAUT,
  OH,
];

/** only: 'hits' leaves out music, ticks and wind, so a test can look at the hits alone. */
export function compose(only) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music, hits] = [lane(), lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.12, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      // What rings on after the end belongs to the beginning: the film runs in a circle.
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      to[0][n] += l;
      to[1][n] += r;
      if (to === hits && only) continue;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };

  // The end of every thing slips out: pop.
  const POPS = { sock: 520, sofa: 330, sheep: 440, car: 300, house: 240, sun: 620, moon: 560 };
  for (const [id, f] of Object.entries(POPS)) put(pop(f), pullOf(id).to, 0.26, 0, 0.15, hits);
  // She sits on the ground now.
  put(thud(88, 0.24, 0.8), LANDS, 0.6, 0, 0.06, hits);
  // Baa. It is not amused.
  put(
    mouth(
      0.46,
      (u) => 390 - 70 * u,
      (u) => [
        [820 - 160 * u, 1],
        [1750, 0.6],
      ],
      (t) => 0.55 + 0.45 * Math.sign(Math.sin(TAU * 11 * t + 1)) * Math.min(1, t * 30),
    ),
    BAA,
    0.62,
    0.3,
    0.08,
    hits,
  );
  // Four tyres fall flat.
  for (let k = 0; k < 4; k++)
    put(thud(120 - 8 * k, 0.16, 0.9), pullOf('car').to + 0.32 + 0.03 * k, 0.3, -0.3, 0.08, hits);
  // Eep!
  put(slide(1500, 2700, 0.09), EEP, 0.2, -0.3, 0.12, hits);
  put(slide(2500, 1900, 0.07), EEP + 0.1, 0.13, -0.3, 0.12, hits);
  // Cheese: two notes that shrug.
  put(bell(1319, 0.5, 8), CHEESE, 0.26, -0.2, 0.2, hits);
  put(bell(988, 0.6, 7), CHEESE + 0.16, 0.24, -0.2, 0.2, hits);
  // The rubber duck has been found.
  put(slide(820, 1350, 0.09), QUACK, 0.22, -0.3, 0.12, hits);
  put(slide(1300, 760, 0.11), QUACK + 0.09, 0.15, -0.3, 0.12, hits);
  // Click.
  put(wood(1700, 0.04), LAMP, 0.34, 0.2, 0.12, hits);
  put(wood(1200, 0.04), LAMP + 0.05, 0.22, 0.2, 0.12, hits);
  // The last of the earth, and then nothing.
  put(thud(46, 0.6, 0.6), pullOf('earth').to, 0.62, 0, 0.3, hits);
  put(pop(130), pullOf('earth').to, 0.34, 0, 0.3, hits);
  put(twang(147, 0.9, 5), TAUT, 0.42, -0.2, 0.18, hits);
  // "Mrrp?"
  put(
    mouth(
      0.3,
      (u) => 470 + 420 * u * u,
      (u) => [
        [900 + 700 * u, 1],
        [2500, 0.5],
      ],
      (t) => 0.65 + 0.35 * Math.sin(TAU * 27 * t),
    ),
    OH,
    0.5,
    0,
    0.12,
    hits,
  );
  if (only === 'hits') return hits;

  // A tick for every turn that comes off; many of them are a purr, and it gets higher.
  const TURNS = {
    sock: 26,
    sofa: 44,
    sheep: 34,
    car: 42,
    house: 46,
    sun: 40,
    moon: 40,
    earth: 110,
    tail: 34,
  };
  const LOW = {
    sock: 900,
    sofa: 520,
    sheep: 700,
    car: 560,
    house: 420,
    sun: 800,
    moon: 740,
    earth: 260,
    tail: 1000,
  };
  for (const p of PULLS) {
    const n = TURNS[p.id];
    for (let i = 1; i < n; i++) {
      // left() = 1 - u^1.7
      const u = (i / n) ** (1 / 1.7);
      const at = p.at + u * (p.to - p.at);
      const f = LOW[p.id] * (1 + 0.9 * u) * (0.97 + 0.06 * rand());
      put(wood(f, 0.045), at, 0.13 + 0.06 * u, i % 2 ? 0.16 : -0.16, 0.08);
    }
    // The thread runs through the air.
    const long = p.to - p.at + 0.12;
    put(
      wind(
        long,
        (u) => 0.08 + 0.3 * u,
        () => 0.03,
        (u) => 0.15 + 0.85 * u * Math.min(1, (1 - u) * 14),
      ),
      p.at,
      p.id === 'earth' ? 0.42 : 0.2,
      0,
      0.12,
    );
  }
  // Every pull of the paw: a soft pluck.
  for (const [i, [a, b]] of STROKES.entries())
    put(twang(196 * 2 ** ((i % 5) / 12), 0.22, 16), a + (b - a) * 0.12, 0.13, 0.12, 0.1);

  // The engine runs away: little feet and a rattle that goes to the left.
  for (let i = 0; i < 22; i++) {
    const u = (i / 22) ** 0.7;
    put(
      wood(1250 + 260 * (i % 3) + 500 * u, 0.035),
      FLEE - 0.1 + 0.95 * u,
      0.15 * (1 - 0.8 * u),
      -0.3 - 0.5 * u,
      0.1,
    );
  }
  // The lamp hums.
  put(
    shape(1.2, (t) => Math.tanh(2 * Math.sin(TAU * 100 * t)) * Math.min(1, t * 20) * (1 - t / 1.2)),
    LAMP + 0.07,
    0.035,
    0.2,
  );
  // The earth goes: low and lower, until it stops.
  let q = 0;
  const long = pullOf('earth').to - pullOf('earth').at;
  put(
    shape(long, (t) => {
      const u = t / long;
      q += (44 + 60 * u ** 2) / RATE;
      return Math.sin(TAU * q) * u ** 1.5 * Math.min(1, (long - t) * 60);
    }),
    pullOf('earth').at,
    0.4,
    0,
    0.1,
  );
  // All of it winds back: everything in half a second.
  const back = SECONDS - REWIND;
  let r = 0;
  put(
    shape(back, (t) => {
      const u = t / back;
      r += (180 + 1100 * u ** 1.6) / RATE;
      return (
        (Math.sin(TAU * r) + 0.4 * Math.sin(TAU * r * 2.01)) *
        (0.6 + 0.4 * Math.sin(TAU * (24 + 30 * u) * t)) *
        Math.min(1, t * 30) *
        Math.min(1, (back - t) * 14)
      );
    }),
    REWIND,
    0.13,
    0,
    0.12,
  );
  put(
    wind(
      back,
      (u) => 0.08 + 0.5 * u,
      () => 0.03,
      (u) => Math.sin(u * Math.PI) ** 0.7,
    ),
    REWIND,
    0.42,
    0,
    0.12,
  );
  for (let i = 0; i < 46; i++) {
    const u = (i / 46) ** 0.8;
    put(wood(500 + 1500 * u, 0.04), REWIND + u * (back - 0.04), 0.12, rand() - 0.5, 0.08);
  }

  // Music: a tiptoe on plucked strings. It gets faster with the thread, and loses an instrument with everything that goes.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let low = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      low += (saw - low) * (0.03 + bright * Math.exp(-t * 26));
      return low * Math.min(1, t * 900) * Math.exp(-t * 9) * Math.min(1, (seconds - t) * 50);
    });
  };
  const BASS = [48, 45, 41, 43];
  const TUNE = [
    [72, 76, 79, 76, 77, 76, 74, 71],
    [69, 72, 76, 72, 74, 72, 71, 68],
    [65, 69, 72, 77, 76, 72, 69, 65],
    [67, 71, 74, 79, 77, 74, 71, 67],
  ];
  let at = 0;
  for (let s = 0; at < 11.02; s++) {
    const bar = Math.floor(s / 8) % 4;
    const fast = clamp(at / 11);
    const day = left('sun', at);
    if (s % 4 === 0) put(pluck(BASS[bar], 0.42, 0.2), at, 0.62, -0.12, 0.1, music);
    if (s % 4 === 2) put(pluck(BASS[bar] + 7, 0.3, 0.2), at, 0.42, -0.12, 0.1, music);
    put(pluck(TUNE[bar][s % 8], 0.26, 0.4), at, 0.36 * (0.4 + 0.6 * day), 0.2, 0.2, music);
    // The sheep's voice goes with its wool.
    if (at < pullOf('sheep').at && s % 2)
      put(pluck(TUNE[bar][(s + 3) % 8] + 12, 0.18, 0.5), at, 0.16, 0.35, 0.2, music);
    if (at < pullOf('house').to && s % 2 === 0) put(thud(62, 0.14, 0.2), at, 0.42, 0, 0.02, music);
    at += 0.25 - 0.09 * fast;
  }
  // Night, and the earth: held strings that climb with the thread.
  const pad = [45, 52, 57, 60, 64].map((m) => midi(m));
  const from = LAMP + 0.12;
  const until = pullOf('earth').to;
  const turn = pad.map(() => 0);
  put(
    shape(until - from, (t) => {
      const u = smooth(pullOf('earth').at, until, from + t);
      return (
        pad.reduce((s, f, i) => {
          turn[i] += (f * (1 + u * u)) / RATE;
          return s + Math.sin(TAU * turn[i] + 0.8 * Math.sin(TAU * 5 * t) * u);
        }, 0) *
        0.13 *
        (0.45 + 0.75 * u) *
        Math.min(1, t * 5) *
        Math.min(1, (until - from - t) * 60)
      );
    }),
    from,
    0.62,
    0,
    0.3,
    music,
  );
  // Space: very little.
  [84, 79].forEach((m, i) => {
    put(bell(midi(m), 0.8, 5), 11.42 + i * 0.36, 0.1, i ? 0.3 : -0.3, 0.4, music);
  });
  put(
    shape(TAUT - until, (t) => {
      const k = Math.min(1, t * 6) * Math.min(1, (TAUT - until - t) * 10);
      return (Math.sin(TAU * 55 * t) + 0.5 * Math.sin(TAU * 82.6 * t) + 0.2 * noise()) * k;
    }),
    until,
    0.05,
    0,
    0.2,
    music,
  );

  const wet = send.map(hall);
  return dry.map((side, s) =>
    side.map((x, i) => Math.tanh((x + hits[s][i] + music[s][i] * 0.7 + wet[s][i]) * 0.8)),
  );
}
