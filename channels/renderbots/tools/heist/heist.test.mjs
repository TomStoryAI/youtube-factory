import { describe, expect, it } from 'vitest';
import {
  BOARD,
  COUNTER,
  CRATE,
  FORK,
  FREEZE,
  GUARD,
  HERO,
  MICE,
  PAT,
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
    for (const t of [FREEZE + 0.3, T.cow - 0.1, FORK.knock[0], STALL.awake, STALL.gone, PAT.tap[1]])
      expect(state(t).speed).toBeLessThan(0.01);
  });
  it('has its first result within 1.9 s, and the next danger still looks at him', () => {
    expect(state(0.4).lids[1]).toBeLessThan(0.65);
    expect(state(1).hero.flat).toBeGreaterThan(0.9);
    expect(state(T.cow - 0.01).hero.flat).toBeGreaterThan(0.9);
    expect(state(T.cow - 0.01).lids[1]).toBeLessThan(0.3);
    expect(T.cow).toBeLessThanOrEqual(1.9);
  });
  it('keeps the tail behind her while she turns to the left, never over or beside her face', () => {
    every(1 / 60, (t) => {
      if (t < FORK.turn + 0.25 || t >= T.stall) return;
      const s = state(t);
      // The camera looks along the road, so this is how far to the right something is in the picture.
      const right = ([x, , z]) => x * Math.cos(s.turn) + z * Math.sin(s.turn);
      const nose = right([0, 0, 0.6]);
      for (const p of s.tail) {
        expect(p[2], `in front of her shoulders at ${t}`).toBeLessThan(0);
        if (p[1] > 0.36) expect(right(p), `up beside her face at ${t}`).toBeGreaterThan(nose + 0.6);
        if (t > FORK.off + 0.15) expect(right(p), `before her nose at ${t}`).toBeGreaterThan(nose);
      }
    });
  });
  it('has the fish in the crate before the tail takes it', () => {
    const [a, b] = [state(STALL.take - 0.001), state(STALL.take)].map((s) => s.fish.at);
    expect(Math.hypot(...a.map((x, i) => x - b[i]))).toBeLessThan(0.01);
    expect(state(T.stall).fish).not.toBeNull();
  });
  it('keeps her eyes shut while she steers, and both open at the stall', () => {
    every(0.05, (t) => {
      if (t > T.cow && t < STALL.awake) expect(state(t).lids, `at ${t}`).toEqual([1, 1]);
    });
    for (const lid of state(STALL.awake + 0.4).lids) expect(lid).toBeLessThan(0.1);
  });
  it('runs to the right until she taps, knocks twice at the board, and there they go to the left', () => {
    const [from, to] = [state(T.fork), state(FORK.tap + 0.15)];
    expect(to.x - from.x).toBeGreaterThan(1);
    for (const at of FORK.knock) {
      const s = state(at);
      const [x, y, z] = s.tip;
      const tip = [
        s.x + x * Math.cos(s.turn) + z * Math.sin(s.turn) - POST.x,
        y,
        s.z - x * Math.sin(s.turn) + z * Math.cos(s.turn) - POST.z,
      ];
      // The soft tip is pressed against the front of the board, on its empty end.
      expect(far(tip, [...BOARD.knock, BOARD.front + 0.07]), `knock at ${at}`).toBeLessThan(0.03);
      expect(Math.abs(state(at + 0.06).wobble)).toBeGreaterThan(0.04);
    }
    expect(Math.abs(state(FORK.heads + 0.3).wobble)).toBeLessThan(0.02);
    expect(state(FORK.turn - 0.05).heads).toBeGreaterThan(0.9);
    const end = state(T.stall - 0.05);
    expect(end.turn).toBeLessThan(-0.9);
    expect(end.x).toBeLessThan(to.x - 1.1);
  });
  it('runs into nothing', () => {
    // One list and one look at it: a hundred thousand single expectations are slow.
    const hits = [];
    every(0.05, (t) => {
      const s = state(t);
      for (const m of MICE) {
        const [x, z] = place(m, s);
        if (!(Math.hypot(x - POST.x, z - POST.z) > 0.07 + 0.11)) hits.push(`post at ${t}`);
        if (!(Math.hypot(x - GUARD.x, z - GUARD.z) > 0.34 + 0.11)) hits.push(`drum at ${t}`);
        if (t < T.stall || t >= T.again) continue;
        if (!(z > 110 + COUNTER + 0.15)) hits.push(`counter at ${t}`);
        if (!(x > CRATE.x[1] + 0.06 || z < 110 + CRATE.z[0] - 0.1)) hits.push(`crate at ${t}`);
      }
    });
    expect(hits).toEqual([]);
  });
  it('carries her from one side to the other past the cow and over the crossing', () => {
    for (const [from, to] of [
      [T.cow, T.road],
      [T.road, T.fork],
    ]) {
      const [a, b] = [state(from + 0.001), state(to - 0.01)];
      expect(b.z - a.z).toBeGreaterThan(2.5);
      expect(far(a.shot.from, b.shot.from)).toBeLessThan(0.01);
    }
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
