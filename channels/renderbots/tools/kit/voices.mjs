/** Soft voices and a mixing desk whose end runs into its beginning. Nothing here is shrill. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';

export { midi, noise, RATE, shape };

const TAU = Math.PI * 2;
/** A tone from its harmonics: [times, loud, how much faster it fades]. No attack is a click. */
export const tone = (m, seconds, list, { soft = 500, decay = 4.5 } = {}) => {
  const f = midi(m);
  return shape(
    seconds,
    (t) =>
      list.reduce(
        (s, [k, g, d]) => s + g * Math.sin(TAU * f * k * t) * Math.exp((-t * decay * d) / seconds),
        0,
      ) *
      (1 - Math.exp(-t * soft)) *
      Math.min(1, (seconds - t) * 14),
  );
};
export const VOICES = {
  marimba: (m, s = 0.9) =>
    tone(m, s, [
      [1, 1, 1.2],
      [3.93, 0.16, 5],
      [9.2, 0.03, 9],
    ]),
  harp: (m, s = 1.3) =>
    tone(m, s, [
      [1, 0.8, 1],
      [2, 0.3, 1.8],
      [3, 0.14, 2.8],
      [4, 0.06, 4],
    ]),
  flute: (m, s = 0.42) => {
    const f = midi(m);
    let a = 0;
    return shape(s, (t) => {
      a += (noise() - a) * 0.12;
      const breath = Math.min(1, t * 26) * Math.min(1, (s - t) * 9);
      const shake = 0.0035 * Math.min(1, t * 4) * Math.sin(TAU * 5.2 * t);
      return (
        breath *
        (0.7 * Math.sin(TAU * f * t + f * shake) + 0.1 * Math.sin(TAU * 2 * f * t) + 0.1 * a)
      );
    });
  },
  box: (m, s = 1.5) =>
    tone(m, s, [
      [1, 0.9, 1],
      [2, 0.2, 2.1],
      [4.07, 0.08, 5],
    ]),
  glass: (m, s = 2.4) =>
    tone(
      m,
      s,
      [
        [1, 0.8, 1],
        [2.01, 0.14, 1.6],
      ],
      { soft: 90 },
    ),
  // Plucked with the hand on the string: a small tune for a small man.
  tiptoe: (m, s = 0.26) =>
    tone(m, s, [
      [1, 1, 1.2],
      [2, 0.25, 2.4],
      [3, 0.08, 4],
    ]),
  piano: (m, s = 1.1) => {
    const f = midi(m);
    return shape(
      s,
      (t) =>
        Math.sin(TAU * f * t + 0.9 * Math.exp(-t * 7) * Math.sin(TAU * f * t)) *
        Math.exp((-t * 3.4) / s) *
        (1 - Math.exp(-t * 400)) *
        Math.min(1, (s - t) * 14),
    );
  },
  // Somebody very big and very calm: it says no.
  low: (m, s = 0.3) =>
    tone(
      m,
      s,
      [
        [1, 1, 0.7],
        [2, 0.45, 1],
        [3, 0.16, 1.6],
        [4, 0.05, 2.4],
      ],
      { soft: 70, decay: 2.6 },
    ),
};
/** Warm voices that come and go slowly. */
export const pad = (notes, seconds) =>
  shape(
    seconds,
    (t) =>
      notes.reduce((s, n, j) => {
        const f = midi(n);
        return (
          s +
          Math.sin(TAU * f * t + 0.6 * Math.sin(TAU * (0.21 + 0.05 * j) * t)) +
          0.2 * Math.sin(TAU * f * 2 * t)
        );
      }, 0) *
      Math.min(1, t * 5) *
      Math.min(1, (seconds - t) * 5),
  );
/** Something soft comes down: cloth, knees, a body on sand. */
export const flump = (f, seconds, colour = 0.05) => {
  let [a, b] = [0, 0];
  return shape(seconds, (t) => {
    a += (noise() - a) * colour;
    b += (a - b) * colour * 1.6;
    return (
      (Math.sin(TAU * (f * t + 1.1 * (1 - Math.exp(-t * 30)))) + 4 * b) *
      Math.exp((-t * 5) / seconds) *
      (1 - Math.exp(-t * 260))
    );
  });
};
export const air = (seconds, colour, curve) => {
  let [a, b, c] = [0, 0, 0];
  return shape(seconds, (t) => {
    const u = t / seconds;
    a += (noise() - a) * colour(u);
    b += (a - b) * colour(u);
    c += (b - c) * 0.012;
    return (b - c) * curve(u);
  });
};
export const bubble = (m, seconds = 0.09, bend = 0.5) => {
  let p = 0;
  return shape(seconds, (t) => {
    p += (midi(m) * (1 + bend * (t / seconds) ** 2)) / RATE;
    return Math.sin(TAU * p) * Math.min(1, t * 400) * Math.exp((-t * 4) / seconds);
  });
};

