import { describe, expect, it } from 'vitest';
import {
  air,
  ball,
  due,
  END,
  GIANT,
  HOME,
  over,
  placeOf,
  R,
  SECONDS,
  STONE,
  shot,
  state,
  stones,
  T,
} from './model.mjs';

const every = (from, to, look, step = 1 / 120) => {
  for (let t = from; t < to; t += step) look(t);
};
const far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
/** The eight corners of a stone, and the directions of its edges. */
const axes = (s) => {
  const turn = ([x, y, z]) => {
    [x, y] = [
      x * Math.cos(s.pitch) - y * Math.sin(s.pitch),
      x * Math.sin(s.pitch) + y * Math.cos(s.pitch),
    ];
    [y, z] = [
      y * Math.cos(s.bank) - z * Math.sin(s.bank),
      y * Math.sin(s.bank) + z * Math.cos(s.bank),
    ];
    return [
      x * Math.cos(s.yaw) + z * Math.sin(s.yaw),
      y,
      -x * Math.sin(s.yaw) + z * Math.cos(s.yaw),
    ];
  };
  const dirs = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ].map(turn);
  const down = dirs[1].map((x) => (-x * STONE.thick) / 2);
  return { dirs, mid: [s.x + down[0], s.y + down[1], s.z + down[2]] };
};
const HALF = [STONE.long / 2, STONE.thick / 2, STONE.wide / 2];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** Air between two tilted boxes, along the best direction that separates them. */
function between(a, b) {
  const [p, q] = [axes(a), axes(b)];
  const way = p.mid.map((x, i) => q.mid[i] - x);
  const tries = [...p.dirs, ...q.dirs, ...p.dirs.flatMap((x) => q.dirs.map((y) => cross(x, y)))];
  let best = Number.NEGATIVE_INFINITY;
  for (const d of tries) {
    const l = Math.hypot(...d);
    if (l < 1e-4) continue;
    const reach = [p, q].reduce(
      (s, o) => s + o.dirs.reduce((r, e, i) => r + Math.abs(dot(e, d)) * HALF[i], 0),
      0,
    );
    best = Math.max(best, (Math.abs(dot(way, d)) - reach) / l);
  }
  return best;
}

describe('the bridge that builds itself', () => {
  it('is long enough, and every moment comes after the one before', () => {
    expect(SECONDS).toBeGreaterThanOrEqual(20);
    const all = Object.values(T);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
    expect(all.at(-1)).toBeLessThan(SECONDS);
  });
  it('has a stone under the ball all the way to the last one', () => {
    every(-0.5, T.hops, (t) => {
      const b = ball(t).at;
      const near = Math.min(
        ...stones(t)
          .filter((s) => !s.flying)
          .map((s) => air(s, b)),
      );
      // On the steps the ball is in the air for a moment.
      expect(near, `t ${t}`).toBeLessThan(t > T.stairs - 0.1 ? 0.4 : 0.06);
    });
  });
  it('lets no stone pass through the ball, also when it is tilted', () => {
    every(-0.5, T.land, (t) => {
      for (const s of stones(t))
        expect(
          air(s, ball(t).at),
          `t ${t} stone ${s.id} n ${s.n} to ${s.to} u ${s.u}`,
        ).toBeGreaterThan(s.flying ? -0.005 : -0.02);
    });
  });
  it('lets no stone pass through another one', () => {
    every(
      -0.5,
      T.land,
      (t) => {
        const all = stones(t).filter((s) => !s.gone);
        for (const [i, a] of all.entries())
          for (const b of all.slice(i + 1))
            if (far([a.x, a.y, a.z], [b.x, b.y, b.z]) < 2.5)
              expect(
                between(a, b),
                `t ${t} ${a.n}>${a.to} ${b.n}>${b.to} u ${a.u} ${b.u}`,
              ).toBeGreaterThan(-0.01);
      },
      1 / 60,
    );
  });
  it('has fewer and fewer stones, and in the end none that comes', () => {
    const used = (t) => stones(t).filter((s) => !s.sinks && !s.gone).length;
    expect(used(5)).toBe(8);
    expect(used(T.hops + 0.3)).toBe(1);
    expect(stones(T.tip).some((s) => s.flying)).toBe(false);
    expect(T.tip - due(END)).toBeGreaterThan(1.2);
  });
  it('the ball never jumps, and the camera neither', () => {
    every(
      0,
      T.cloud - 1 / 60,
      (t) => {
        expect(far(ball(t).at, ball(t + 1 / 60).at), `ball at ${t}`).toBeLessThan(0.45);
        const [a, b, c] = [shot(t), shot(t + 1 / 60), shot(t + 2 / 60)];
        // What counts is how suddenly it changes its way.
        const jerk = far(
          a.from.map((x, i) => x + c.from[i]),
          b.from.map((x) => 2 * x),
        );
        expect(jerk, `camera at ${t}`).toBeLessThan(0.06);
      },
      1 / 60,
    );
  });
  it('the camera is never in a stone', () => {
    every(
      0,
      T.land,
      (t) => {
        for (const s of stones(t))
          if (!s.gone)
            expect(air(s, shot(t).from, 0), `t ${t} n ${s.n}>${s.to}`).toBeGreaterThan(1);
      },
      1 / 60,
    );
  });
  it('the ball does not sink into the giant, and the stone is there in time', () => {
    every(T.land, T.save, (t) => {
      const [x, y] = ball(t).at;
      const z = (x - HOME[0]) / GIANT;
      if (z < 0.69)
        expect((y - HOME[1] - state(t).sinks) / GIANT - over(z), `t ${t} z ${z}`).toBeGreaterThan(
          -0.004,
        );
      if (t > T.land + 0.6)
        expect(air(state(t).carried, ball(t).at), `t ${t}`).toBeGreaterThan(-0.01);
    });
    const s = state(T.save + 0.01);
    expect(Math.abs(air(s.carried, s.ball.at))).toBeLessThan(0.02);
  });
  it('ends as it begins', () => {
    const [a, b] = [state(0), state(SECONDS)];
    expect(far(a.ball.at, b.ball.at)).toBeLessThan(1e-6);
    expect(far(a.shot.from, b.shot.from)).toBeLessThan(1e-6);
    expect(a.white + b.white).toBeLessThan(1e-3);
    expect(placeOf(0).y + R).toBeCloseTo(R);
  });
});
