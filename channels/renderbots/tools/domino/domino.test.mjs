import { expect, test } from 'vitest';
import {
  angles,
  COUNT,
  clearance,
  DARK,
  focus,
  height,
  hits,
  label,
  SECONDS,
  STUBBORN,
  towerAngle,
} from './model.mjs';

test('domino 29 is higher than the roof of the Empire State Building (381 m)', () => {
  expect(height(COUNT)).toBeGreaterThan(381);
  expect([label(1), label(5), label(COUNT)]).toEqual(['5 mm', '2.5 cm', '426 m']);
});

test('nothing sinks into the next one and nothing stands up again', () => {
  let before = angles(0);
  for (let t = 0; t < DARK; t += 1 / 60) {
    const now = angles(t);
    for (let i = 1; i < COUNT; i++) {
      expect(clearance(now[i], now[i + 1])).toBeGreaterThan(-1e-3);
      if (i !== STUBBORN) expect(now[i]).toBeGreaterThanOrEqual(before[i] - 1e-6);
      expect(Math.abs(now[i] - before[i])).toBeLessThan(0.2);
    }
    before = now;
  }
});

test('every domino touches the next one exactly when that one is hit', () => {
  for (let i = 1; i < COUNT; i++)
    expect(clearance(angles(hits[i + 1] - 1e-6)[i], 0)).toBeCloseTo(0, 3);
});

test('the tower stands until the last domino reaches it, then goes down', () => {
  expect(towerAngle(hits[COUNT])).toBe(0);
  expect(towerAngle(DARK)).toBeGreaterThan(0.3);
});

test('the camera only ever moves on, and the film is 20 to 24 seconds long', () => {
  for (let t = 0; t < DARK; t += 0.05) expect(focus(t + 0.05)).toBeGreaterThanOrEqual(focus(t));
  expect(SECONDS).toBeGreaterThan(20);
  expect(SECONDS).toBeLessThan(24);
});
