import { expect, test } from 'vitest';
import {
  by,
  FLOOR,
  ITEMS,
  label,
  levels,
  money,
  motion,
  nextGlass,
  POP,
  paw,
  SECONDS,
  TABLE,
  TINY,
  WORLDS,
  worldSize,
  ZOOM,
} from './model.mjs';

test('every thing stands, leaves the edge and breaks before the next one lands', () => {
  ITEMS.forEach((i, n) => {
    expect(i.land).toBeLessThan(i.push);
    expect(i.push).toBeLessThan(i.fall);
    expect(i.fall).toBeLessThan(i.crash);
    if (n && i.id !== 'table') expect(i.land).toBeGreaterThan(ITEMS[n - 1].crash);
  });
});

test('nothing jumps on its way from the table to the floor', () => {
  for (const i of ITEMS) {
    let before = motion(i, i.land);
    for (let t = i.land; t <= i.crash; t += 1 / 240) {
      const now = motion(i, t);
      expect(Math.hypot(now.y - before.y, now.z - before.z)).toBeLessThan(0.06);
      expect(Math.abs(now.rx - before.rx)).toBeLessThan(0.08);
      before = now;
    }
    expect(before.y).toBeGreaterThan(FLOOR);
    expect(before.z).toBeGreaterThan(TABLE.front);
  }
});

test('the paw never jumps', () => {
  for (const giant of [false, true]) {
    let before = paw(giant ? 14 : 0, giant).at;
    for (let t = giant ? 14 : 0; t < (giant ? SECONDS : 14); t += 1 / 240) {
      const { at } = paw(t, giant);
      expect(Math.hypot(...at.map((x, i) => x - before[i]))).toBeLessThan(0.09);
      before = at;
    }
  }
});

test('the end is the beginning', () => {
  const [a, b] = [paw(0).at, paw(SECONDS, true).at];
  a.forEach((x, i) => {
    expect(b[i]).toBeCloseTo(x, 6);
  });
  expect(motion(nextGlass, SECONDS)).toEqual(motion(by.glass, 0));
  expect(money(SECONDS)).toBe(money(0));
});

test('the small table shrinks to a toy, the giant one arrives at full size', () => {
  expect(levels(ZOOM[0]).small.scale).toBe(1);
  expect(levels(ZOOM[1]).small.scale).toBeCloseTo(TINY);
  expect(levels(ZOOM[1]).giant.scale).toBeCloseTo(1);
  levels(ZOOM[1]).giant.move.forEach((x) => {
    expect(x).toBeCloseTo(0);
  });
});

test('there is always a world, and the planet is gone when the giant pushes', () => {
  for (let t = 0; t < SECONDS; t += 0.05)
    expect(WORLDS.some((_, n) => worldSize(n, t) > 0)).toBe(true);
  expect(POP).toBeLessThan(by.table.push + 0.3);
});

test('the money', () => {
  expect(label(money(0))).toBe('$0');
  expect(label(money(2))).toBe('$4');
  expect(label(money(10.6))).toBe('$367,703,503');
  expect(label(money(15))).toBe('$5,000,000,367,703,503');
});
