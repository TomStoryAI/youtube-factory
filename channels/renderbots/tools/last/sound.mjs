/** All sound of the film, computed. One second of the clock is two beats; midnight is the first beat of the party. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  BALLS,
  BURST,
  ball,
  by,
  LAUNCH,
  lerp,
  MIDNIGHT,
  PEGS,
  POPS,
  SECONDS,
  smooth,
  THUMP,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 11;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** First moment at which something becomes true. */
const when = (test, from = 0) => {
  let t = from;
  while (!test(t) && t < SECONDS) t += 1 / 480;
  return t;
};

export function compose() {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const dry = lane();
  const send = lane();
  const music = lane();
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
  const bell = (m, seconds, decay = 5) =>
    partials(
      seconds,
      [
        [midi(m), 0.6],
        [midi(m) * 2.76, 0.26, 1.7],
        [midi(m) * 5.4, 0.12, 3],
      ],
      decay,
    );
  const crack = (at, gain, long = 0.03, wet = 0.3) =>
    put(
      wind(
        long,
        () => 0.85,
        () => 0.02,
        (_u, t) => Math.exp((-t * 5) / long),
      ),
      at,
      gain,
      rand() - 0.5,
      wet,
    );

  // The clock: every second, louder and brighter towards midnight, twice as fast at the end.
  for (let n = 0; n < 13; n++) {
    const hot = smooth(6, 12, n);
    const f = n % 2 ? 1450 : 1900;
    const tick = partials(
      0.09,
      [
        [f, 0.7],
        [f * 2.3, 0.4, 1.3],
        [f * 0.5, 0.4, 0.8],
      ],
      55,
    );
    put(tick, n, lerp(0.4, 1.05, hot), 0, 0.2 + 0.2 * hot);
    if (n >= 9) {
      put(tick, n + 0.5, 0.5, 0.2, 0.25);
      put(bell(n === 12 ? 76 : 69, 0.7, 7), n, 0.4, 0, 0.35);
    }
  }

  // The bar drops, five balls run.
  put(wood(420, 0.16), 0.08, 0.5, 0, 0.15);
  put(thud(130, 0.2, 0.3), 0.08, 0.5);
  for (const { id, x } of BALLS) {
    const end = by[id].in ?? 2.6;
    const size = Math.round(end * RATE);
    const sample = new Float32Array(size);
    let [a, b, v, old] = [0, 0, 0, 0];
    for (let i = 0; i < size; i++) {
      if (i % 200 === 0) {
        const p = ball(id, i / RATE);
        const s = p.on ? p.s : old;
        const speed = Math.min(2.5, (Math.abs(s - old) * RATE) / 200);
        v += (speed - v) * 0.08;
        old = s;
      }
      a += (noise() - a) * (0.035 + 0.05 * v);
      b += (a - b) * 0.006;
      const t = i / RATE;
      sample[i] =
        (a - b) * v * (1 + 0.5 * Math.sin(TAU * (9 + 6 * v) * t)) * Math.min(1, (end - t) * 40);
    }
    put(sample, 0, id === 'gold' ? 1 : 1.9, x * 0.7, 0.08);
  }
  // Red against its pegs.
  PEGS.forEach(({ s, side }, i) => {
    const at = when((t) => ball('red', t).s >= s);
    put(wood(900 + 120 * i, 0.1), at, 0.75, -0.3 + side * 0.1, 0.2);
    put(bell(81 + [0, 3, 7, 10, 14][i], 0.35, 12), at, 0.3, -0.3, 0.25);
  });
  // Green meets honey.
  let p = 0;
  put(
    shape(0.65, (t) => {
      p += (260 * Math.exp(-t * 2.6) + 60 + 30 * Math.sin(TAU * 11 * t)) / RATE;
      return (Math.sin(TAU * p) * 0.8 + noise() * 0.12) * Math.exp(-t * 4.5) * Math.min(1, t * 60);
    }),
    1.13,
    0.75,
    -0.55,
    0.1,
  );
  for (let i = 0; i < 9; i++)
    put(
      slide(180 + 130 * rand(), 90 + 60 * rand(), 0.09 + 0.08 * rand()),
      3.9 + 1.15 * rand(),
      0.24,
      -0.4,
      0.1,
    );
  // Purple in its bowl: the pitch climbs, the sound runs around the head.
  {
    const [from, to] = [1.45, 6.1];
    const size = Math.round((to - from) * RATE);
    for (const ear of [0, 1]) {
      let [a, b, q] = [0, 0, 0];
      const o = new Float32Array(size);
      for (let i = 0; i < size; i++) {
        const d = i / RATE;
        const angle = 5.6 * d + 1.5 * d * d;
        const loud = 0.25 + 0.9 * smooth(3.4, 4.2, d);
        a += (noise() - a) * (0.09 + 0.02 * d);
        b += (a - b) * 0.03;
        q += (190 + 52 * d) / RATE;
        const side = 0.55 + 0.45 * Math.sin(angle + ear * Math.PI);
        o[i] =
          ((a - b) * 1.5 + 0.14 * Math.sin(TAU * q) + 0.07 * Math.sin(TAU * 2.4 * q)) *
          side *
          loud *
          Math.min(1, d * 6) *
          Math.min(1, (to - from - d) * 30);
      }
      put(o, from, 0.75, ear ? 1 : -1, 0.12);
    }
    put(slide(700, 130, 0.22, 0.6), to, 0.4, 0.3, 0.2);
    put(slide(160, 620, 0.09), 6.47, 0.5, 0.4, 0.2);
    put(bell(88, 0.3, 14), 6.5, 0.3, 0.4, 0.3);
  }

  // Losers get a small sad horn, each one lower than the one before.
  const horn = (m, long, bend) => {
    let [q, low] = [0, 0];
    return shape(long, (t) => {
      q += (midi(m) * (1 - (bend * t) / long) * (1 + 0.012 * Math.sin(TAU * 6 * t))) / RATE;
      low += (2 * (q % 1) - 1 - low) * 0.16;
      return low * Math.min(1, t * 50) * Math.min(1, (long - t) * 16);
    });
  };
  POPS.slice(0, 3).forEach((b, i) => {
    put(slide(950 - 120 * i, 210, 0.17), b.in, 0.36, b.x * 0.6, 0.15);
    put(thud(150, 0.2, 0.8), b.in + 0.17, 0.75, b.x * 0.6);
    put(horn(58 - i, 0.16, 0), b.in + 0.2, 0.36, 0, 0.2);
    put(horn(55 - i, 0.4, 0.12), b.in + 0.38, 0.4, 0, 0.2);
  });

  // The cat hits the board.
  put(slide(300, 900, 0.2, 1.5), THUMP - 0.2, 0.13, 0.1, 0.2);
  put(thud(46, 0.9, 1), THUMP, 1.35, 0, 0.3);
  put(wood(140, 0.4), THUMP, 1, 0, 0.25);
  for (let i = 0; i < 14; i++)
    put(
      wood(500 + 900 * rand(), 0.08),
      THUMP + 0.02 + 0.45 * rand() ** 1.5,
      0.35,
      rand() - 0.5,
      0.2,
    );
  // Blue climbs; everybody holds the breath; over it goes.
  const top = when((t) => ball('blue', t).s >= 1.62, THUMP);
  put(slide(330, 720, top - THUMP - 0.25, 0.6), THUMP + 0.25, 0.1, 0.2, 0.25);
  put(slide(1150, 300, by.blue.in - top, 1.4), top, 0.12, 0.2, 0.25);

  // Silence at the edge: hearts, a squeak, and the clock.
  for (const at of [11.25, 11.42, 12.1, 12.27])
    put(thud(44, 0.22, 0.05), at, lerp(0.8, 1.25, (at - 11) / 1.3), 0, 0.05);
  for (let i = 0; i < 4; i++)
    put(slide(1400 + 90 * i, 1250 + 90 * i, 0.09), 11 + i * 0.2, 0.045, 0, 0.3);
  // A drone that only climbs.
  const low = new Float32Array(5);
  put(
    shape(MIDNIGHT - 10.9, (t) => {
      const u = t / (MIDNIGHT - 10.9);
      return (
        [38, 45, 50, 57, 62].reduce((s, m, i) => {
          const f = midi(m) * 2 ** ((u * 5) / 12) * (1 + 0.003 * Math.sin(TAU * 5 * t + i));
          low[i] += (((f * t) % 1) * 2 - 1 - low[i]) * (0.008 + 0.11 * u * u);
          return s + low[i];
        }, 0) *
        0.32 *
        u ** 1.3 *
        Math.min(1, (1 - u) * 18)
      );
    }),
    10.9,
    0.85,
    0,
    0.3,
  );
  // The paw pulls, gold falls in: down, then up.
  put(slide(520, 760, 0.18), 12.55, 0.12, 0, 0.2);
  put(slide(900, 260, 0.16), by.gold.in, 0.4, 0, 0.2);

  // Midnight.
  put(bell(50, 2.6, 1.6), MIDNIGHT, 1, 0, 0.4);
  put(bell(62, 2.4, 1.8), MIDNIGHT, 0.6, 0, 0.4);
  put(thud(40, 0.8, 1), MIDNIGHT, 1.2, 0, 0.3);
  put(
    wind(
      1.6,
      () => 0.6,
      () => 0.1,
      (u) => (1 - u) ** 2.4,
    ),
    MIDNIGHT,
    0.75,
    0,
    0.35,
  );
  for (let i = 0; i < 12; i++)
    put(
      bell(74 + [0, 4, 7, 12][i % 4] + 12 * Math.floor(i / 6), 0.5, 8),
      MIDNIGHT + 0.04 * i,
      0.2,
      rand() - 0.5,
      0.35,
    );
  // Two hundred people out of noise.
  for (const side of [-0.6, 0.6]) {
    const form = [0, 0, 0, 0];
    put(
      shape(2.5, (t) => {
        const f = (TAU * (900 + 140 * Math.sin(t * 3 + side))) / RATE;
        const x = noise();
        form[0] += f * form[1];
        form[1] += f * (x * 0.5 - form[0] - 0.35 * form[1]);
        return form[1] * 0.3 * Math.min(1, t * 9) * Math.min(1, (2.5 - t) * 1.1);
      }),
      MIDNIGHT + 0.05,
      0.5,
      side,
      0.35,
    );
  }
  // Green leaves the honey as a rocket.
  put(slide(70, 160, 0.42, 1.5), LAUNCH - 0.42, 0.35, -0.4, 0.1);
  put(slide(500, 3300, BURST - LAUNCH, 0.8), LAUNCH, 0.2, -0.2, 0.35);
  put(
    wind(
      BURST - LAUNCH,
      () => 0.6,
      () => 0.08,
      (u) => Math.min(1, u * 8) * (1 - 0.4 * u),
    ),
    LAUNCH,
    0.9,
    -0.2,
    0.2,
  );
  put(thud(38, 1.1, 1), BURST, 1.5, 0, 0.45);
  crack(BURST, 1.8, 0.4, 0.4);
  for (let i = 0; i < 80; i++) crack(BURST + 0.2 + 0.75 * rand(), 0.2 + 0.35 * rand());
  // Back to the start: the clock is wound up, five balls drop into their places.
  for (let i = 0; i < 13; i++) put(wood(1500 + 60 * i, 0.04), 15.75 + i * 0.04, 0.3, 0, 0.1);
  put(wood(420, 0.14), 15.58, 0.6);
  BALLS.forEach(({ land, x }, i) => {
    put(wood(300, 0.12), land, 0.55, x * 0.7);
    put(bell([69, 72, 76, 79, 81][i], 0.5, 9), land, 0.4, x * 0.7, 0.25);
  });

  // Music: on tiptoe until the cat strikes, then chased, then nothing; at midnight a party.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let a = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      a += (saw - a) * (0.03 + bright * Math.exp(-t * 26));
      return a * Math.min(1, t * 900) * Math.exp(-t * 11) * Math.min(1, (seconds - t) * 50);
    });
  };
  const hat = (at, gain) =>
    put(
      wind(
        0.045,
        () => 0.95,
        () => 0.5,
        (u) => (1 - u) ** 2,
      ),
      at,
      gain,
      0.2,
      0.05,
      music,
    );
  const BASS = [40, 47, 40, 46, 40, 47, 43, 42];
  const TUNE = [64, 0, 67, 71, 0, 70, 0, 67, 64, 0, 66, 67, 0, 63, 59, 0];
  const sneak = (from, to) => {
    for (let k = Math.round(from * 4); k < to * 4 - 0.01; k++) {
      const at = k / 4;
      if (at > THUMP - 0.4 && at < THUMP + 0.3) continue;
      // One step higher every two seconds.
      const up = at < SECONDS - 1 ? Math.floor(at / 2) : 0;
      const fast = at > THUMP;
      if (k % 2 === 0) put(pluck(BASS[(k / 2) % 8] + up, 0.3, 0.22), at, 0.8, -0.1, 0.1, music);
      const m = TUNE[k % 16];
      if (m) put(pluck(m + up, 0.24, 0.42), at, 0.42, 0.25, 0.2, music);
      if (m && at > 3.7) put(pluck(m + 12 + up, 0.16, 0.5), at, 0.2, -0.4, 0.25, music);
      if (at > 1.9) hat(at, k % 2 ? 0.5 : 0.25);
      if (at > 3.7 && k % 2 === 0) put(thud(54, 0.17, 0.2), at, 0.6, 0, 0.02, music);
      if (fast) {
        put(pluck((m || 64) + up, 0.12, 0.55), at + 0.125, 0.3, 0.45, 0.15, music);
        hat(at + 0.125, 0.35);
      }
    }
  };
  sneak(0, 10.9);
  sneak(15.75, SECONDS);
  const chords = [
    [50, 62, 66, 69, 74],
    [45, 61, 64, 69, 73],
    [47, 62, 66, 71, 74],
    [43, 62, 67, 71, 74],
    [50, 62, 66, 69, 78],
  ];
  const lead = [86, 81, 86, 90, 88, 85, 81, 85, 90, 86, 83, 86, 91, 90, 88, 86, 86, 90, 93, 98];
  for (let k = 0; k < 20; k++) {
    const at = MIDNIGHT + k / 8;
    const [root, ...notes] = chords[Math.floor(k / 4)];
    if (k % 4 === 0) {
      put(thud(50, 0.26, 0.7), at, 1.15, 0, 0.03, music);
    }
    if (k % 4 === 2) hat(at, 1.1);
    if (k % 8 === 4) crack(at, 1.1, 0.13, 0.2);
    if (k % 4 !== 0) put(pluck(root - 12 + (k % 2) * 12, 0.16, 0.35), at, 1.1, 0, 0.04, music);
    if (k % 4 !== 0)
      for (const [i, m] of notes.entries())
        put(pluck(m, 0.2, 0.6), at, 0.34, (i - 1.5) * 0.35, 0.2, music);
    put(pluck(lead[k], 0.22, 0.75), at, 0.5, 0.15, 0.3, music);
  }

  const wet = send.map(hall);
  return dry.map((side, s) =>
    side.map((x, i) => Math.tanh((x + music[s][i] * 0.85 + wet[s][i]) * 0.85)),
  );
}
