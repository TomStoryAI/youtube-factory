/** All sound of the film, computed: one tune that walks through the ages on their instruments, and six cups that go to the floor. */
import { hall } from '../domino/sound.mjs';
import { midi, noise, RATE, shape } from '../race/sound.mjs';
import { partials, slide, thud, wind, wood } from '../table/sound.mjs';
import { AGES, BACK, by, cup, DESK, FLOOR, HALL, SECONDS } from './model.mjs';

const TAU = Math.PI * 2;
let seed = 19;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
export const FALL = Math.sqrt((-2 * FLOOR) / 13);
/** When something breaks or rings on the floor. */
export const CRASHES = AGES.filter((x) => x.edge < 90 && x.id !== 'moon').map((x) => [
  x.edge + FALL - 0.02,
  x.id,
]);

const puff = (seconds, bright) =>
  wind(
    seconds,
    () => bright,
    () => 0.02,
    (u) => (1 - u) ** 3,
  );
const rush = (seconds, bright) =>
  wind(
    seconds,
    (u) => bright * (0.2 + 0.8 * Math.sin(Math.PI * u)),
    () => 0.02,
    (u) => Math.sin(Math.PI * u) ** 2,
  );
const metal = (f, seconds, bright = 1) =>
  partials(
    seconds,
    [
      [f, 0.6],
      [f * 2.76, 0.4 * bright, 1.3],
      [f * 5.4, 0.26 * bright, 1.8],
      [f * 8.9, 0.14 * bright, 2.6],
    ],
    5 / seconds,
  );
/** A string: soft or sharp, short or long. */
const pluck = (m, seconds, bright, fall = 9, buzz = 0) => {
  const f = midi(m);
  let a = 0;
  return shape(seconds, (t) => {
    const saw = 2 * ((f * t) % 1) - 1 + buzz * Math.sign(Math.sin(TAU * f * t));
    a += (saw - a) * (0.03 + bright * Math.exp(-t * 22));
    return a * Math.min(1, t * 900) * Math.exp(-t * fall) * Math.min(1, (seconds - t) * 50);
  });
};
const brass = (m, seconds) => {
  const f = midi(m);
  let a = 0;
  return shape(seconds, (t) => {
    const saw = 2 * ((f * t * (1 + 0.002 * Math.sin(TAU * 5.5 * t))) % 1) - 1;
    const open = Math.min(1, t * 22) * Math.exp(-t * 1.6);
    a += (saw - a) * (0.02 + 0.22 * open);
    return a * Math.min(1, t * 60) * Math.min(1, (seconds - t) * 25);
  });
};
const glass = (m, seconds) =>
  partials(
    seconds,
    [
      [midi(m), 0.7],
      [midi(m) * 2.01, 0.2, 1.4],
      [midi(m) * 3.98, 0.1, 2],
    ],
    4 / seconds,
  );
const synth = (m, seconds) => {
  const f = midi(m);
  let [a, b] = [0, 0];
  return shape(seconds, (t) => {
    const x = (((f * t) % 1) + ((f * 1.007 * t) % 1) - 1) * 1.2;
    const k = 0.06 + 0.34 * Math.exp(-t * 14);
    a += (x - a) * k;
    b += (a - b) * k;
    return b * Math.min(1, t * 400) * Math.min(1, (seconds - t) * 40);
  });
};

