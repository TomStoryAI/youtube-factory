import { describe, expect, it } from 'vitest';
import { paws, ROPE, ran, SECONDS, STAND, state, T } from './model.mjs';

const every = (step, look) => {
  for (let t = 0; t < SECONDS; t += step) look(t);
};
const far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

describe('the giant who hangs by a tail', () => {
  it('is long enough, and every moment comes after the one before', () => {
    expect(SECONDS).toBeGreaterThanOrEqual(20);
    const all = Object.values(T);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
    expect(all.at(-1)).toBeLessThan(SECONDS);
  });
  it('never jumps from one picture to the next, and the camera neither', () => {
    every(1 / 60, (t) => {
      const [a, b] = [state(t), state(t + 1 / 60)];
      expect(far(a.grip, b.grip), `paws at ${t}`).toBeLessThan(0.02);
      expect(Math.abs(a.moon.y - b.moon.y), `moon at ${t}`).toBeLessThan(0.02);
      expect(far(a.shot.from, b.shot.from) / b.shot.S, `camera at ${t}`).toBeLessThan(0.45);
    });
  });
  it('holds the tail all the time, except while the moon leaves', () => {
    every(0.05, (t) => {
      const { lip, grip } = state(t);
      expect(far(lip, grip)).toBeCloseTo(ROPE + ran(t), 5);
      if (t < T.rise || t > T.catch + 0.13) expect(ran(t)).toBeCloseTo(0, 5);
    });
    expect(ran(T.catch - 0.25)).toBeGreaterThan(0.08);
  });
  it('stands on the street only when both feet are down, and leaves it again', () => {
    expect(paws(T.land)).toBe(STAND);
    expect(paws(T.catch - 0.25)).toBe(STAND);
    every(0.05, (t) => expect(paws(t)).toBeGreaterThanOrEqual(STAND));
  });
  it('ends as it begins', () => {
    const [a, b] = [state(0), state(SECONDS)];
    expect(far(a.grip, b.grip)).toBeLessThan(1e-6);
    expect(far(a.shot.from, b.shot.from)).toBeLessThan(1e-3);
    for (const k of ['x', 'y', 'tilt']) expect(a.moon[k]).toBeCloseTo(b.moon[k], 5);
    for (const i of [0, 1, 2]) expect(a.giant.head[i]).toBeCloseTo(b.giant.head[i], 3);
  });
});
