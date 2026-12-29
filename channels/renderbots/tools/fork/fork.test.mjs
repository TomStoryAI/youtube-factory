import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  awake,
  BLOWBALLS,
  BUMP,
  CATPLACE,
  camera,
  FORK,
  FORKS,
  hamster,
  PATTERNS,
  PURR,
  purr,
  REACH,
  SECONDS,
  settle,
  still,
  THINGS,
  TOUCH,
} from './model.mjs';
import { catPurr, REAL } from './purr.mjs';
import { compose } from './sound.mjs';

test('every fork is twice as big and an octave lower, and none is shrill', () => {
  FORKS.forEach((f, i) => {
    if (i) expect(f.high / FORKS[i - 1].high).toBeCloseTo(2, 9);
    expect(f.hertz).toBe(512 / 2 ** i);
  });
  expect(SECONDS).toBeGreaterThanOrEqual(20);
});

test('his nose touches the steel, and he runs through nothing, and neither does the camera', () => {
  for (const f of FORKS) {
    const h = hamster(f.at);
    const nose = [h.at[0] + Math.sin(h.yaw) * REACH, h.at[2] + Math.cos(h.yaw) * REACH];
    expect(Math.hypot(nose[0] - f.centre[0], nose[1] - f.centre[2])).toBeCloseTo(f.r, 6);
  }
  for (let t = 0; t < SECONDS; t += 1 / 120) {
    const h = hamster(t);
    const c = camera(t);
    const eye = c.off.map((x, j) => x * c.zoom + c.centre[j]);
    for (const f of FORKS) {
      const low = f.high * FORK.bend > 2.6 ? FORK.stem : FORK.wide;
      const gap = Math.hypot(h.at[0] - f.centre[0], h.at[2] - f.centre[2]) - low * f.high;
      expect(gap, `fork ${f.i} at ${t.toFixed(2)}`).toBeGreaterThan(1.05);
      if (eye[1] < f.high * 1.05) {
        const r = eye[1] < f.high * FORK.bend ? FORK.stem : FORK.wide;
        const far = Math.hypot(eye[0] - f.centre[0], eye[2] - f.centre[2]) - r * f.high;
        expect(far, `camera, fork ${f.i} at ${t.toFixed(2)}`).toBeGreaterThan(0.3);
      }
    }
    for (const o of THINGS) {
      const gap = Math.hypot(h.at[0] - o.at[0], h.at[2] - o.at[2]) - o.r;
      expect(gap, `${o.name} at ${t.toFixed(2)}`).toBeGreaterThan(1.05);
      if (eye[1] < 2.6)
        expect(Math.hypot(eye[0] - o.at[0], eye[2] - o.at[2]) - o.r).toBeGreaterThan(0.3);
    }
    for (const [x, z] of BLOWBALLS)
      expect(Math.hypot(h.at[0] - x, h.at[2] - z), `flower at ${t.toFixed(2)}`).toBeGreaterThan(
        1.1,
      );
    // The body of the cat is a place for him only from the front.
    if (t < BUMP - 0.6)
      expect(
        Math.hypot(h.at[0] - CATPLACE[0] + 1.7, h.at[2] - CATPLACE[2] + 4.6),
        `cat at ${t.toFixed(2)}`,
      ).toBeGreaterThan(3.6);
  }
});

test('he never jumps from place to place', () => {
  for (let t = 0; t < SECONDS - 0.01; t += 1 / 240) {
    const [a, b] = [hamster(t), hamster(t + 1 / 240)];
    const step = Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]);
    expect(step, `at ${t.toFixed(2)}`).toBeLessThan([0.05, 0.14, 0.2, 0.32, 0.42][b.i]);
  }
});

test('the meter only helps him once, and ends at nothing', () => {
  let up = 0;
  for (let t = 0; t < SECONDS; t += 0.01) if (awake(t + 0.01) > awake(t) + 1e-9) up += 0.01;
  expect(up).toBeLessThan(0.3);
  expect(awake(0)).toBe(1);
  expect(awake(SECONDS - 0.1)).toBe(0);
});

test('the sand comes to rest where the plate stands still', () => {
  PATTERNS.forEach(([n, m], p) => {
    let good = 0;
    for (let i = 0; i < 400; i++) {
      const [x, y] = settle(p, ((i * 0.618) % 1) * 1.9 - 0.95, ((i * 0.414) % 1) * 1.9 - 0.95);
      if (Math.abs(still(n, m, x, y)) < 0.1) good++;
    }
    expect(good).toBeGreaterThan(360);
  });
});

test('the purr has the beat of a real cat: about 27 a second, never even', () => {
  const x = catPurr(5);
  let [a, b] = [0, 0];
  const env = [];
  for (let i = 0; i < x.length; i++) {
    a += (x[i] - a) * 0.3;
    b += (a - b) * 0.02;
    if (i % 48 === 0) env.push(0);
    env[env.length - 1] += Math.abs(a - b) / 48;
  }
  const soft = env.map(
    (_, i) => env.slice(Math.max(0, i - 3), i + 4).reduce((s, v) => s + v, 0) / 7,
  );
  const peaks = [];
  for (let i = 12; i < soft.length - 12; i++)
    if (soft[i] === Math.max(...soft.slice(i - 12, i + 13)) && i - (peaks.at(-1) ?? -99) > 22)
      peaks.push(i);
  const gaps = peaks
    .slice(1)
    .map((p, i) => p - peaks[i])
    .filter((g) => g < 55);
  const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
  const stray = Math.sqrt(gaps.reduce((s, g) => s + (g - mean) ** 2, 0) / gaps.length);
  expect(Math.abs(mean - REAL.gap)).toBeLessThan(1.5);
  expect(stray).toBeGreaterThan(2);
  expect(stray).toBeLessThan(6);
}, 30000);

test('the forks are heard when they are touched, and they come softly', () => {
  const [l] = compose('forks');
  const loud = (a, b) => {
    let m = 0;
    for (let i = Math.round(a * RATE); i < Math.round(b * RATE); i++)
      m = Math.max(m, Math.abs(l[i]));
    return m;
  };
  for (const at of TOUCH) expect(loud(at, at + 0.4)).toBeGreaterThan(0.1);
  expect(loud(0, TOUCH[0] - 0.01)).toBe(0);
  expect(purr(PURR - 0.1)).toBe(0);
  expect(purr(20)).toBe(1);
}, 30000);
