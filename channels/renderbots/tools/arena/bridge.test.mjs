import { describe, expect, it } from 'vitest';
import { breakAt, carry, faults, limit } from './bridge.mjs';
import { crossing } from './bridge_fall.mjs';

/** Truss above the road with the given height; all inner diagonals are pulled. */
const pratt = (h) => {
  const beams = [];
  for (let x = 2; x <= 10; x += 2) beams.push([x, 0, x, h]);
  for (let x = 2; x < 10; x += 2) beams.push([x, h, x + 2, h]);
  beams.push([0, 0, 2, h], [10, h, 12, 0], [2, h, 4, 0], [4, h, 6, 0], [6, 0, 8, h], [8, 0, 10, h]);
  return beams;
};

describe('bridge statics', () => {
  it('matches the hand calculation of a truss', () => {
    // The end diagonal (length 2.83, holds 100 kN pushed) carries the left reaction times sqrt(2).
    // Worst truck: axles over the joints at 2 and 4, so the reaction is (10/12 + 8/12) / 2 = 0.75 W.
    const { tonnes, pulled } = carry(pratt(2));
    expect(tonnes).toBeCloseTo(100 / (0.75 * Math.SQRT2) / 9.81, 1);
    expect(pulled).toBe(false);
  });

  it('gives a bare road and an unbraced frame zero', () => {
    const frame = [
      [2, 0, 2, 2],
      [2, 2, 4, 2],
      [4, 2, 4, 0],
    ];
    expect(carry([]).tonnes).toBe(0);
    expect(carry(frame).tonnes).toBe(0);
  });

  it('lets long pushed beams buckle', () => {
    expect(limit(2, false)).toBe(200);
    expect(limit(4, false)).toBe(50);
    expect(limit(4, true)).toBe(200);
  });

  it('finds rule breaks', () => {
    expect(faults(pratt(2))).toEqual([]);
    expect(faults([[0, 0, 6, 0]])).toHaveLength(1);
    expect(faults([[0, 0, 0, -4]])).toHaveLength(1);
  });

  it('does not depend on the step width', () => {
    expect(carry(pratt(2.5), 0.05).tonnes).toBeCloseTo(carry(pratt(2.5), 0.01).tonnes, 2);
  });

  it('breaks just above the score and not just below it', () => {
    const { tonnes } = carry(pratt(2));
    expect(breakAt(pratt(2), tonnes - 0.05)).toBeNull();
    expect(breakAt(pratt(2), tonnes + 0.05)).not.toBeNull();
  });

  it('films a crossing and a fall', () => {
    const safe = crossing(pratt(2), 5);
    expect(safe.breakTime).toBeNull();
    const fall = crossing(pratt(2), 12);
    const last = fall.pictures.at(-1);
    expect(fall.breakTime).toBeGreaterThan(0);
    expect(last.truck.every(Number.isFinite)).toBe(true);
    expect(last.truck[3]).toBeLessThan(-4);
    // Bars keep their length while they fall.
    const size = ([a, b, c, d]) => Math.hypot(c - a, d - b);
    last.pieces.forEach((p, i) => {
      expect(Math.abs(size(p) - size(fall.pictures[0].pieces[i]))).toBeLessThan(0.25);
    });
  });
});
