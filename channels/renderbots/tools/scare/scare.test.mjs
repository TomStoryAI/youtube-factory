import { expect, test } from 'vitest';
import {
  BEHIND,
  fear,
  GUESTS,
  height,
  helper,
  LIES,
  roar,
  roll,
  SECONDS,
  TIMES,
  up,
} from './model.mjs';

test('the first picture already has the first monster in it, and the last one too', () => {
  expect(up(GUESTS[0], 0)).toBeGreaterThan(0.95);
  expect(up(GUESTS[0], SECONDS)).toBeCloseTo(up(GUESTS[0], 0), 6);
  for (const g of GUESTS.slice(1)) {
    expect(up(g, 0)).toBe(0);
    expect(up(g, SECONDS)).toBeCloseTo(0, 6);
  }
});
test('everybody is there and loud before the cucumber comes, and then it is quiet', () => {
  for (const g of GUESTS) {
    expect(up(g, TIMES.all)).toBeGreaterThan(0.95);
    expect(roar(g, TIMES.all + 0.5)).toBe(1);
    expect(roar(g, TIMES.roll + 0.1)).toBeLessThan(0.05);
  }
});
test('nothing scares her but the cucumber', () => {
  for (let t = 0; t < TIMES.know; t += 0.1) expect(fear(t)).toBe(0);
  expect(fear(TIMES.go)).toBe(9999);
  expect(fear(SECONDS)).toBe(0);
});
test('she comes down exactly where she sat, and never through the wall', () => {
  for (let t = 0; t <= SECONDS; t += 1 / 60) expect(height(t)).toBeGreaterThanOrEqual(-1e-9);
  expect(height(0)).toBe(0);
  expect(height(SECONDS)).toBe(0);
  expect(height(TIMES.space + 0.5)).toBeGreaterThan(50);
});
test('the hamster is always behind the cucumber, and never faster than a jump', () => {
  for (let t = TIMES.roll; t < SECONDS; t += 1 / 60) {
    expect(helper(t).at[0] - roll(t).at[0]).toBeGreaterThanOrEqual(BEHIND - 1e-9);
    if (t < TIMES.land)
      expect(Math.abs(helper(t + 1 / 60).at[0] - helper(t).at[0])).toBeLessThan(0.12);
  }
});
test('the cucumber rolls without a jump and stops beside her', () => {
  for (let t = TIMES.roll; t < TIMES.land; t += 1 / 60) {
    const [a, b] = [roll(t).at[0], roll(t + 1 / 60).at[0]];
    expect(Math.abs(a - b)).toBeLessThan(0.12);
  }
  expect(roll(TIMES.see).at).toEqual(LIES);
});
