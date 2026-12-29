/** All sound of the film, computed. The forks are the melody: every C from 4096 Hz down to the one nobody can hear. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { slide, thud, wind, wood } from '../table/sound.mjs';
import {
  BOOP,
  FORKS,
  hamster,
  PAW,
  PURR,
  purr,
  REVEAL,
  RUMBLE,
  SECONDS,
  smooth,
  TOUCH,
} from './model.mjs';

const TAU = Math.PI * 2;
let seed = 77;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** A steel fork: its note, and for a moment the second way it can swing, 6.27 times as high. */
const ring = (f, seconds) =>
  shape(
    seconds,
    (t) =>
      (Math.sin(TAU * f * t) * Math.exp(-t * (2.4 / seconds)) +
        (f * 6.27 < 11000 ? 0.16 * Math.sin(TAU * f * 6.27 * t) * Math.exp(-t * 11) : 0)) *
      Math.min(1, t * 500) *
      Math.min(1, (seconds - t) * 12),
  );
/** Fur, cheeks and pebbles that flutter as often as the fork swings: that is how a small loudspeaker plays a low note. */
const flutter = (f, seconds, bright) => {
  let [a, b] = [0, 0];
  return shape(seconds, (t) => {
    const hit = Math.max(0, Math.sin(TAU * f * t)) ** 3;
    a += (noise() - a) * bright;
    b += (a - b) * 0.05;
    return (
      (a - b) *
      hit *
      Math.min(1, t * 30) *
      Math.exp((-t * 3) / seconds) *
      Math.min(1, (seconds - t) * 10)
    );
  });
};
const squeak = (from, to, seconds) => slide(from, to, seconds, 0.7);

