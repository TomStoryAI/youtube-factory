import { describe, expect, it } from 'vitest';
import { BED, her, kid, lids, lies, PLACES, ROOF, roofTop, SECONDS, TIMES } from './model.mjs';

describe('the giant who looks for a bed', () => {
  it('is long enough, and every moment comes after the one before', () => {
    expect(SECONDS).toBeGreaterThanOrEqual(20);
    const all = Object.values(TIMES);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
    expect(all.at(-1)).toBeLessThan(SECONDS);
  });
  it('never jumps from one picture to the next', () => {
    for (let t = 1 / 60; t < SECONDS; t += 1 / 60) {
      const [a, b] = [her(t - 1 / 60).at, her(t).at];
      expect(Math.hypot(...a.map((x, i) => x - b[i])), `at ${t}`).toBeLessThan(2.6);
    }
  });
  it('sits on the house while it sinks, and never below the street', () => {
    expect(her(TIMES.land2 + 0.3).at[1]).toBe(roofTop(0));
    expect(her(TIMES.bottom + 0.1).at[1]).toBeCloseTo(roofTop(SECONDS));
    expect(roofTop(SECONDS)).toBeGreaterThan(0);
  });
  it('lies down in the stadium and at the little bed, and sits everywhere else', () => {
    expect(lies(TIMES.asleep1)).toBe(1);
    expect(lies(TIMES.sink)).toBe(0);
    expect(lies(TIMES.touch)).toBe(1);
    expect(lies(SECONDS - 0.1)).toBe(0);
  });
  it('sleeps in the bed only once the kitten has left it', () => {
    expect(kid(TIMES.nose).aside).toBe(1);
    expect(lids(TIMES.touch + 0.2)).toBe(1);
    expect(BED[2]).toBeLessThan(ROOF.z);
  });
  it('ends as it begins', () => {
    expect(lids(SECONDS)).toBeCloseTo(lids(0), 2);
    expect(her(SECONDS).at).toEqual([...PLACES.home]);
    expect(kid(SECONDS - 0.01).home).toBe(true);
  });
});
