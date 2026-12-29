import { expect, test } from 'vitest';
import {
  AWAKE,
  angles,
  BUMP,
  COUNT,
  END,
  FUR,
  focus,
  giantAngle,
  height,
  hits,
  low,
  NOD,
  room,
  SECONDS,
  SONG,
  TOUCH,
} from './model.mjs';

test('the kitten is 3 cm, the biggest of the row 20 m, the film at least 20 seconds', () => {
  expect(height(1)).toBeCloseTo(0.03);
  expect(height(COUNT)).toBeGreaterThan(19);
  expect(SECONDS).toBeGreaterThanOrEqual(20);
  expect(SECONDS).toBeLessThan(24);
});

test('no cat sinks into the next one or into the ground, and none stands up again', () => {
  let before = angles(0);
  // The worst of all moments; after the last bump the row lies still.
  const worst = { room: 1, low: 1, back: 1, jump: 0 };
  for (let t = 0; t < BUMP + 0.5; t += 1 / 60) {
    const now = angles(t);
    for (let i = 1; i <= COUNT; i++) {
      const step = now[i] - before[i];
      if (i < COUNT) worst.room = Math.min(worst.room, room(now[i], now[i + 1]));
      worst.low = Math.min(worst.low, low(now[i]));
      if (i !== AWAKE) worst.back = Math.min(worst.back, step);
      worst.jump = Math.max(worst.jump, Math.abs(step));
    }
    before = now;
  }
  expect(angles(FUR)).toEqual(before);
  expect(worst.room).toBeGreaterThan(-1e-3);
  expect(worst.low).toBeGreaterThan(-0.02);
  expect(worst.back).toBeGreaterThanOrEqual(-1e-6);
  expect(worst.jump).toBeLessThan(0.2);
}, 20_000);

test('every cat bumps the next one exactly on its note, the last one the giant', () => {
  expect(SONG).toHaveLength(COUNT);
  for (let i = 1; i < COUNT; i++) expect(angles(hits[i + 1] - 1e-6)[i]).toBeCloseTo(TOUCH, 3);
  expect(angles(BUMP)[COUNT]).toBeCloseTo(END, 3);
});

test('the giant does not care at first, then she goes down for good', () => {
  expect(giantAngle(BUMP)).toBe(0);
  expect(giantAngle(NOD)).toBe(0);
  expect(giantAngle(FUR)).toBeGreaterThan(1);
});

test('the camera only ever moves on', () => {
  for (let t = 0; t < BUMP; t += 0.05) expect(focus(t + 0.05)).toBeGreaterThanOrEqual(focus(t));
});
