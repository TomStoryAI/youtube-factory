import { describe, expect, it } from 'vitest';
import {
  COUNTER,
  CRATE,
  FORK,
  GUARD,
  HERO,
  MICE,
  POST,
  place,
  SECONDS,
  STALL,
  state,
  T,
} from './model.mjs';

const every = (step, look) => {
  for (let t = 0; t < SECONDS - step; t += step) look(t);
};
const far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const CUTS = Object.values(T);
const cut = (a, b) => CUTS.some((c) => a < c && c <= b + 1e-9);

describe('a hundred mice and a cat', () => {
  it('is long enough, and every scene comes after the one before', () => {
    expect(SECONDS).toBeGreaterThanOrEqual(20);
    expect([...CUTS].sort((a, b) => a - b)).toEqual(CUTS);
    expect(CUTS.at(-1)).toBeLessThan(SECONDS);
  });
  it('has exactly a hundred mice, and one who is always late', () => {
    expect(MICE).toHaveLength(100);
    expect(MICE.filter((m) => m.hero)).toHaveLength(1);
    expect(MICE.find((m) => m.hero).x).toBe(HERO.x);
  });
  it('never jumps within a scene: not the troop, not the tail, not the camera', () => {
    every(1 / 60, (t) => {
      const u = t + 1 / 60;
      if (cut(t, u)) return;
      const [a, b] = [state(t), state(u)];
      expect(far([a.x, a.z], [b.x, b.z]), `troop at ${t}`).toBeLessThan(0.045);
      expect(far(a.tip, b.tip), `tail at ${t}`).toBeLessThan(0.16);
      expect(far(a.shot.from, b.shot.from), `camera at ${t}`).toBeLessThan(0.06);
      expect(Math.abs(a.turn - b.turn), `turn at ${t}`).toBeLessThan(0.06);
    });
  });
  it('stands still when they freeze, when she taps and at the stall', () => {
    for (const t of [1.2, 1.5, FORK.point + 0.2, STALL.awake, 16, 18.5])
      expect(state(t).speed).toBeLessThan(0.01);
  });
  it('keeps her eyes shut while she steers, and both open at the stall', () => {
    every(0.05, (t) => {
      if (t > T.cow && t < STALL.awake) expect(state(t).lids, `at ${t}`).toEqual([1, 1]);
    });
    for (const lid of state(STALL.awake + 0.4).lids) expect(lid).toBeLessThan(0.1);
  });
  it('points to her right, and there they go', () => {
    const s = state(FORK.point + 0.35);
    expect(s.tip[0]).toBeLessThan(-1);
    expect(state(FORK.tap[0] - 0.2).turn).toBeGreaterThan(0.3);
    expect(state(T.stall - 0.1).turn).toBeLessThan(-0.5);
  });
  it('runs into nothing', () => {
    every(0.05, (t) => {
      const s = state(t);
      for (const m of MICE) {
        const [x, z] = place(m, s);
        for (const [what, r] of [
          [POST, 0.07],
          [GUARD, 0.34],
        ])
          expect(Math.hypot(x - what.x, z - what.z), `at ${t}`).toBeGreaterThan(r + 0.11);
        if (t >= T.stall && t < T.again) {
          expect(z, `counter at ${t}`).toBeGreaterThan(110 + COUNTER + 0.15);
          expect(x > CRATE.x[1] + 0.06 || z < 110 + CRATE.z[0] - 0.1, `crate at ${t}`).toBe(true);
        }
      }
    });
  });
  it('ends as it begins', () => {
    const [a, b] = [state(0), state(SECONDS)];
    expect(Math.abs(a.z - b.z)).toBeLessThan(0.01);
    expect(Math.abs((((b.steps % 1) + 1.5) % 1) - 0.5)).toBeLessThan(0.01);
    expect(far(a.shot.from, b.shot.from)).toBeLessThan(0.01);
    expect(b.tail).toEqual(a.tail);
    expect(b.lids).toEqual(a.lids);
  });
});
