import { expect, test } from 'vitest';
import {
  AGAIN,
  catTurns,
  PUSHES,
  pawAround,
  rate,
  SECONDS,
  SPIN,
  START,
  STOP,
  speed,
  strides,
  wheelTurns,
} from './model.mjs';

test('the last picture runs into the first one', () => {
  for (const turns of [wheelTurns, strides, catTurns]) {
    expect(turns.at(SECONDS)).toBeCloseTo(turns.all, 6);
    // Stretched by so little that nobody sees it.
    expect(Math.abs(turns.more - 1)).toBeLessThan(0.05);
  }
  expect(speed(SECONDS)).toBeCloseTo(speed(0), 6);
  expect(rate(SECONDS)).toBeCloseTo(rate(0), 6);
  const [a, b] = [pawAround(0), pawAround(SECONDS)];
  expect(Math.abs(a.angle - b.angle)).toBeLessThan(9);
});

test('the counter climbs with every push, and one small paw ends it at once', () => {
  expect([START, ...PUSHES.map((p) => p.speed)]).toEqual([5, 50, 150, 500, 5000, 50_000]);
  for (const p of PUSHES) expect(speed(p.at + 0.5)).toBeCloseTo(p.speed, 3);
  expect(speed(STOP - 0.001)).toBe(50_000);
  expect(speed(STOP)).toBe(0);
  expect(wheelTurns.at(AGAIN)).toBe(wheelTurns.at(STOP + 0.01));
});

test('the claims under the counter are true', () => {
  const [human, cheetah, race, jet, earth] = PUSHES.map((p) => p.speed);
  expect(human).toBeGreaterThan(44.72); // top speed of the fastest sprint ever, Berlin 2009
  expect(cheetah).toBeGreaterThan(120); // the highest speed anybody claims for one
  expect(race).toBeGreaterThan(372); // fastest ever in a Formula 1 race
  expect(jet).toBeGreaterThan(3530); // the fastest jet ever, the SR-71
  expect(earth).toBeGreaterThan(40_270); // escape velocity
});

test('the paw never jumps', () => {
  for (let t = 0; t < SPIN.from - 0.1; t += 1 / 240) {
    const [a, b] = [pawAround(t), pawAround(t + 1 / 240)];
    expect(Math.abs(a.angle - b.angle)).toBeLessThan(4);
    expect(Math.abs(a.off - b.off)).toBeLessThan(0.08);
  }
});
