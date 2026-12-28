/** All sound of the film, computed: a wheel that becomes a turbine, one small tink, and a cat that spins. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  AGAIN,
  catRate,
  catTurns,
  clamp,
  HOT,
  heat,
  LEAP,
  PUSHES,
  SECONDS,
  SPIN,
  STOP,
  STORM,
  smooth,
  strides,
  wheelTurns,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 11;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** The moments at which a sum of turns passes the next whole step. */
function ticks(turns, perTurn, from, to) {
  const out = [];
  let last = Math.floor(turns.at(from) * perTurn);
  for (let t = from; t < to; t += 1 / 960) {
    const now = Math.floor(turns.at(t) * perTurn);
    if (now !== last) out.push(t);
    last = now;
  }
  return out;
}

export function compose() {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music] = [lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.12, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      // What rings on after the end belongs to the beginning: the film runs in a circle.
      const n = (((from + i) % total) + total) % total;
      const l = sample[i] * gain * Math.min(1, 1 - pan);
      const r = sample[i] * gain * Math.min(1, 1 + pan);
      to[0][n] += l;
      to[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };
  const burst = (at, seconds, bright, gain, wet = 0.2) =>
    put(
      wind(
        seconds,
        () => bright,
        () => 0.01,
        (_u, t) => Math.exp(-t * (5 / seconds)) * Math.min(1, t * 900),
      ),
      at,
      gain,
      0,
      wet,
    );

  // Four feet per stride, and a squeak once per turn, while it is still a hamster wheel.
  const calm = (from, to) => {
    for (const at of ticks(strides, 4, from, to))
      put(wood(900 + 260 * rand(), 0.05), at, 0.3 + 0.12 * rand(), 0.25, 0.08);
    for (const at of ticks(wheelTurns, 1, from, to))
      put(slide(1500, 1950, 0.13, 0.8), at, 0.11, 0.1, 0.2);
  };
  calm(0, PUSHES[0].at + 0.2);
  calm(AGAIN + 0.1, SECONDS);

  // The wheel sings higher and louder with every push, and is cut off in the middle of a sound.
  const start = PUSHES[0].at;
  let [p1, p2, a, b] = [0, 0, 0, 0];
  put(
    shape(STOP - start, (t) => {
      const h = heat(start + t);
      const f = 58 * 2 ** (h * 0.95);
      const wobble = 1 + 0.01 * Math.sin(TAU * 6.5 * t);
      p1 += (f * wobble) / RATE;
      p2 += (f * 5.02 * wobble) / RATE;
      const k = 0.015 + 0.07 * (h / 4) ** 2;
      a += (noise() - a) * k * 3;
      b += (a - b) * k;
      const beat = 0.7 + 0.3 * Math.sin(TAU * p1 * 0.25);
      const near = smooth(STOP - 0.9, STOP, start + t);
      return (
        (Math.tanh(2 * Math.sin(TAU * p1)) * 0.13 +
          Math.sin(TAU * p2) * 0.035 * (h / 4) ** 2 +
          (a - b) * 1.5 * beat * (0.25 + h / 4)) *
        Math.min(1, t * 8) *
        (0.3 + 0.7 * (h / 4)) *
        (1 + 0.25 * near)
      );
    }),
    start,
    0.34,
    0.05,
    0.12,
  );
  // The paw on the rim: every hit deeper than the last.
  PUSHES.forEach(({ at }, n) => {
    const i = n / 2;
    put(thud(82 - 17 * i, 0.4 + 0.2 * i, 0.9), at, 0.3 + 0.12 * i, -0.15, 0.15);
    put(wood(420 - 70 * i, 0.2), at, 0.24, -0.15, 0.12);
    burst(at, 0.18 + 0.12 * i, 0.3, 0.12 + 0.1 * i, 0.2);
    put(slide(200 + 80 * i, 900 + 700 * i, 0.4, 0.7), at + 0.02, 0.05, 0, 0.2);
    // The paw comes: a short breath of air.
    put(
      wind(
        0.22,
        (u) => 0.08 + 0.4 * u,
        () => 0.03,
        (u) => u ** 2,
      ),
      at - 0.2,
      0.3,
      -0.3,
      0.1,
    );
  });
  // The table and the seeds rattle.
  for (let t = STORM + 0.3; t < STOP - 0.03; t += 0.05 - 0.02 * clamp(heat(t) - 3))
    put(
      wood(500 + 1500 * rand(), 0.05),
      t + 0.02 * rand(),
      (0.03 + 0.04 * clamp(heat(t) - 3)) * (0.4 + rand()),
      rand() * 1.4 - 0.7,
      0.1,
    );
  // He hums a little tune, at 50,000 km/h.
  [79, 76, 79, 84].forEach((m, i) => {
    const f = midi(m);
    put(
      shape(
        0.24,
        (t) =>
          Math.sin(TAU * f * t + 0.5 * Math.sin(TAU * 6 * t)) *
          Math.min(1, t * 40) *
          Math.min(1, (0.24 - t) * 14),
      ),
      HOT + 0.75 + i * 0.25,
      0.26,
      0.2,
      0.2,
    );
  });

  // Tink. Then nothing at all.
  put(
    partials(
      0.4,
      [
        [2637, 0.6],
        [5274, 0.25, 1.6],
        [7030, 0.12, 2.4],
      ],
      11,
    ),
    STOP,
    0.5,
    0.15,
    0.1,
  );
  // The speed leaves the wheel: a spark that zips round the rim and up the arm.
  const zip = LEAP.body - LEAP.from;
  put(slide(520, 3400, zip, 1.5), LEAP.from, 0.08, 0, 0.12);
  put(
    wind(
      zip,
      (u) => 0.2 + 0.6 * u,
      () => 0.12,
      (u, t) => (0.4 + 0.6 * Math.sign(Math.sin(TAU * 47 * t))) * (0.3 + 0.7 * u),
    ),
    LEAP.from,
    0.2,
    -0.1,
    0.1,
  );

  // The cat: air that swings with every turn, a siren that goes up and comes down again.
  let [q, c, d] = [0, 0, 0];
  const spin = SPIN.end - SPIN.from;
  put(
    shape(spin, (t) => {
      const now = SPIN.from + t;
      const r = catRate(now) / 7.5;
      const turn = Math.sin(TAU * catTurns.at(now));
      q += (150 + 620 * r) / RATE;
      const k = 0.03 + 0.2 * r;
      c += (noise() - c) * k;
      d += (c - d) * k * 0.3;
      return (
        ((c - d) * (0.75 + 0.45 * turn) * 1.9 +
          Math.sin(TAU * q + 0.6 * turn) * 0.13 * (0.8 + 0.2 * turn)) *
        Math.min(1, r * 3)
      );
    }),
    SPIN.from,
    0.42,
    0,
    0.3,
  );
  put(thud(48, 0.7, 0.8), SPIN.from, 0.45, 0, 0.2);
  burst(SPIN.from, 0.4, 0.3, 0.3, 0.2);
  // Seeds rain on the table while it turns.
  for (let i = 0; i < 26; i++)
    put(
      wood(1100 + 1300 * rand(), 0.05),
      STOP + 0.5 + 0.6 * rand(),
      0.13 * (0.4 + rand()),
      rand() * 1.2 - 0.6,
      0.12,
    );
  // It sits down again, and little birds go round its head.
  put(thud(74, 0.3, 0.6), SPIN.end - 0.2, 0.38, -0.1, 0.15);
  for (let i = 0; i < 5; i++)
    put(
      slide(2500 + 260 * (i % 2), 3300 + 260 * (i % 3), 0.075, 0.7),
      SPIN.end - 0.1 + i * 0.15,
      0.08,
      Math.sin(i * 1.7) * 0.6,
      0.25,
    );

  // Music: 120 beats a minute, on tiptoe. One tone higher and one player more with every push.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let low = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      low += (saw - low) * (0.03 + bright * Math.exp(-t * 26));
      return low * Math.min(1, t * 900) * Math.exp(-t * 11) * Math.min(1, (seconds - t) * 50);
    });
  };
  const hat = () =>
    wind(
      0.05,
      () => 0.95,
      () => 0.3,
      (_u, t) => Math.exp(-t * 80),
    );
  const BASS = [45, 52, 45, 52, 41, 48, 44, 47];
  const TUNE = [69, 72, 76, 72, 74, 71, 68, 71];
  for (let s = 0; s < SECONDS * 8 - 0.01; s++) {
    const at = s / 8;
    // Silence belongs to him. The room is quiet until he trots again.
    if (at >= STOP - 0.01 && at < SPIN.from) continue;
    if (at >= SPIN.end - 0.3 && at < AGAIN) continue;
    const whirl = at >= SPIN.from && at < SPIN.end;
    const n = PUSHES.filter((p) => at >= p.at - 0.01).length;
    const level = whirl ? 3 : at < STOP ? Math.min(3, Math.ceil(n * 0.6)) : 0;
    // A held breath before every push.
    if (PUSHES.some((p) => at > p.at - 0.2 && at < p.at - 0.01 && p.at >= 3)) continue;
    const up = level * 2;
    // He trots alone at both ends of the loop, so the strings are closer there.
    const near = level ? 1 : 1.25;
    const quarter = s >> 2;
    const eighth = s >> 1;
    if (s % 4 === 0) put(pluck(BASS[quarter % 8] + up, 0.3, 0.2), at, 0.8 * near, -0.1, 0.1, music);
    if (s % 2 === 0 && (eighth % 2 === 1 || level > 1))
      put(pluck(TUNE[eighth % 8] + up, 0.24, 0.4), at, 0.42 * near, 0.25, 0.2, music);
    if (level > 0 && s % 4 === 0) put(thud(54, 0.18, 0.2), at, 0.75, 0, 0.02, music);
    if (level > 0 && s % 4 === 2) put(hat(), at, 0.5, 0.2, 0.05, music);
    if (level > 1 && s % 2 === 1)
      put(pluck([57, 60, 64, 69][eighth % 4] + up + 12, 0.12, 0.5), at, 0.26, -0.45, 0.15, music);
    if (level > 2) put(hat(), at, 0.3, -0.3, 0.05, music);
  }

  const wet = send.map(hall);
  const cut = Math.round(STOP * RATE);
  return dry.map((side, s) =>
    side.map((x, i) => {
      // The echo stops with the wheel, too.
      const gone = i >= cut && i < cut + 0.4 * RATE ? 0.12 : 1;
      return Math.tanh((x + music[s][i] * 0.8 + wet[s][i] * gone) * 0.85);
    }),
  );
}