export function compose(only) {
  const total = Math.round(SECONDS * RATE);
  const lane = () => [new Float32Array(total), new Float32Array(total)];
  const [dry, send, music, hits] = [lane(), lane(), lane(), lane()];
  const put = (sample, at, gain, pan = 0, wet = 0.1, to = dry) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < sample.length; i++) {
      // What rings on after the end belongs to the beginning: the mug of today breaks in the stone age.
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

  // Every cup goes down in its own way.
  const broken = (at, low, high, n) => {
    put(thud(low * 0.18, 0.16, 1.2), at, 0.5, 0.3, 0.1, hits);
    put(puff(0.14, 0.7), at, 0.6, 0.3, 0.15, hits);
    for (let i = 0; i < n; i++)
      put(
        metal(low + (high - low) * rand(), 0.05 + 0.13 * rand(), 0.8),
        at + 0.32 * rand() ** 2.2,
        0.16 * (0.4 + 0.6 * rand()),
        0.1 + 0.5 * rand(),
        0.2,
        hits,
      );
  };
  const rings = (at, f, times) => {
    let d = 0;
    for (let i = 0; i < times; i++) {
      put(
        metal(f * (1 + 0.02 * rand()), 0.7 - 0.07 * i, 1),
        at + d,
        0.42 * 0.72 ** i,
        0.3,
        0.3,
        hits,
      );
      d += 0.19 * 0.72 ** i;
    }
    put(thud(120, 0.1, 0.8), at, 0.35, 0.3, 0.1, hits);
  };
  for (const [at, id] of CRASHES) {
    if (id === 'cave') broken(at, 700, 2100, 16);
    if (id === 'egypt') broken(at, 1300, 4200, 24);
    if (id === 'rome') rings(at, 620, 6);
    if (id === 'castle') rings(at, 880, 6);
    if (id === 'back') broken(at, 1700, 5200, 30);
  }
  if (only === 'hits') return hits;

  // The scrape follows the cup: it stops when she stops.
  for (const x of AGES) {
    if (x.edge > 90) continue;
    const hard = { cave: 0.09, egypt: 0.14, rome: 0.2, castle: 0.2, moon: 0.06, back: 0.16 }[x.id];
    let [a, b, was, v] = [0, 0, 0.42, 0];
    put(
      shape(x.edge - x.touch, (t) => {
        const p = cup(x, x.touch + t).p[0];
        v += ((p - was) * RATE - v) * 0.002;
        was = p;
        a += (noise() - a) * hard;
        b += (a - b) * 0.04;
        return (
          (a - b) *
          Math.min(1, Math.max(0, v) * 1.5) *
          (0.6 + 0.4 * Math.sin(TAU * (38 + 30 * v) * t))
        );
      }),
      x.touch,
      x.id === 'moon' ? 0.25 : 1.05,
      0.2,
      0.05,
    );
    if (x.id !== 'moon') put(slide(1250, 560, FALL - 0.04, 1.3), x.edge + 0.02, 0.07, 0.3, 0.12);
  }
  put(slide(420, 1500, 1.0, 0.8), by.moon.edge, 0.075, 0.3, 0.4);
  for (let i = 0; i < 6; i++)
    put(slide(500 + 90 * i, 900 + 120 * i, 0.05), by.moon.edge + 0.12 + i * 0.07, 0.06, 0.4, 0.3);

  // Six bodies go down at once: cloth, then foreheads.
  const kneel = (at, kind) => {
    put(rush(0.34, 0.2), at + 0.2, 0.4, 0, 0.15);
    for (let i = 0; i < 4; i++)
      put(
        thud(kind === 'steel' ? 150 : 105, 0.07, 0.7),
        at + 0.5 + 0.03 * i,
        0.09,
        (i - 1.5) * 0.4,
        0.15,
      );
    if (kind === 'steel')
      for (let i = 0; i < 7; i++)
        put(metal(700 + 1500 * rand(), 0.13), at + 0.3 + 0.25 * rand(), 0.05, rand() - 0.5, 0.25);
    if (kind === 'robot')
      for (const k of [-1, 1])
        put(slide(k > 0 ? 330 : 247, k > 0 ? 190 : 140, 0.4), at + 0.12, 0.05, k * 0.5, 0.3);
  };
  for (const x of AGES) {
    if (['today', 'inside', 'back'].includes(x.id)) continue;
    for (let at = x.from; at < x.to - 0.8; at += 1.05)
      kneel(at, { castle: 'steel', moon: 'soft' }[x.id]);
  }
  for (const at of [HALL.bow - 0.45, HALL.stamp + 0.02]) kneel(at, 'robot');

  // Fire.
  for (let i = 0; i < 26; i++)
    put(puff(0.012 + 0.02 * rand(), 0.8), 2.2 * rand(), 0.2 * rand(), -0.5, 0.1);

  // The desk: a hand, a question, an answer that has to ask first.
  put(rush(0.4, 0.3), DESK.grab - 0.3, 0.45);
  put(metal(1650, 0.12, 0.5), DESK.grab, 0.14);
  put(wood(250, 0.13), DESK.saved, 0.34, -0.1, 0.05);
  put(slide(340, 250, 0.3), DESK.saved + 0.28, 0.07, 0, 0.1);
  for (let i = 0; i < 13; i++)
    put(
      wood(900 + 500 * rand(), 0.035),
      DESK.type + ((DESK.typed - DESK.type) * (i + 0.5)) / 13,
      0.18,
      -0.3 + 0.2 * rand(),
      0.04,
    );
  put(glass(79, 0.25), DESK.typed + 0.08, 0.16, 0, 0.1);
  put(glass(72, 0.3), DESK.answer + 0.12, 0.2, 0, 0.15);
  put(glass(76, 0.3), DESK.answer + 0.22, 0.2, 0, 0.15);
  put(
    wind(
      by.today.to - DESK.dive,
      (u) => 0.05 + 0.5 * u,
      () => 0.02,
      (u) => u ** 1.8,
    ),
    DESK.dive,
    1.1,
    0,
    0.2,
  );
  put(slide(130, 1400, by.today.to - DESK.dive, 1.6), DESK.dive, 0.09, 0, 0.2);
  put(thud(52, 0.6, 0.5), by.inside.from, 0.6, 0, 0.3);
  // The question is brought before her.
  for (const [i, m] of [84, 88, 91].entries())
    put(glass(m, 0.3), HALL.paper + i * 0.07, 0.11, 0, 0.3);
  // The paw.
  put(rush(0.3, 0.25), HALL.stamp - 0.3, 0.4);
  put(thud(78, 0.32, 0.8), HALL.stamp, 0.85, 0.1, 0.2, hits);
  put(wood(300, 0.1), HALL.stamp, 0.4, 0.1, 0.1, hits);
  const buzzer = (at, seconds, gain) =>
    put(
      shape(
        seconds,
        (t) =>
          Math.tanh(2.2 * Math.sin(TAU * 155 * t) + 1.4 * Math.sin(TAU * 208 * t)) *
          Math.min(1, t * 200) *
          Math.min(1, (seconds - t) * 60),
      ),
      at,
      gain,
      0,
      0.12,
    );
  buzzer(HALL.stamp + 0.05, 0.16, 0.2);
  buzzer(HALL.stamp + 0.26, 0.34, 0.2);
  put(rush(0.5, 0.35), by.back.from, 0.7);
  buzzer(by.back.from + 0.1, 0.12, 0.13);
  buzzer(by.back.from + 0.26, 0.26, 0.13);
  // He understands. It is very quiet in this room.
  put(slide(300, 215, 0.4), BACK.look + 0.1, 0.075, -0.2, 0.1);
  put(wood(260, 0.09), BACK.give + 0.02, 0.16, -0.1, 0.05);
  {
    let [a, b] = [0, 0];
    put(
      shape(BACK.given - BACK.give, (t) => {
        a += (noise() - a) * 0.14;
        b += (a - b) * 0.04;
        const u = t / (BACK.given - BACK.give);
        return (a - b) * Math.sin(Math.PI * u) * (0.7 + 0.3 * Math.sin(TAU * 60 * t));
      }),
      BACK.give,
      0.9,
      0,
      0.05,
    );
  }

  // One tune, eight notes, the instruments of every age.
  const beat = 0.2;
  const TUNE = [57, 0, 60, 57, 0, 64, 62, 60, 57, 0, 60, 57, 0, 55, 56, 0];
  const LOW = [45, 0, 0, 45, 0, 0, 40, 0, 41, 0, 0, 41, 0, 0, 40, 0];
  for (let k = 0; k * beat < SECONDS; k++) {
    const at = k * beat;
    const x = AGES.findLast((a) => at >= a.from - 1e-6);
    if (at > x.edge - 0.05 && x.id !== 'moon') continue;
    const m = TUNE[k % 16];
    const l = LOW[k % 16];
    const play = (s, gain, pan = 0, wet = 0.15) => put(s, at, gain, pan, wet, music);
    if (x.id === 'cave') {
      play(thud(k % 4 ? 130 : 82, 0.2, 0.5), k % 4 === 0 ? 0.55 : k % 2 ? 0.12 : 0.28);
      if (m) play(wood(midi(m + 12), 0.16), 0.3, 0.2);
    } else if (x.id === 'egypt') {
      const n = m === 62 ? 61 : m;
      if (n) play(pluck(n + 12, 0.34, 0.5, 8, 0.5), 0.24, 0.2);
      if (l) play(pluck(l + 12, 0.4, 0.3), 0.32, -0.2);
      play(thud(k % 4 ? 210 : 105, 0.09, 0.6), k % 4 === 0 ? 0.36 : 0.14);
    } else if (x.id === 'rome') {
      if (m) {
        play(brass(m + 7, 0.2), 0.24, 0.15);
        play(brass(m, 0.2), 0.24, -0.15);
      }
      if (k % 4 === 0) play(thud(74, 0.3, 0.4), 0.5);
    } else if (x.id === 'castle') {
      if (m) {
        play(pluck(m + 12, 0.42, 0.9, 7), 0.22, 0.2);
        play(pluck(m + 24, 0.3, 0.95, 9), 0.1, 0.2);
      }
      if (l) play(pluck(l + 12, 0.5, 0.7, 6), 0.26, -0.2);
    } else if (x.id === 'moon') {
      if (m && k % 2 === 0) play(glass(m + 24, 1.1), 0.16, 0.2, 0.7);
      if (k % 8 === 0) play(synth(33, 1.2), 0.3, 0, 0.4);
    } else if (x.id === 'today') {
      // A small tune for a small man; it stops when he asks.
      if (at > DESK.typed) continue;
      if (m) play(pluck(m + 12, 0.18, 0.16, 14), 0.3, 0.1);
      if (l) play(pluck(l, 0.26, 0.12), 0.34, -0.1);
    } else if (x.id === 'inside') {
      if (at > HALL.stamp - 0.35 && at < HALL.stamp + 0.3) continue;
      if (m) play(synth(m + 12, 0.17), 0.3, 0.2, 0.3);
      play(
        synth([33, 33, 45, 33][k % 4] + (l === 41 || l === 40 ? l - 45 : 0), 0.16),
        0.36,
        -0.1,
        0.1,
      );
      if (k % 4 === 0) play(thud(56, 0.2, 0.3), 0.55, 0, 0.05);
      if (k % 2) play(puff(0.04, 0.95), 0.16, 0.2, 0.05);
    } else if (at > by.back.touch - 0.05) {
      // Back in charge: the first bars again, on tiptoe.
      if (m) play(pluck(m, 0.24, 0.3), 0.36, 0.1);
      if (l) play(thud(82, 0.14, 0.3), 0.3);
    }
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
        (x + hits[s][i] * 0.9 + music[s][i] * 0.62 * (1 - 0.5 * duck[i]) + wet[s][i] * 0.75) * 0.9,
      ),
    ),
  );
}
