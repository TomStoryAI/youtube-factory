/** All sound of the film, computed and soft: real fork tones, close little noises, a warm bed of chords. Only the cat is real. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { slide, wind } from '../table/sound.mjs';
import {
  BACK,
  BUMP,
  FORKS,
  hamster,
  LEAVE,
  NOD,
  PAW,
  PURR,
  purr,
  SECONDS,
  SHIFT,
  TOUCH,
  WAKE,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 77;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** A fork that is touched softly: it blooms, and rings for a long time. `off` detunes one ear, so the tone breathes. */
const ring = (f, seconds, off = 0) =>
  shape(
    seconds,
    (t) =>
      Math.sin(TAU * (f + off) * t) *
      (1 - Math.exp(-t * 55)) *
      Math.exp((-t * 3.4) / seconds) *
      Math.min(1, (seconds - t) * 2),
  );
/** A finger wrapped in felt. */
const felt = (f, seconds, dark = 0.06) => {
  let [a, b] = [0, 0];
  return shape(seconds, (t) => {
    a += (noise() - a) * dark;
    b += (a - b) * dark;
    return (
      (0.8 * Math.sin(TAU * f * t) * Math.exp((-t * 7) / seconds) +
        5 * b * Math.exp((-t * 11) / seconds)) *
      Math.min(1, t * 400)
    );
  });
};
/** A drop, or a bubble: a tiny tone that slides up. */
const drop = (f, seconds = 0.07) => {
  let p = 0;
  return shape(seconds, (t) => {
    p += (f * (1 + 0.9 * (t / seconds) ** 2)) / RATE;
    return Math.sin(TAU * p) * Math.min(1, t * 700) * Math.exp((-t * 5) / seconds);
  });
};

