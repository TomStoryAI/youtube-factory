/** Every bump is the next note of a lullaby, deeper and softer the bigger the cat. The last note belongs to the giant. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { AWAKE, BUMP, COUNT, FUR, hits, NOD, PEEK, SECONDS, SONG } from './model.mjs';

const TAU = Math.PI * 2;
const KEY = 72;
/** A music box: a soft pling with a wooden body. */
const box = (note, seconds) => {
  const f = midi(note);
  return shape(
    seconds,
    (t) =>
      (Math.sin(TAU * f * t) * Math.exp((-t * 4.2) / seconds) +
        0.22 * Math.sin(TAU * f * 2 * t) * Math.exp((-t * 9) / seconds) +
        0.1 * Math.sin(TAU * f * 4.07 * t) * Math.exp((-t * 22) / seconds)) *
      (1 - Math.exp(-t * 900)) *
      Math.min(1, (seconds - t) * 12),
  );
};
/** Fur meets fur: a cushion that falls on a carpet. k: 0 the kitten, 1 the giant. */
const flump = (k) => {
  let [a, b] = [0, 0];
  const colour = 0.16 * (1 - k) ** 2 + 0.018;
  const f = 170 * (1 - k) ** 1.5 + 44;
  const slow = 26 * (1 - k) ** 2 + 4.5;
  return shape(0.2 + 1.5 * k, (t) => {
    a += (noise() - a) * colour;
    b += (a - b) * colour * 1.6;
    return (
      (Math.sin(TAU * (f * t + 1.2 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * slow) +
        (3.2 + 5 * k) * b * Math.exp(-t * slow * 1.1)) *
      (1 - Math.exp((-t * 300) / (1 + 3 * k)))
    );
  });
};
const air = (seconds, colour, curve) => {
  let [a, b] = [0, 0];
  return shape(seconds, (t) => {
    const u = t / seconds;
    a += (noise() - a) * colour(u);
    b += (a - b) * 0.01;
    return (a - b) * curve(u);
  });
};
/** Warm voices that come and go slowly. */
const pad = (notes, seconds) =>
  shape(
    seconds,
    (t) =>
      notes.reduce((s, n, j) => {
        const f = midi(n);
        return (
          s +
          Math.sin(TAU * f * t + 0.6 * Math.sin(TAU * (0.21 + 0.05 * j) * t)) +
          0.25 * Math.sin(TAU * f * 2 * t)
        );
      }, 0) *
      Math.min(1, t * 3) *
      Math.min(1, (seconds - t) * 2.2),
  );
const bubble = (f, seconds = 0.08) => {
  let p = 0;
  return shape(seconds, (t) => {
    p += (f * (1 + 0.8 * (t / seconds) ** 2)) / RATE;
    return Math.sin(TAU * p) * Math.min(1, t * 600) * Math.exp((-t * 5) / seconds);
  });
};

/** cat: the recording of a real purr; without it nobody purrs. */
export function compose(cat) {
  const total = Math.round(SECONDS * RATE);
  const dry = [new Float32Array(total), new Float32Array(total)];
  const send = [new Float32Array(total), new Float32Array(total)];
  // What rings past the end rings on at the beginning: the film goes round.
  const put = (sample, at, gain, pan = 0, wet = 0.2) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      dry[0][n] += l;
      dry[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };

  SONG.forEach(([step], j) => {
    const k = j / (COUNT - 1);
    const at = hits[j + 2];
    const pan = j % 2 ? 0.16 : -0.16;
    // The tune stays where the ear finds it; big cats add their octaves below.
    put(box(KEY + step, 1.3 + 0.9 * k), at, 0.3, pan, 0.35);
    put(box(KEY - 12 + step, 1.4 + k), at, 0.1 + 0.2 * k, pan, 0.3);
    if (k > 0.3) put(box(KEY - 24 + step, 1.6 + k), at, 0.34 * (k - 0.3), 0, 0.25);
    if (k > 0.55) put(box(KEY - 36 + step, 1.9), at, 0.55 * (k - 0.55), 0, 0.15);
    put(flump(0.72 * k), at, 0.28 + 0.2 * k, pan, 0.12 + 0.15 * k);
  });

  // The harmony under the tune; it ends on a question.
  const [C, F, G] = [
    [48, 55, 64],
    [53, 57, 60],
    [43, 53, 59],
  ];
  for (const [chord, from, to] of [
    [C, 1, 9],
    [C, 9, 11],
    [G, 11, 12],
    [F, 12, 14],
    [C, 14, 15],
    [G, 15, 18],
  ])
    put(pad(chord, hits[to] - hits[from] + 0.45), hits[from], 0.055, 0, 0.4);
  put(pad(G, NOD - BUMP + 0.6), BUMP, 0.04, 0, 0.5);

  // The one that is awake: two blinks, and a slow lean it cannot stop.
  put(bubble(620), hits[AWAKE - 1] + 0.1, 0.16, 0.2, 0.2);
  put(bubble(760), hits[AWAKE - 1] + 0.26, 0.16, 0.2, 0.2);
  for (let n = 0; n < 4; n++)
    put(bubble(500 - 40 * n, 0.07), hits[AWAKE] + 0.3 + n * 0.21, 0.1, 0.1, 0.2);

  // The giant: two lids, a look, two lids.
  put(bubble(210, 0.16), PEEK + 0.05, 0.3, 0, 0.4);
  put(bubble(170, 0.2), NOD - 0.42, 0.3, 0, 0.4);
  // She leans, and the air has to go somewhere.
  put(
    air(
      FUR - NOD - 0.1,
      (u) => 0.008 + 0.05 * u * u,
      (u) => u ** 2.6 * Math.min(1, (1 - u) * 14),
    ),
    NOD,
    2.6,
    0,
    0.3,
  );
  const land = FUR - 0.16;
  put(flump(1), land, 1.1, 0, 0.25);
  put(flump(0.85), land + 0.05, 0.6, 0.1, 0.25);
  // The keynote at last, in every octave at once.
  [36, 48, 55, 60, 64, 67, 72, 76, 84].forEach((n, j) => {
    put(box(n, 3.4), land + 0.012 * j, j < 2 ? 0.34 : 0.15, (j % 3) * 0.2 - 0.2, 0.45);
  });
  put(pad([36, 48, 55, 64], 2.6), land, 0.07, 0, 0.4);

  if (cat) {
    // The same purr for everybody: as it is for the kitten, half as fast for the giant.
    const purr = (speed, seconds) =>
      shape(seconds, (t) => {
        const x = (t * RATE * speed) % (cat.length - 1);
        const i = Math.floor(x);
        return (
          (cat[i] + (cat[i + 1] - cat[i]) * (x - i)) *
          Math.min(1, t * 2.5) *
          Math.min(1, (seconds - t) * 2.5)
        );
      });
    put(purr(0.52, NOD + 1.4 - BUMP), BUMP + 0.1, 0.34, 0, 0.25);
    put(purr(1.12, 2.6), FUR + 0.75, 0.13, -0.1, 0.08);
  }
  const wet = send.map(hall);
  return dry.map((side, s) => side.map((x, i) => Math.tanh((x + wet[s][i] * 0.8) * 0.5)));
}
