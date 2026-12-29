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
  GAP,
  hammer,
  hamster,
  PATTERNS,
  PURR,
  purr,
  REACH,
  SECONDS,
  SIZE,
  settle,
  still,
  THINGS,
  TOUCH,
  WAKE,
} from './model.mjs';
import { level } from './purr.mjs';
import { compose } from './sound.mjs';

test('every fork is twice as big and an octave lower, and none is shrill', () => {
  FORKS.forEach((f, i) => {
    if (i) expect(f.high / FORKS[i - 1].high).toBeCloseTo(2, 9);
    expect(f.hertz).toBe(512 / 2 ** i);
  });
  expect(SECONDS).toBeGreaterThanOrEqual(20);
});

test('the hammer hits the steel, and he runs through nothing, and neither does the camera', () => {
  for (const f of FORKS) {
    const h = hamster(f.at);
    // From his own space into the meadow.
    const [x, y, z] = hammer(f.at).tip.map((a) => a * SIZE);
    const tip = [
      h.at[0] + x * Math.cos(h.yaw) + z * Math.sin(h.yaw),
      h.at[2] - x * Math.sin(h.yaw) + z * Math.cos(h.yaw),
    ];
    expect(Math.hypot(tip[0] - f.centre[0], tip[1] - f.centre[2])).toBeCloseTo(f.r, 6);
    expect(y).toBeLessThan(f.high);
    for (let t = f.at - 0.4; t < f.at + 0.6; t += 0.01)
      expect(hammer(t).tip[2], `fork ${f.i}`).toBeLessThan((REACH + GAP) / SIZE + 1e-9);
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

test('the meter only helps him once, falls to nothing, and is full again for the next round', () => {
  let up = 0;
  for (let t = 0; t < WAKE; t += 0.01) if (awake(t + 0.01) > awake(t) + 1e-9) up += 0.01;
  expect(up).toBeLessThan(0.3);
  expect(awake(WAKE - 0.1)).toBe(0);
  expect(awake(SECONDS - 0.1)).toBe(awake(0));
});

test('the last picture runs into the first one', () => {
  const step = 1 / 60;
  const [a, b, c] = [SECONDS - step, 0, step].map((t) => ({ h: hamster(t), c: camera(t) }));
  const turn = (x, y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y)));
  for (const [p, q] of [
    [a, b],
    [b, c],
  ]) {
    expect(Math.hypot(p.h.at[0] - q.h.at[0], p.h.at[2] - q.h.at[2])).toBeLessThan(0.2);
    expect(turn(p.h.yaw, q.h.yaw)).toBeLessThan(0.12);
    expect(Math.abs(p.c.zoom - q.c.zoom)).toBeLessThan(0.01);
    p.c.off.forEach((x, i) => {
      expect(Math.abs(x - q.c.off[i])).toBeLessThan(0.02);
    });
  }
});

test('the sound runs in a circle: no step and no hole where the film starts again', () => {
  for (const x of compose()) {
    const near = (n) => Math.abs(x[(n + x.length) % x.length] - x[(n - 1 + x.length) % x.length]);
    let most = 0;
    for (let n = 1; n < 4800; n++) most = Math.max(most, near(-n));
    expect(near(0)).toBeLessThan(most * 1.05);
    const loud = (from) => {
      let s = 0;
      for (let n = 0; n < 9600; n++) s += x[(from + n + x.length) % x.length] ** 2;
      return Math.sqrt(s / 9600);
    };
    const ratio = loud(-9600) / loud(0);
    expect(ratio).toBeGreaterThan(0.4);
    expect(ratio).toBeLessThan(2.5);
  }
}, 60000);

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

test('the purr keeps its beat, only the quiet breath comes up', () => {
  const x = Float32Array.from({ length: RATE * 4 }, (_, i) => {
    const s = i / RATE;
    return (s % 2 < 1 ? 0.1 : 0.01) * Math.max(0, Math.sin(Math.PI * 54 * s)) * Math.sin(4500 * s);
  });
  const y = level(x);
  const power = (z, at) =>
    Math.sqrt(z.slice(at * RATE, (at + 0.5) * RATE).reduce((s, v) => s + v * v, 0) / (RATE / 2));
  expect(power(x, 2.3) / power(x, 3.4)).toBeGreaterThan(9);
  expect(power(y, 2.3) / power(y, 3.4)).toBeLessThan(4.5);
  expect(y.reduce((m, v) => Math.max(m, v), 0)).toBeLessThan(0.6);
});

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
