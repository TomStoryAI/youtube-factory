import { expect, test } from 'vitest';
import {
  BALLS,
  BURST,
  ball,
  by,
  clock,
  L,
  LAUNCH,
  left,
  MIDNIGHT,
  POPS,
  paw,
  SECONDS,
} from './model.mjs';

test('the fast one loses, gold is the last one in, right before midnight', () => {
  expect(POPS.map((b) => b.id)).toEqual(['red', 'purple', 'blue', 'gold']);
  expect(by.gold.in).toBeLessThan(MIDNIGHT);
  expect(by.gold.in).toBeGreaterThan(MIDNIGHT - 0.5);
  expect(by.green.in).toBeUndefined();
  expect(left(MIDNIGHT)).toBe(1);
});

test('nothing jumps while it rolls', () => {
  for (const { id, land } of BALLS) {
    let old = ball(id, 0);
    for (let t = 1 / 240; t < Math.min(land - 0.4, by[id].in ?? LAUNCH); t += 1 / 240) {
      const now = ball(id, t);
      if (old.on && now.on) {
        const way = Math.hypot(now.x - old.x, now.h - old.h, now.s - old.s);
        expect(way, `${id} at ${t.toFixed(2)}`).toBeLessThan(0.035);
      }
      old = now;
    }
  }
});

test('gold waits a hair before the edge until the paw is on it', () => {
  for (let t = 9; t < 12.55; t += 0.05) expect(ball('gold', t).s).toBeLessThan(L);
  expect(Math.abs(paw(by.gold.in).s - ball('gold', by.gold.in).s)).toBeLessThan(0.2);
});

test('the clock counts to 2027 and the film runs in a circle', () => {
  expect(clock(0)).toBe('23:59:47');
  expect(clock(12.5)).toBe('23:59:59');
  expect(clock(MIDNIGHT)).toBe('2027');
  expect(clock(SECONDS - 0.01)).toBe('23:59:47');
  expect(BURST).toBeLessThan(15);
  for (const { id } of BALLS) {
    const [a, b] = [ball(id, 0), ball(id, SECONDS - 0.001)];
    expect(Math.hypot(a.x - b.x, a.h - b.h, a.s - b.s)).toBeLessThan(0.02);
  }
  expect(Math.abs(paw(0).x - paw(SECONDS).x)).toBeLessThan(0.01);
});