export function compose(only) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music] = [lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.12, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      // What still rings at the end belongs to the beginning.
      const n = (((from + i) % total) + total) % total;
      const [l, r] = [
        sample[i] * gain * Math.min(1, 1 - pan),
        sample[i] * gain * Math.min(1, 1 + pan),
      ];
      to[0][n] += l;
      to[1][n] += r;
      send[0][n] += r * wet;
      send[1][n] += l * wet;
    }
  };
  const LOUD = [0.1, 0.15, 0.24, 0.34, 0.4, 0.46, 0.5, 0.5];
  for (const f of FORKS.slice(0, 8)) {
    const long = 1.7 + 0.1 * f.i;
    put(ring(f.hertz, long), f.at, LOUD[f.i], 0.12, 0.35);
    // Low ones get their octaves back a little, as wood or a room would give them.
    if (f.i >= 5) {
      put(ring(f.hertz * 2, long * 0.8), f.at, 0.2, 0.1, 0.2);
      put(ring(f.hertz * 4, long * 0.5), f.at, 0.09, 0.1, 0.2);
      put(flutter(f.hertz, 1.25, 0.3), f.at + 0.02, [0.9, 1.8, 2.5][f.i - 5], 0, 0.06);
    }
    put(wood(1500 - 130 * f.i, 0.05), f.at - 0.004, 0.09, 0.1, 0.05);
  }
  if (only === 'forks') return dry;
  // The last one: a nose on steel, and then nothing.
  put(wood(420, 0.07), TOUCH[8], 0.16, 0.1, 0.02);
  // The first ting: he squeaks, jumps and lands.
  put(squeak(1500, 2700, 0.12), TOUCH[0] + 0.06, 0.06, -0.1, 0.15);
  put(wood(210, 0.08), TOUCH[0] + 0.47, 0.12, -0.1, 0.05);
  // What he says about it.
  put(squeak(1750, 2500, 0.09), TOUCH[0] + 0.5, 0.05, -0.1, 0.2);
  put(squeak(1900, 2700, 0.08), TOUCH[2] + 0.55, 0.05, -0.1, 0.2);
  put(squeak(1500, 2300, 0.1), TOUCH[5] + 0.62, 0.05, -0.1, 0.2);
  put(squeak(1250, 1900, 0.16), 15.3, 0.055, -0.1, 0.1);
  put(squeak(1750, 2550, 0.09), RUMBLE + 0.5, 0.05, -0.1, 0.2);
  put(squeak(2050, 2850, 0.1), RUMBLE + 0.64, 0.05, -0.1, 0.2);
  put(squeak(2300, 1250, 0.24), REVEAL[1] + 0.42, 0.06, 0, 0.2);
  // Seeds pop out, one after the other, and fall into the grass.
  for (let i = 0; i < 9; i++) {
    const at = TOUCH[3] + 0.06 + i * 0.075;
    put(slide(380 + 45 * i, 900 + 60 * i, 0.045), at, 0.16, i % 2 ? 0.3 : -0.3, 0.08);
    put(wood(700 + 500 * rand(), 0.05), at + 0.75, 0.05, rand() - 0.5, 0.05);
  }
  // 64 Hz throws him up.
  for (let i = 0; i < 4; i++)
    put(thud(105, 0.11, 0.5), TOUCH[6] + i * 0.4, 0.3 * Math.exp(-i * 0.35), 0, 0.05);
  // Little feet.
  let before = false;
  let next = 0;
  for (let t = 0; t < 14; t += 1 / 240) {
    const on = hamster(t).run > 0.3;
    if (on && (!before || t >= next)) {
      put(thud(260 + 120 * rand(), 0.035, 1.6), t, 0.11, rand() * 0.4 - 0.2, 0.04);
      next = t + 0.055;
    }
    before = on;
  }
  const rush = (at, seconds, gain) =>
    put(
      wind(
        seconds,
        (u) => 0.08 + 0.25 * Math.sin(Math.PI * u),
        () => 0.02,
        (u) => Math.sin(Math.PI * u) ** 2,
      ),
      at,
      gain,
      0,
      0.1,
    );
  rush(11.85, 1.6, 0.9);
  rush(13.95, 0.6, 0.5);
  rush(15.1, 0.6, 0.45);
  rush(16.1, 0.9, 0.3);

  // The purr: 27 small pulses a second, out, in, out.
  {
    let [a, b, c] = [0, 0, 0];
    const long = BOOP - RUMBLE;
    put(
      shape(long, (t) => {
        const pulse = (0.5 + 0.5 * Math.sin(TAU * PURR * t)) ** 4;
        a += (noise() - a) * 0.13;
        b += (a - b) * 0.13;
        c += (b - c) * 0.008;
        const near = 0.6 + 0.4 * smooth(REVEAL[0] - RUMBLE, REVEAL[1] - RUMBLE, t);
        return (
          ((b - c) * 5.5 * pulse + 0.35 * Math.sin(TAU * PURR * 2 * t) * pulse) *
          purr(RUMBLE + t) *
          near
        );
      }),
      RUMBLE,
      0.8,
      0,
      0.08,
    );
  }
  put(rushUp(), PAW, 0.3, 0.2, 0.1);
  function rushUp() {
    return wind(
      BOOP - PAW,
      (u) => 0.06 + 0.2 * u,
      () => 0.02,
      (u) => u ** 2 * Math.min(1, (1 - u) * 12),
    );
  }
  // Boop: he is a tuning fork too, the smallest of them all.
  put(thud(190, 0.1, 0.4), BOOP, 0.32, 0, 0.05);
  put(ring(4096, 1.9), BOOP + 0.01, 0.12, 0, 0.45);
  put(ring(2048, 1.2), BOOP + 0.01, 0.05, 0, 0.35);

  // Music on tiptoe, tuned to the forks (C = 256 Hz). Silence belongs to the last fork.
  const tuned = (m) => (midi(m) * 256) / midi(60);
  const pluck = (m, seconds, bright) => {
    const f = tuned(m);
    let a = 0;
    return shape(seconds, (t) => {
      const saw = 2 * ((f * t) % 1) - 1 + 0.6 * Math.sin(TAU * f * t);
      a += (saw - a) * (0.03 + bright * Math.exp(-t * 26));
      return a * Math.min(1, t * 900) * Math.exp(-t * 10) * Math.min(1, (seconds - t) * 50);
    });
  };
  const beat = 0.2;
  const BASS = [48, 0, 55, 0, 52, 0, 55, 0, 53, 0, 57, 0, 55, 0, 59, 0];
  const TUNE = [0, 76, 0, 79, 0, 0, 77, 76, 0, 81, 0, 79, 0, 0, 74, 71];
  for (let k = 0; k * beat < 13.3; k++) {
    const at = k * beat;
    if (BASS[k % 16]) put(pluck(BASS[k % 16], 0.36, 0.16), at, 0.4, -0.15, 0.12, music);
    if (TUNE[k % 16]) put(pluck(TUNE[k % 16], 0.24, 0.3), at, 0.2, 0.2, 0.2, music);
  }
  const wet = send.map(hall);
  // The music bows to every fork.
  const duck = (t) =>
    TOUCH.reduce((s, at) => (t >= at ? Math.max(s, Math.exp(-(t - at) * 1.6)) : s), 0);
  return dry.map((side, s) =>
    side.map((x, i) =>
      Math.tanh((x + music[s][i] * 0.5 * (1 - 0.72 * duck(i / RATE)) + wet[s][i] * 0.6) * 0.95),
    ),
  );
}
