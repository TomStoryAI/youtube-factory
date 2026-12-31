import { describe, expect, it } from 'vitest';
import {
  BREATH,
  FIRST,
  fin,
  giantLid,
  HIGH,
  HOPS,
  kid,
  level,
  SECONDS,
  SPOTS,
  story,
  swell,
  TIMES,
  tease,
  turtleLid,
} from './model.mjs';

const each = (f, step = 1 / 60) => {
  for (let t = 0; t < SECONDS; t += step) f(t);
};
describe('the island that is somebody', () => {
  it('is long enough, and every moment comes after the one before', () => {
    expect(SECONDS).toBeGreaterThanOrEqual(20);
    const all = Object.values(TIMES);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
    expect(all.at(-1)).toBeLessThan(SECONDS);
  });
  it('drops at once: a good tenth of the kitten in half a second', () => {
    expect(level(0) - level(0.5)).toBeGreaterThan(0.3);
    expect(kid(0.5).at[1]).toBeGreaterThan(SPOTS[0][1] + 0.3);
  });
  it('never lets the sea reach her body', () => {
    each((t) => {
      const { at } = kid(t);
      expect(at[1] + level(t) - swell(at[0], at[2], t), `at ${t.toFixed(2)}`).toBeGreaterThan(0.02);
    });
  });
  it('drowns every stone soon after she has left it', () => {
    for (const { at, long, from } of HOPS.slice(1, 3))
      expect(SPOTS[from][1] + level(at + long + 0.35)).toBeLessThan(0.06);
  });
  it('never jumps', () => {
    each((t) => {
      // The nod is meant to be a fall.
      const fast = t > TIMES.nod && t < TIMES.sink ? 0.42 : 0.12;
      expect(Math.abs(level(t + 1 / 60) - level(t)), `level ${t}`).toBeLessThan(fast);
      const [a, b] = [kid(t).at, kid(t + 1 / 60).at];
      expect(Math.hypot(...a.map((x, i) => x - b[i])), `kitten ${t}`).toBeLessThan(0.12);
    });
  });
  it('opens the eyes one after the other, and shuts them before the end', () => {
    expect(turtleLid(TIMES.wake + 0.6)).toBeLessThan(0.15);
    expect(giantLid(TIMES.wake + 0.6)).toBe(1);
    expect(giantLid(TIMES.eyes + 0.6)).toBeLessThan(0.1);
    expect(level(TIMES.up)).toBeCloseTo(HIGH);
    for (const lid of [turtleLid, giantLid]) expect(lid(SECONDS)).toBeCloseTo(1);
  });
  it('looks at her and at us at once, and sleeps again before the second hop', () => {
    expect(turtleLid(0)).toBe(1);
    expect(turtleLid(0.5)).toBeLessThan(0.15);
    expect([tease(0.8).up, tease(1.6).up]).toEqual([1, 0]);
    expect(turtleLid(2.4)).toBeCloseTo(1);
  });
  it('sends the fin past her, never into a stone, and it flees from the sneeze', () => {
    expect(fin(6.3).x).toBeLessThan(-0.9);
    expect(Math.abs(fin(8.5).x)).toBeLessThan(0.2);
    expect(fin(TIMES.sneeze + 0.6).x).toBeGreaterThan(2);
    each((t) => {
      if (fin(t).on && fin(t + 1 / 60).on)
        expect(Math.abs(fin(t + 1 / 60).x - fin(t).x)).toBeLessThan(0.17);
    });
  });
  it('begins with the giant nodding off, and she starts up before anybody gets wet', () => {
    expect(story(0)).toBe(FIRST);
    expect(HIGH - level(story(0.8))).toBeGreaterThan(10);
    expect(giantLid(story(0.3))).toBeGreaterThan(0.9);
    expect(giantLid(story(1.1))).toBeLessThan(0.1);
    expect(level(story(1.85))).toBeCloseTo(HIGH);
  });
  it('ends as it begins', () => {
    expect(level(SECONDS)).toBeCloseTo(level(0));
    expect(kid(SECONDS).at).toEqual(kid(0).at);
    expect(swell(1, 2, SECONDS)).toBeCloseTo(swell(1, 2, 0));
    expect((SECONDS / BREATH) % 1).toBeCloseTo(0);
  });
});