/** cat: the recording of a real purr; without it she is silent. */
export function compose(only, cat) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, bed] = [lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.15, to = dry) => {
    const from = Math.round(at * RATE);
    // The film is a circle: what rings on after the end is heard at the beginning.
    for (let i = 0; i < sample.length; i++) {
      const n = (from + i + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      to[0][n] += l;
      to[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };
  // The forks. The low ones get their octaves softly added, as a wooden table would: a phone cannot play 32 Hz.
  const PARTS = [
    [
      [1, 0.17],
      [0.5, 0.05],
    ],
    [
      [1, 0.26],
      [2, 0.03],
    ],
    [
      [1, 0.36],
      [2, 0.12],
      [3, 0.03],
    ],
    [
      [1, 0.42],
      [2, 0.2],
      [3, 0.09],
      [4, 0.06],
    ],
    [
      [1, 0.42],
      [2, 0.26],
      [3, 0.12],
      [4, 0.12],
      [6, 0.05],
    ],
  ];
  for (const f of FORKS) {
    PARTS[f.i].forEach(([k, gain], n) => {
      const long = (3.9 - 0.2 * f.i) / (1 + 0.25 * n);
      put(ring(f.hertz * k, long, 0.28), f.at, gain, -0.75, 0.22);
      put(ring(f.hertz * k, long, -0.28), f.at, gain, 0.75, 0.22);
    });
    // The hammer: soft wood, never a clang.
    put(felt(190 - 18 * f.i, 0.12), f.at - 0.004, 0.24, 0.1, 0.1);
    put(felt(620 - 70 * f.i, 0.05, 0.14), f.at - 0.002, 0.13, 0.05, 0.12);
  }
  if (only === 'forks') return dry;

  // Water: drops, close to the ear, and a quiet swish.
  for (let i = 0; i < 26; i++) {
    const at = TOUCH[0] + 0.12 + 2.5 * rand() ** 1.25;
    put(
      drop(480 + 900 * rand(), 0.05 + 0.05 * rand()),
      at,
      0.05 + 0.05 * rand(),
      1.4 * rand() - 0.7,
      0.3,
    );
  }
  // Sand: thousands of grains that hop, loudest while they walk.
  for (const [at, long] of [
    [TOUCH[1] + 0.08, 1.2],
    [SHIFT, 1.4],
  ]) {
    for (const side of [-1, 1]) {
      let [a, b, tick] = [0, 0, 0];
      put(
        shape(long + 0.25, (t) => {
          const u = t / (long + 0.25);
          if (rand() < 0.035) tick = 0.4 + 0.6 * rand();
          tick *= 0.985;
          a += (noise() * tick - a) * 0.55;
          b += (a - b) * 0.12;
          return (a - b) * Math.sin(Math.PI * u ** 0.8) ** 1.3;
        }),
        at,
        0.24,
        0.8 * side,
        0.08,
      );
    }
  }
  // Jelly: blub, blub, blub, slower and softer.
  for (let i = 0; i < 6; i++)
    put(
      drop(150 + 26 * (i % 2), 0.17),
      TOUCH[2] + 0.12 + i * 0.217,
      0.3 * Math.exp(-i * 0.4),
      i % 2 ? 0.35 : -0.35,
      0.12,
    );
  // He nods off, and he was not asleep at all.
  put(slide(980, 760, 0.3, 0.6), NOD - 0.75, 0.018, -0.1, 0.25);
  put(slide(1150, 1650, 0.11, 0.7), NOD + 0.02, 0.04, -0.1, 0.2);
  put(felt(150, 0.1), NOD + 0.34, 0.2, -0.1, 0.05);
  // Fluff: a breath, and the seeds sail away with a little glitter.
  const air = (at, seconds, gain, pan = 0, bright = 0.16) =>
    put(
      wind(
        seconds,
        (u) => bright * (0.5 + 0.8 * Math.sin(Math.PI * u)),
        () => 0.03,
        (u) => Math.sin(Math.PI * u) ** 2,
      ),
      at,
      gain,
      pan,
      0.2,
    );
  air(TOUCH[3] + 0.05, 1.5, 0.6, -0.3);
  air(TOUCH[3] + 0.9, 1.6, 0.45, 0.35);
  for (let i = 0; i < 9; i++) {
    const f = midi([84, 88, 91, 95, 96][i % 5]);
    put(ring(f, 0.9), TOUCH[3] + 0.35 + i * 0.21, 0.013, rand() * 1.4 - 0.7, 0.8);
  }
  // Like a phone on a table, but the table is a meadow.
  {
    const long = BUMP - LEAVE[4] + 0.05;
    let [a, b, c] = [0, 0, 0];
    put(
      shape(long, (t) => {
        const beat = Math.max(0, Math.sin(TAU * 32 * t)) ** 2;
        a += (noise() - a) * 0.12;
        b += (a - b) * 0.12;
        c += (b - c) * 0.02;
        const on = Math.min(1, t * 5) * Math.min(1, (long - t) * 8);
        return ((b - c) * 2.4 * beat + 0.14 * Math.sin(TAU * 128 * t) * beat) * on;
      }),
      LEAVE[4],
      0.5,
      0.1,
      0.08,
    );
    air(LEAVE[4], long, 0.5, 0.1, 0.3);
  }
  // Into the fur.
  put(felt(88, 0.3, 0.04), BUMP - 0.02, 0.5, 0, 0.1);
  air(BUMP - 0.03, 0.4, 0.4, 0, 0.12);
  // Little feet in the grass.
  let before = false;
  let next = 0;
  for (let t = 0; t < SECONDS; t += 1 / 240) {
    const on = hamster(t).run > 0.3;
    if (on && (!before || t >= next)) {
      let [a, b] = [0, 0];
      put(
        shape(0.06, (x) => {
          a += (noise() - a) * 0.3;
          b += (a - b) * 0.06;
          return (a - b) * Math.sin((Math.PI * x) / 0.06) ** 2;
        }),
        t,
        0.2 + 0.1 * rand(),
        rand() * 0.6 - 0.3,
        0.05,
      );
      next = t + 0.082;
    }
    before = on;
  }
  // The purr: both ears hear the same cat, one a hair later, as if she lay right beside you.
  if (cat) {
    const long = WAKE + 0.25 - PURR;
    const near = shape(long, (t, i) => (cat[i] ?? 0) * purr(PURR + t));
    put(near, PURR, 1, -0.25, 0.03);
    put(near, PURR + 0.0004, 1, 0.25, 0.03);
  }
  // A paw as a blanket.
  put(felt(70, 0.35, 0.03), PAW[1] - 0.06, 0.4, 0.1, 0.1);
  air(PAW[0] + 0.3, 0.7, 0.25, 0.2, 0.1);

  // The bed: slow chords, tuned to the forks (C = 256 Hz), one for every fork, always lower and rounder.
  const tuned = (m) => (midi(m) * 256) / midi(60);
  const chord = (list, at, seconds, gain) =>
    list.forEach((m, j) => {
      for (const side of [-1, 1]) {
        const f = tuned(m) * (1 + side * 0.0012);
        put(
          shape(seconds, (t) => {
            const swell = Math.min(1, t / 0.9) ** 1.5 * Math.min(1, (seconds - t) / 1.4);
            return (
              (Math.sin(TAU * f * t + j) +
                0.22 * Math.sin(TAU * 2 * f * t) +
                0.07 * Math.sin(TAU * 3 * f * t)) *
              swell *
              (0.85 + 0.15 * Math.sin(TAU * 0.31 * t + j * 1.7))
            );
          }),
          at,
          gain / list.length,
          side * (0.3 + 0.12 * j),
          0.25,
          bed,
        );
      }
    });
  const BED = [
    [48, 55, 64, 67, 74],
    [45, 52, 60, 67, 71],
    [41, 53, 60, 64, 69],
    [43, 50, 59, 62, 69],
    [48, 52, 55, 62, 67],
  ];
  TOUCH.forEach((at, i) => {
    chord(BED[i], at - 0.3, (TOUCH[i + 1] ?? 20) - at + 1.6, 0.17);
  });
  chord([36, 48, 55, 64, 67], 19.2, WAKE + 1 - 19.2, 0.17);
  // Yes! And home: the forks once more, upwards, and the next one is the first tone of the film.
  put(slide(700, 1250, 0.14, 0.7), WAKE + 0.01, 0.05, 0, 0.25);
  put(felt(150, 0.12), WAKE + 0.02, 0.25, 0, 0.1);
  chord([43, 50, 59, 62, 67], WAKE + 0.1, SECONDS - WAKE + 1.1, 0.15);
  [43, 48, 55, 60, 64, 67].forEach((m, i) => {
    const at = BACK + 0.12 + i * 0.235;
    put(ring(tuned(m), 1.6), at, 0.13 - 0.012 * i, i % 2 ? 0.45 : -0.45, 0.35, bed);
    put(ring(tuned(m + 12), 1.1), at, 0.04, i % 2 ? 0.45 : -0.45, 0.35, bed);
  });
  // A music box that gets slower and slower, like he does.
  const TUNE = [76, 79, 84, 83, 79, 76, 74, 76, 81, 79, 76, 72, 74, 79, 76, 74, 72, 67, 72, 76];
  let at = 0.9;
  for (let i = 0; i < TUNE.length; i++) {
    put(ring(tuned(TUNE[i]), 1.5), at, 0.035, i % 2 ? 0.4 : -0.4, 0.5, bed);
    put(ring(tuned(TUNE[i] + 12), 0.6), at, 0.008, i % 2 ? 0.4 : -0.4, 0.4, bed);
    at += 0.62 + 0.032 * i;
  }
  const wet = send.map((x) => {
    const twice = new Float32Array(total * 2);
    twice.set(x);
    twice.set(x, total);
    return hall(twice).subarray(total);
  });
  return dry.map((side, s) =>
    side.map((x, i) => {
      const t = i / RATE;
      return Math.tanh((x + bed[s][i] * (1 - 0.6 * purr(t)) + wet[s][i] * 0.5) * 0.62);
    }),
  );
}
