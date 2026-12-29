/** All sound of the film, computed: a click, a hum that climbs with every press, and whatever arrives. */
import { hall } from '../domino/sound.mjs';
import { midi, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import {
  by,
  CLUNK,
  CUCUMBER,
  clamp,
  DING,
  GRAB,
  LIFT,
  OPEN,
  PHONE,
  PRESSES,
  SECONDS,
  STUCK,
  THINGS,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 31;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const puff = (seconds, bright) =>
  wind(
    seconds,
    () => bright,
    () => 0.02,
    (u) => (1 - u) ** 3,
  );
/** Something metal: its lowest note, how long it rings. */
const metal = (f, seconds, bright = 1) =>
  partials(
    seconds,
    [
      [f, 0.6],
      [f * 2.76, 0.4 * bright, 1.4],
      [f * 5.4, 0.28 * bright, 2],
      [f * 8.9, 0.16 * bright, 2.8],
    ],
    5 / seconds,
  );
/** It comes: air that gets louder until it is there. */
const rush = (seconds, bright) =>
  wind(
    seconds,
    (u) => bright * (0.25 + 0.75 * u),
    () => 0.03,
    (u) => u ** 2.6 * Math.min(1, (1 - u) * 30),
  );
const end = (x) => x.at + x.long;

export function compose(only) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music, hits] = [lane(), lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.1, to = dry) => {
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

  // Clips: a little run upwards.
  THINGS.filter((x) => x.id === 'clip').forEach((x, i) => {
    put(
      metal(midi(84 + [0, 2, 4, 7, 9, 12, 14][i % 7] + (i > 6 ? 5 : 0)), 0.2),
      end(x),
      0.13,
      i % 2 ? 0.25 : -0.25,
      0.2,
      hits,
    );
  });
  for (const [id, f, pan] of [
    ['spoon', 1320, -0.3],
    ['knife', 1660, 0.3],
    ['fork', 1480, -0.25],
  ]) {
    put(rush(0.35, 0.4), by[id].at + by[id].long - 0.35, 0.4, pan);
    put(metal(f, 0.7), end(by[id]), 0.26, pan, 0.2, hits);
    put(metal(f * 1.01, 0.4), end(by[id]) + 0.11, 0.09, pan, 0.2, hits);
  }
  for (const [id, f, pan] of [
    ['pan', 262, -0.4],
    ['pot', 392, 0.4],
  ]) {
    put(rush(0.5, 0.25), by[id].at + by[id].long - 0.5, 0.6, pan);
    put(metal(f, 1.1, 0.7), end(by[id]), 0.34, pan, 0.2, hits);
    put(thud(120, 0.16, 0.7), end(by[id]), 0.4, pan, 0.1, hits);
    put(metal(f * 1.02, 0.5), end(by[id]) + 0.13, 0.12, pan, 0.2, hits);
  }
  {
    const at = end(by.fridge);
    // It scrapes over the tiles first.
    put(
      shape(0.6, (t) => {
        const f = 210 + 160 * t;
        return (
          Math.tanh(2 * Math.sin(TAU * f * t + 3 * Math.sin(TAU * 31 * t))) *
          0.3 *
          Math.min(1, t * 8) *
          Math.min(1, (0.6 - t) * 12)
        );
      }),
      by.fridge.at + 0.15,
      0.12,
      0.5,
      0.15,
    );
    put(rush(0.7, 0.2), at - 0.7, 0.8, 0.4);
    put(thud(58, 0.5, 1.4), at, 0.85, 0.3, 0.15, hits);
    put(metal(138, 0.8, 0.8), at, 0.32, 0.3, 0.2, hits);
    for (let i = 0; i < 9; i++)
      put(metal(1500 + 1500 * rand(), 0.16), at + 0.04 + 0.4 * rand(), 0.06, 0.35, 0.2, hits);
  }
  {
    // A taxi blows its horn, comes nearer, and does not use the door.
    const at = end(by.taxi);
    put(
      shape(1.35, (t) => {
        const f = 392 * (1 + 0.03 * t);
        const tone = (k) => Math.tanh(2.2 * Math.sin(TAU * f * k * t));
        const on = t < 0.28 || t > 0.42 ? 1 : 0;
        return (
          (tone(1) + 0.8 * tone(1.26)) *
          0.4 *
          on *
          (0.15 + 0.85 * (t / 1.35) ** 2) *
          Math.min(1, (1.35 - t) * 20)
        );
      }),
      at - 1.4,
      0.17,
      -0.2,
      0.35,
    );
    const glass = at - 0.24;
    put(puff(0.35, 0.95), glass, 0.6, -0.1, 0.25, hits);
    for (let i = 0; i < 34; i++)
      put(
        metal(2300 + 3600 * rand(), 0.12 + 0.1 * rand()),
        glass + 0.75 * rand() ** 1.5,
        0.075,
        rand() - 0.6,
        0.25,
        hits,
      );
    put(thud(44, 0.6, 1.5), at, 0.75, -0.2, 0.15, hits);
    put(metal(96, 0.9, 0.9), at, 0.4, -0.2, 0.2, hits);
    put(metal(153, 0.6, 0.9), at + 0.13, 0.16, -0.2, 0.2, hits);
  }
  {
    // First the horn of the ship, then the ship.
    const at = end(by.ship);
    put(
      shape(
        1.6,
        (t) =>
          [55, 82.4, 110, 164.8].reduce(
            (s, f, i) =>
              s + (Math.tanh(1.8 * Math.sin(TAU * f * t + 0.3 * i)) * 0.3) / (1 + i * 0.4),
            0,
          ) *
          Math.min(1, t * 9) *
          Math.min(1, (1.6 - t) * 5) *
          (0.5 + 0.5 * Math.min(1, t)),
      ),
      by.ship.at - 0.1,
      0.3,
      0.1,
      0.4,
    );
    const bricks = at - 0.42;
    put(thud(38, 0.8, 1.6), bricks, 0.65, 0.1, 0.2, hits);
    put(puff(0.9, 0.35), bricks, 0.7, 0.1, 0.25, hits);
    for (let i = 0; i < 30; i++)
      put(
        wood(190 + 330 * rand(), 0.09),
        bricks + 0.05 + 1.1 * rand() ** 1.4,
        0.2,
        rand() - 0.4,
        0.2,
        hits,
      );
    put(thud(33, 0.9, 1.4), at, 0.75, 0.1, 0.2, hits);
    put(metal(66, 1.6, 0.6), at, 0.4, 0.1, 0.3, hits);
  }
  {
    // A theremin that did not see it coming.
    const at = end(by.ufo);
    let p = 0;
    put(
      shape(1.25, (t) => {
        const f = 620 + 90 * Math.sin(TAU * 6.5 * t) - 330 * clamp((t - 0.95) / 0.3) ** 2;
        p += f / RATE;
        return (
          (Math.sin(TAU * p) + 0.3 * Math.sin(TAU * 2 * p)) *
          0.5 *
          Math.min(1, t * 4) *
          (0.25 + 0.75 * Math.min(1, t)) *
          Math.min(1, (1.25 - t) * 20)
        );
      }),
      at - 1,
      0.17,
      -0.45,
      0.35,
    );
    put(thud(64, 0.45, 1.2), at, 0.7, -0.35, 0.15, hits);
    put(metal(233, 1.2, 1), at, 0.34, -0.35, 0.25, hits);
    put(metal(349, 0.8, 1), at + 0.12, 0.16, -0.35, 0.25, hits);
    // The pilot says something.
    for (const [i, d] of [0.5, 0.62, 0.8].entries())
      put(slide(900 + 240 * i, 1350 - 330 * i, 0.09), at + d, 0.09, -0.4, 0.2);
  }
  if (only === 'hits') return hits;

  // The button. The last press belongs to a cucumber.
  PRESSES.forEach((p, i) => {
    put(wood(900, 0.05), p - 0.015, 0.3, 0.2);
    put(thud(150 - 8 * i, 0.12, 0.8), p, 0.45, 0.2);
    // The magnet takes a breath in.
    put(slide(90 + 14 * i, 190 + 50 * i, 0.3, 0.6), p + 0.01, 0.1 + 0.012 * i, 0, 0.2);
  });
  // The hum: a little higher and rougher each time. It stops with the clunk.
  {
    const bass = [36, 38, 40, 41, 43, 45, 46, 48, 50];
    let [phase, f, low] = [0, midi(bass[0]), 0];
    const hum = shape(CLUNK, (t) => {
      const n = PRESSES.filter((p) => t >= p).length;
      const want =
        midi(bass[Math.max(0, n - 1)]) * (1 + 0.9 * clamp((t - GRAB) / (CLUNK - GRAB)) ** 2);
      f += (want - f) * 0.0006;
      phase += f / RATE;
      const saw = 2 * (phase % 1) - 1 + 0.6 * Math.sin(TAU * phase * 2.01);
      low += (saw - low) * (0.03 + 0.012 * n);
      const wobble = 0.72 + 0.28 * Math.sin(TAU * (3 + 1.4 * n) * t);
      return low * wobble * (0.25 + 0.1 * n) * Math.min(1, t * 12);
    });
    put(hum, 0, 0.17, 0, 0.05);
  }
  // Nothing comes. Then a very small bell.
  const jingle = (m, seconds) =>
    partials(
      seconds,
      [
        [midi(m), 0.5],
        [midi(m) * 2.4, 0.3, 1.5],
        [midi(m) * 3.9, 0.18, 2.2],
      ],
      5,
    );
  put(jingle(96, 0.9), DING, 0.3, -0.1, 0.35);
  for (let i = 0; i < 6; i++)
    put(jingle(96 + (i % 2), 0.2), DING + 0.12 + i * 0.055, 0.1, -0.1, 0.3);
  put(slide(330, 1250, STUCK - LIFT, 1.5), LIFT, 0.12, -0.1, 0.2);
  put(rush(STUCK - LIFT, 0.3), LIFT, 0.6, -0.1);
  put(jingle(91, 1.1), STUCK, 0.34, -0.1, 0.35);
  put(thud(110, 0.2, 0.5), STUCK, 0.4, -0.1);
  // She creaks like a shop sign.
  for (const [i, d] of [0.35, 0.95, 1.55].entries())
    put(slide(720 - 60 * i, 560 - 50 * i, 0.22), STUCK + d - 0.12, 0.028, -0.1, 0.2);

  // The fridge opens, something falls past everybody.
  put(slide(260, 470, 0.36, 1.4), OPEN, 0.07, 0.4, 0.2);
  put(slide(1350, 430, CUCUMBER.hit - CUCUMBER.at, 1.2), CUCUMBER.at, 0.1, 0.3, 0.15);
  put(wood(240, 0.16), CUCUMBER.hit, 0.5, 0.2);
  // The hum gets angry at once: a low growl.
  put(thud(36, 0.9, 0.4), CUCUMBER.hit + 0.05, 0.75, 0, 0.2);

  // A phone on a table, three times, each longer than the last.
  for (const [i, at] of [PHONE + 0.05, PHONE + 0.38, PHONE + 0.66].entries())
    put(
      shape(
        0.17 + 0.03 * i,
        (t) =>
          Math.tanh(2.4 * Math.sin(TAU * 172 * t)) *
          (0.65 + 0.35 * Math.sin(TAU * 43 * t)) *
          Math.min(1, t * 80) *
          Math.min(1, (0.17 + 0.03 * i - t) * 60),
      ),
      at,
      0.26 + 0.05 * i,
      0,
      0.02,
    );
  put(rush(CLUNK - GRAB, 0.45), GRAB, 1.15, 0, 0.1);
  put(slide(120, 900, CLUNK - GRAB, 2), GRAB, 0.12, 0, 0.1);
  put(thud(62, 0.4, 1.4), CLUNK, 0.95, 0, 0.05);
  put(metal(410, 0.4, 0.8), CLUNK, 0.34, 0, 0.05);
  put(puff(0.16, 0.95), CLUNK, 0.6, 0, 0.05);
  for (let i = 0; i < 12; i++)
    put(metal(2600 + 3400 * rand(), 0.09), CLUNK + 0.02 + 0.3 * rand(), 0.07, rand() - 0.5, 0.05);

  // Music: plucked, on tiptoe, a step higher with every press. It holds its breath before the bell.
  const pluck = (m, seconds, bright) => {
    const f = midi(m);
    let a = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      a += (saw - a) * (0.03 + bright * Math.exp(-t * 26));
      return a * Math.min(1, t * 900) * Math.exp(-t * 11) * Math.min(1, (seconds - t) * 50);
    });
  };
  const BASS = [36, 43, 39, 43, 41, 48, 44, 43];
  const TUNE = [60, 63, 0, 67, 0, 66, 67, 0, 63, 0, 60, 0, 58, 59, 60, 0];
  const beat = 0.1365;
  for (let k = 0; k * beat < PHONE - 0.05; k++) {
    const at = k * beat;
    if (at > PRESSES[7] - 0.05 && at < STUCK + 0.6) continue;
    if (at > OPEN - 0.1) continue;
    const up = PRESSES.filter((p) => at >= p).length;
    const full = clamp((up - 1) / 5);
    if (k % 2 === 0) put(pluck(BASS[(k / 2) % 8] + up, 0.3, 0.22), at, 0.6, -0.1, 0.1, music);
    const m = TUNE[k % 16];
    if (m) put(pluck(m + 12 + up, 0.2, 0.42), at, 0.3, 0.2, 0.2, music);
    if (k % 4 === 0 && up > 1) put(thud(56, 0.16, 0.2), at, 0.3 + 0.3 * full, 0, 0.02, music);
    if (up > 2)
      put(
        wind(
          0.045,
          () => 0.95,
          () => 0.5,
          (u) => (1 - u) ** 2,
        ),
        at,
        k % 2 ? 0.34 : 0.18,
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
        (x + hits[s][i] * 1.1 + music[s][i] * 0.6 * (1 - 0.55 * duck[i]) + wet[s][i] * 0.9) * 0.85,
      ),
    ),
  );
}