/** Something small opens: a cork, a mouth, a button. */
export const popp = (m, seconds = 0.07) => bubble(m, seconds, 1.6);

export const all = (list, play) => {
  for (const [i, m] of list.entries()) play(m, i);
};
/** put(sample, at, gain, pan, wet) lays a sound on the tape; what rings on after the end belongs to the beginning. */
export function desk(seconds) {
  const total = Math.round(seconds * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send] = [lane(), lane()];
  // A sample is one lane, or [left, right] of a real recording.
  const put = (sample, at, gain, pan = 0, wet = 0.2) => {
    const from = Math.round(at * RATE);
    const [a, b] = sample.length === 2 && sample[0].length ? sample : [sample, sample];
    for (let i = 0; i < a.length; i++) {
      const n = (((from + i) % total) + total) % total;
      const l = a[i] * gain * Math.min(1, 1 - pan);
      const r = b[i] * gain * Math.min(1, 1 + pan);
      dry[0][n] += l;
      dry[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };
  /** The recorded cat, as long as wanted; speed below 1 makes her bigger. */
  const hum = (purr, long, speed = 1) =>
    shape(long, (t) => {
      const x = (t * RATE * speed) % (purr.length - 1);
      const i = Math.floor(x);
      return (
        (purr[i] + (purr[i + 1] - purr[i]) * (x - i)) *
        Math.min(1, t * 2.5) *
        Math.min(1, (long - t) * 3)
      );
    });
  /** curve: [second, loudness], so that a film breathes; without it everything stays as it was laid. */
  const mix = (curve = [[0, 1]]) => {
    const loud = (t) => {
      const i = curve.findIndex(([at]) => at > t);
      if (i < 0) return curve.at(-1)[1];
      if (i === 0) return curve[0][1];
      const [[a, x], [b, y]] = [curve[i - 1], curve[i]];
      return x * (y / x) ** ((t - a) / (b - a));
    };
    const wet = send.map(hall);
    return dry.map((side, s) =>
      side.map((x, i) => Math.tanh((x + wet[s][i] * 0.7) * 0.6 * loud(i / RATE))),
    );
  };
  return { put, hum, mix };
}

/**
 * A big animal that says "wraah": harmonics of a low voice under a mouth that opens and closes. Never sharp, nothing over 1.8 kHz.
 * f: pitch in Hz; rough: how much it rattles; mouth(u): 0 closed, 1 open.
 */
export const growl = (
  f,
  seconds,
  { rough = 0.5, mouth = (u) => Math.sin(Math.PI * u ** 0.7), drop = 0.25 } = {},
) => {
  let p = 0;
  const many = Math.floor(1800 / f);
  return shape(seconds, (t) => {
    const u = t / seconds;
    const open = mouth(u);
    const now = f * (1 + 0.16 * Math.sin(Math.PI * u) - drop * u ** 3 + 0.02 * Math.sin(t * 31));
    p += now / RATE;
    const [a, b] = [300 + 420 * open, 700 + 520 * open];
    let sum = 0;
    for (let k = 1; k <= many; k++) {
      const h = k * now;
      const g =
        Math.exp(-(((h - a) / 170) ** 2)) +
        0.45 * Math.exp(-(((h - b) / 220) ** 2)) +
        0.5 / k ** 1.5;
      sum += (g / Math.sqrt(k)) * Math.sin(TAU * k * p + k * k * 0.7);
    }
    const rattle = 1 - rough * (0.5 + 0.5 * Math.sin(TAU * 26 * t + 2 * Math.sin(t * 17)));
    return sum * rattle * Math.min(1, u * 9) * Math.min(1, (1 - u) * 4) * (0.35 + 0.65 * open);
  });
};
