import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  BOOP,
  camera,
  FORK,
  FORKS,
  hamster,
  METRE,
  pitch,
  purr,
  REACH,
  RUMBLE,
  SECONDS,
  TOUCH,
} from './model.mjs';
import { compose } from './sound.mjs';

test('every fork is twice as big, sounds an octave lower, and real steel would do the same', () => {
  FORKS.forEach((f, i) => {
    if (i) expect(f.high / FORKS[i - 1].high).toBeCloseTo(2, 9);
    expect(f.hertz).toBe(4096 / 2 ** i);
    expect(Math.abs(pitch(f.high / METRE) / f.hertz - 1)).toBeLessThan(0.05);
  });
  // People hear from about 20 Hz.
  expect(FORKS[8].hertz).toBeLessThan(20);
  expect(FORKS[7].hertz).toBeGreaterThan(20);
});

test('his nose touches the steel, and he runs through no fork, and neither does the camera', () => {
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
        expect(Math.hypot(eye[0] - f.centre[0], eye[2] - f.centre[2]) - r * f.high).toBeGreaterThan(
          0.3,
        );
      }
    }
  }
});

test('he never jumps from place to place', () => {
  for (let t = 0; t < SECONDS - 0.01; t += 1 / 240) {
    const [a, b] = [hamster(t), hamster(t + 1 / 240)];
    const step = Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]);
    // The ways double, his time does not: he gets faster and faster.
    expect(step).toBeLessThan([0.02, 0.2, 0.5, 0.6, 1.4, 1.4, 2.8, 5.5, 2][b.i]);
  }
});

test('eight forks are heard when they are touched, the ninth is silent, the purr is not', () => {
  const [l] = compose('forks');
  const loud = (a, b) => {
    let m = 0;
    for (let i = Math.round(a * RATE); i < Math.round(b * RATE); i++)
      m = Math.max(m, Math.abs(l[i]));
    return m;
  };
  for (const at of TOUCH.slice(0, 8)) expect(loud(at, at + 0.06)).toBeGreaterThan(0.07);
  expect(loud(TOUCH[8], RUMBLE)).toBeLessThan(0.01);
  expect(purr(RUMBLE - 0.1)).toBe(0);
  expect(purr(19)).toBeGreaterThan(0.4);
  expect(purr(BOOP + 0.1)).toBe(0);
  expect(SECONDS).toBeGreaterThanOrEqual(20);
}, 30000);
