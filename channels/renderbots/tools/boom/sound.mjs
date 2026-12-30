/** All sound of the film, computed: every firework is lower, longer and wider than the one before. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  BURSTS,
  CLIMB,
  JUMP,
  LEAVE,
  LENGTH,
  MOON,
  NEXT,
  POP,
  real,
  STEP,
  STEPS,
  smooth,
  TOUCH,
  WIDE,
} from './model.mjs';

let seed = 77;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const bell = (f, seconds, decay) =>
  partials(
    seconds,
    [
      [f, 0.6],
      [f * 2.76, 0.28, 1.7],
      [f * 5.4, 0.12, 2.6],
    ],
    decay,
  );
/** What is really set off: the last one is the sparkler. */
export const BANGS = BURSTS.slice(1, -1).map((b) => ({
  ...b,
  at: real(b.at),
  climb: real(b.at) - real(b.at - CLIMB),
}));
/** One chord for every firework: C, a, F, G and home again, then the same once more from higher up. */
const CHORDS = [
  [48, 64, 67, 72],
  [45, 64, 69, 72],
  [41, 65, 69, 72],
  [43, 67, 71, 74],
  [48, 67, 72, 76],
  [45, 69, 72, 76],
  [41, 69, 72, 77],
  [43, 71, 74, 79],
  [48, 72, 76, 79],
  [45, 72, 76, 81],
  [41, 69, 77, 81],
  [43, 71, 79, 83],
  [45, 72, 76, 84],
  [48, 76, 79, 84],
];

/** only: 'hits' for the test. rockets: false leaves out the two rockets in front of the cat. */
/** The two rockets in front of the cat: soft fizz, a small jump, a pop, more fizz, and a deep push that lifts the big one. */
function opening(put) {
  const fizz = (from, to, gain, tone, pan) =>
    put(
      wind(
        to - from,
        (u) => tone + 0.12 * u,
        () => 0.05,
        (u, t) =>
          Math.min(1, t * 30) *
          (0.55 + 0.45 * u) *
          Math.min(1, (1 - u) * 12) *
          (0.8 + 0.2 * Math.sin(t * 61) * Math.sin(t * 23)),
      ),
      from,
      gain,
      pan,
      0.12,
    );
  fizz(TOUCH, JUMP, 0.3, 0.3, 0.3);
  fizz(NEXT, LEAVE, 0.42, 0.2, 0.25);
  // The cork in the bottle.
  put(wood(420, 0.09), JUMP, 0.5, 0.3, 0.15);
  put(
    wind(
      POP - JUMP,
      (u) => 0.15 + 0.2 * u,
      () => 0.05,
      (u) => Math.sin(Math.PI * u),
    ),
    JUMP,
    0.35,
    0.3,
    0.15,
  );
  put(thud(190, 0.22, 0.8), POP, 0.42, 0.25, 0.2);
  for (let i = 0; i < 16; i++)
    put(wood(1500 + 1400 * rand(), 0.02), POP + 0.1 + 0.5 * rand(), 0.07, 0.6 * rand(), 0.2);
  const goes = real(BURSTS[1].at);
  put(thud(78, 0.5, 0.6), LEAVE, 0.5, 0.15, 0.2);
  put(
    wind(
      goes - LEAVE + 0.1,
      (u) => 0.05 + 0.1 * (1 - u),
      () => 0.03,
      (u, t) => Math.min(1, t * 14) * (1 - 0.55 * u) * Math.min(1, (1 - u) * 8),
    ),
    LEAVE,
    1.1,
    0.12,
    0.2,
  );
}

