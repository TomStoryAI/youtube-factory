import { expect, test } from 'vitest';
import {
  angles,
  COUNT,
  clearance,
  DARK,
  focus,
  height,
  hits,
  IMPACT,
  label,
  MARKS,
  MOON,
  reach,
  SECONDS,
  STUBBORN,
  TOUCHES,
} from './model.mjs';

test('61 is the number: domino 60 never reaches the Moon, domino 61 always does', () => {
  expect(reach(COUNT - 1)).toBeLessThan(MOON.near - MOON.radius);
  expect(reach(COUNT)).toBeGreaterThan(MOON.most + MOON.radius);
});

test('nothing sinks into the next one and nothing stands up again', () => {
  let before = angles(0);
  for (let t = 0; t < DARK; t += 1 / 30) {
    const now = angles(t);
    for (let i = 1; i < COUNT; i++) {
      expect(clearance(now[i], now[i + 1])).toBeGreaterThan(-1e-3);
      if (i !== STUBBORN) expect(now[i]).toBeGreaterThanOrEqual(before[i] - 1e-6);
    }
    before = now;
  }
});

test('the last domino falls nearly flat before it touches the Moon', () => {
  expect(TOUCHES).toBeGreaterThan(1.4);
  expect(TOUCHES).toBeLessThan(Math.PI / 2);
  expect(IMPACT).toBeGreaterThan(hits[COUNT]);
  expect(IMPACT).toBeLessThan(hits[COUNT + 1]);
});

test('every mark stands at the first domino that is taller', () => {
  for (const { i, metres } of MARKS) {
    expect(height(i)).toBeGreaterThan(metres);
    expect(height(i - 1)).toBeLessThanOrEqual(metres);
  }
  expect(MARKS.map((m) => m.i)).toEqual([...MARKS.map((m) => m.i)].sort((a, b) => a - b));
});

test('labels read well at every size', () => {
  expect([1, 5, 29, 37, 61].map(label)).toEqual(['5 mm', '2.5 cm', '426 m', '11 km', '183,842 km']);
});

test('the camera only moves on, and the film is 19 to 23 seconds long', () => {
  for (let t = 0; t < DARK; t += 0.05) expect(focus(t + 0.05)).toBeGreaterThanOrEqual(focus(t));
  expect(SECONDS).toBeGreaterThan(19);
  expect(SECONDS).toBeLessThan(23);
});