export function compose(only, rockets = true) {
  const total = Math.round(LENGTH * RATE);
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

  for (const { k: n, at, climb } of BANGS) {
    // Out in space it cannot get any lower: a phone would play nothing.
    const k = Math.min(n, 8);
    const big = (k - 1) / 7;
    // The bang: from a pop to something you feel in your belly.
    put(
      thud(150 * 0.8 ** k + 18, 0.28 + 0.12 * k, 0.9 + 0.7 * big),
      at,
      0.42 + 0.3 * big,
      0,
      0.16,
      hits,
    );
    put(
      wind(
        0.35 + 0.12 * k,
        (u) => 0.5 * (1 - u) ** 2 * (1 - 0.6 * big) + 0.03,
        () => 0.006,
        (_u, t) => Math.exp(-t * (9 - 5 * big)) * Math.min(1, t * 400),
      ),
      at,
      0.5 + 0.35 * big,
      0,
      0.25,
      hits,
    );
    if (only === 'hits') continue;
    // From the city on every bang rolls away over the land.
    if (k > 3) {
      // Phones play no bass: the body of the bang sits where they can.
      put(thud(330 - 14 * k, 0.55 + 0.05 * k, 0.7), at, 0.2 + 0.3 * big, 0, 0.22);
      put(
        wind(
          0.5 + 0.08 * k,
          (u) => 0.2 * (1 - u) + 0.07,
          () => 0.03,
          (u, t) => (1 - u) ** 2.5 * Math.min(1, t * 200),
        ),
        at,
        0.45 + 0.75 * big,
        0,
        0.25,
      );
      put(thud(62 - 3 * k, 0.7 + 0.12 * k, 0.4), at + 0.01, 0.2 + 0.18 * big, 0, 0.3);
      put(
        wind(
          0.9 + 0.1 * k,
          (u) => 0.05 + 0.03 * (1 - u),
          () => 0.02,
          (u, t) => (1 - u) ** 2 * (0.7 + 0.3 * Math.sin(t * 31) * Math.sin(t * 13)),
        ),
        at + 0.05,
        0.5 * big,
        0,
        0.3,
      );
    }
    // It crackles while the stars go out.
    for (let i = 0; i < 34; i++) {
      const u = 0.42 + 0.75 * rand();
      put(
        wood(2600 + 2600 * rand() - 1500 * big, 0.018),
        at + u,
        0.05 + 0.05 * rand(),
        rand() * 1.4 - 0.7,
        0.2,
      );
    }
    // The next rocket whistles, a little lower every time. In space nobody whistles.
    if (k < 8 && !(rockets && k === 1)) {
      const f = 1150 * 0.86 ** k;
      put(slide(f, f * 2.1, climb, 1.3), at - climb, 0.055, 0.1, 0.3);
      put(
        wind(
          climb,
          (u) => 0.16 + 0.2 * u,
          () => 0.05,
          (u) => u * (1 - u) * 3,
        ),
        at - climb,
        0.16,
        0.1,
        0.2,
      );
    }
  }
  if (only === 'hits') return hits;

  if (rockets) opening(put);
  // The sparkler: a fizz made of very many very small cracks, there at the beginning and at the end.
  const spark = real(BURSTS.at(-1).at);
  const from = spark - 0.12;
  const long = LENGTH - from + 2.4;
  let [a, b] = [0, 0];
  put(
    shape(long, (t) => {
      const x = noise();
      a += (x - a) * 0.75;
      b += (a - b) * 0.18;
      const crack = Math.abs(noise()) > 0.985 ? 2.6 : 0.55;
      return (a - b) * crack * smooth(0, 0.45, t) * (1 - smooth(long - 1.7, long, t)) ** 1.3;
    }),
    from,
    0.17,
    0.18,
    0.1,
  );
  // The moon whizzes past.
  put(
    wind(
      0.7,
      (u) => 0.08 + 0.4 * Math.sin(Math.PI * u) ** 2,
      () => 0.03,
      (u) => Math.sin(Math.PI * u) ** 3,
    ),
    real(STEP * Math.log10(MOON[2] / 2.35 / WIDE)) - 0.3,
    0.6,
    -0.3,
    0.25,
  );
  // The solar system is a spark: one soft chime.
  put(bell(midi(84), 1.6, 3), spark, 0.2, 0.2, 0.4);
  put(bell(midi(91), 1.6, 3.4), spark + 0.12, 0.13, -0.2, 0.4);

  const string = (m, seconds, bright) => {
    const f = midi(m);
    let [p, q] = [0, 0];
    return shape(seconds, (t) => {
      const saw = [1, 1.005, 0.995].reduce((s, d) => s + 2 * ((f * d * t) % 1) - 1, 0) / 3;
      p += (saw - p) * bright;
      q += (p - q) * bright;
      return q * Math.min(1, t * 12) * Math.min(1, (seconds - t) * 5);
    });
  };
  CHORDS.forEach((chord, i) => {
    // The music hurries with the flight.
    const at = real(BURSTS[1].at + (i - 1) * STEP);
    const step = real(BURSTS[1].at + i * STEP) - at;
    const far = i / (STEPS - 1);
    // Bells run up into the next bang.
    for (let j = 0; j < 8; j++) {
      const m = chord[1 + ((j + (j > 3 ? 1 : 0)) % 3)] + (j > 3 ? 12 : 0);
      const soft = i === STEPS - 1 && j > 4 ? 0.4 : 1;
      put(
        bell(midi(m), 0.6, 6),
        at + (j * step) / 8,
        (0.085 + 0.05 * far) * soft,
        j % 2 ? 0.35 : -0.35,
        0.3,
        music,
      );
    }
    put(string(chord[0], step * 1.05, 0.05 + 0.05 * far), at, 0.3 + 0.35 * far, 0, 0.1, music);
    if (i > 1)
      for (const m of chord.slice(1))
        put(
          string(m, step * 1.05, 0.05 + 0.09 * far),
          at,
          0.12 + 0.12 * far,
          (m % 3) * 0.25 - 0.25,
          0.25,
          music,
        );
    // A drum on every half step, from the third firework on.
    if (i > 2)
      for (let j = 0; j < 4; j++)
        put(
          thud(j % 2 ? 90 : 58, 0.16, 0.25),
          at + (j * step) / 4,
          (j % 2 ? 0.2 : 0.34) + 0.1 * far,
          0,
          0.03,
          music,
        );
  });

  const wet = send.map(hall);
  return dry.map((side, s) =>
    side.map((x, i) => Math.tanh((x + hits[s][i] + music[s][i] * 0.6 + wet[s][i]) * 0.8)),
  );
}
