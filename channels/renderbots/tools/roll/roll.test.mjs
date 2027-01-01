import { Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  air,
  BRINK,
  ball,
  DEEP,
  due,
  END,
  finale,
  GIANT,
  HOME,
  LATE,
  LAYS,
  NOSE,
  over,
  placeOf,
  R,
  rollOf,
  SECONDS,
  SHOWN,
  STONE,
  shot,
  sinks,
  state,
  stones,
  T,
  THROW,
  tail,
  thrown,
  twitch,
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
    expect(SECONDS).toBeGreaterThanOrEqual(20.2);
    expect(SECONDS).toBeLessThanOrEqual(23);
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
      expect(near, `t ${t}`).toBeLessThan(t > T.stairs - 0.1 ? 0.4 : 0.07);
    });
  });
  it('lets the ball hang over the edge before the late stone slips under it', () => {
    const last = placeOf(LATE - 1);
    const over = (t) => {
      const [x, , z] = ball(t).at;
      return Math.hypot(x - last.x, z - last.z) - STONE.long / 2;
    };
    expect(over(due(LATE))).toBeGreaterThan(0.4);
    expect(over(BRINK)).toBeGreaterThan(0.25);
    expect(ball(due(LATE)).at[1]).toBeLessThan(ball(BRINK - 0.4).at[1] - 0.06);
  });
  it('lets no stone pass through the ball, also when it is tilted', () => {
    every(-0.5, T.land, (t) => {
      const b = ball(t).at;
      for (const s of stones(t))
        expect(air(s, b), `t ${t} stone ${s.id} n ${s.n} to ${s.to} u ${s.u}`).toBeGreaterThan(
          s.flying ? -0.005 : -0.02,
        );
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
    expect(used(0.5)).toBe(10);
    expect(used(T.hops + 0.3)).toBe(1);
    expect(stones(T.tip).some((s) => s.flying)).toBe(false);
    expect(T.tip - due(END)).toBeGreaterThan(1);
  });
  it('the ball never jumps, and the camera neither', () => {
    let [a, b] = [shot(0), shot(1 / 60)];
    every(
      0,
      T.cut - 1 / 60,
      (t) => {
        expect(far(ball(t).at, ball(t + 1 / 60).at), `ball at ${t}`).toBeLessThan(0.45);
        const c = shot(t + 2 / 60);
        // What counts is how suddenly it changes its way.
        const jerk = far(
          a.from.map((x, i) => x + c.from[i]),
          b.from.map((x) => 2 * x),
        );
        expect(jerk, `camera at ${t}`).toBeLessThan(0.06);
        [a, b] = [b, c];
      },
      1 / 60,
    );
  });
  it('the camera is never in a stone', () => {
    every(
      0,
      T.land,
      (t) => {
        const { from } = shot(t);
        for (const s of stones(t))
          if (!s.gone) expect(air(s, from, 0), `t ${t} n ${s.n}>${s.to}`).toBeGreaterThan(1);
      },
      1 / 30,
    );
  });
  it('the ball does not sink into the giant, and the stone is there in time', () => {
    every(T.land, T.boop, (t) => {
      const [x, y] = ball(t).at;
      const z = (x - HOME[0]) / GIANT;

      expect((y - HOME[1] - state(t).sinks) / GIANT - over(z), `t ${t} z ${z}`).toBeGreaterThan(
        -0.004,
      );
    });
  });
  it('the ball lies in her fur all the way, and the stones float well above the grass', () => {
    const lies = (t, lift = 0) => {
      const [x, y] = ball(t).at;
      const air = y + lift - HOME[1] - state(t).sinks - over((x - HOME[0]) / GIANT) * GIANT + DEEP;
      return Math.abs(air - DEEP) < 0.05 && air < 0.1;
    };
    every(T.land + 1.07, T.boop, (t) => expect(lies(t), `t ${t}`).toBe(true), 1 / 30);
    // Would the test find a ball that floats as it did in the last version?
    expect(lies(T.nose, 0.15)).toBe(false);
    every(T.land + 0.01, THROW, (t) => {
      for (const s of finale(t)) expect(s.y - STONE.thick - HOME[1]).toBeGreaterThan(1);
    });
  });
  it('the ball touches her nose from above and hops over it, and is never in it', () => {
    const gap = (t, [x, y] = ball(t).at) => {
      const n = twitch(t).nose;
      const from = [
        x - HOME[0] - NOSE.at[0] * GIANT - n[0],
        y - HOME[1] - sinks(t) - NOSE.at[1] * GIANT - n[1],
      ];
      return Math.hypot(...from) - R - NOSE.r * (1 + n[3]);
    };
    every(T.nose, T.save, (t) => expect(gap(t), `t ${t}`).toBeGreaterThan(0), 1 / 240);
    expect(gap(T.boop)).toBeLessThan(0.02);
    // A round hop, a good third of the ball high.
    let top = 0;
    every(T.boop, T.save, (t) => {
      top = Math.max(top, ball(t).at[1] - ball(T.boop).at[1]);
    });
    expect(top).toBeGreaterThan(0.33 * 2 * R);
    expect(top).toBeLessThan(R);
    // Without the hop it went through her nose: would the test find that?
    const e = 0.28;
    const old = [
      HOME[0] + 0.66 * GIANT + 3 * e,
      HOME[1] + over(0.66) * GIANT - 6.5 * e - 7 * e * e,
    ];
    expect(gap(T.save - 0.1, old)).toBeLessThan(-0.3);
    expect(far(twitch(T.save).nose, [0, 0, 0, 0])).toBeLessThan(0.02);
  });
  it('shows the white tip under the stones that she brings, and nothing when none comes', () => {
    for (const n of [SHOWN, LATE, END])
      for (const t of [due(n) - 0.1, due(n)]) {
        const q = stones(t).find((s) => (s.to ?? s.n) === n);
        const tip = tail(t).at(-1);
        expect(far(tip, [q.x, q.y, q.z]), `n ${n} t ${t}`).toBeLessThan(STONE.thick + 0.02);
      }
    every(T.wait + 0.5, T.land, (t) => expect(tail(t)).toBe(null));
  });
  it('she lifts the last stone past the ball to the camera, with her tail under it', () => {
    every(THROW, T.cut, (t) => {
      const w = thrown(t);
      const y = new Vector3(...w.f).negate();
      const z = new Vector3(...w.up);
      const q = new Quaternion()
        .slerp(
          new Quaternion().setFromRotationMatrix(
            new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z),
          ),
          w.turn,
        )
        .invert();
      const c = new Vector3(...ball(t).at).sub(new Vector3(...w.at)).applyQuaternion(q);
      const near = { x: 0, y: 0, z: 0, yaw: 0, bank: 0, pitch: 0 };
      expect(air(near, c.toArray()), `t ${t}`).toBeGreaterThan(0.05);
      if (t < THROW + 0.56)
        expect(far(tail(t).at(-1), w.at), `tail ${t}`).toBeLessThan(STONE.thick + 0.62);
    });
  });
  it('she lays the path in time, stone by stone, and none touches another or the ball', () => {
    for (const [i, at] of LAYS.entries()) expect(finale(at + 1e-3)[i].place).toBe(true);
    // Two beats of the first seconds.
    expect(LAYS[1] - LAYS[0]).toBeCloseTo(2 * (due(4) - due(3)));
    expect(LAYS[2]).toBeLessThan(T.save);
    every(T.land + 0.01, SECONDS, (t) => {
      const all = finale(t);
      for (const [i, a] of all.entries()) {
        expect(air(a, ball(t).at), `t ${t} stone ${i} u ${a.u}`).toBeGreaterThan(-0.025);
        for (const b of all.slice(i + 1))
          expect(between(a, b), `t ${t} ${a.id} ${b.id} u ${a.u} ${b.u}`).toBeGreaterThan(-0.01);
      }
      if (t > T.save)
        expect(Math.min(...all.map((a) => air(a, ball(t).at))), `under t ${t}`).toBeLessThan(0.06);
    });
  });
  it('is at the cut what it is at the beginning: ball, stone, camera, and how far it is turned', () => {
    const [a, b] = [T.cut - 1e-6, T.cut - SECONDS];
    const [p, q] = [ball(a).at, ball(b).at];
    const rel = (x, o) => x.map((c, i) => c - o[i]);
    expect(far(rel(shot(a).from, p), rel(shot(b).from, q))).toBeLessThan(0.02);
    expect(far(rel(shot(a).look, p), rel(shot(b).look, q))).toBeLessThan(0.02);
    const own = (s, o) => rel([s.x, s.y, s.z], o);
    const first = stones(b).find((s) => s.n === 0);
    expect(far(own(finale(a)[2], p), own(first, q))).toBeLessThan(0.02);
    expect(Math.cos(rollOf(a) - rollOf(b))).toBeGreaterThan(0.9999);
    // The stone that hides the cut covers the whole picture: it is centred, turned to the camera, and near enough.
    const w = thrown(T.cut);
    const d = far(w.at, shot(b).from);
    expect(w.turn).toBe(1);
    // It is never at rest before the cut, and not suddenly fast behind it.
    const way = (t) =>
      far(rel(thrown(t).at, shot(t).from), rel(thrown(t - 1 / 60).at, shot(t - 1 / 60).from));
    every(T.cut - 0.3, T.cut, (t) => expect(way(t), `t ${t}`).toBeGreaterThan(0.05), 1 / 60);
    const high = 2 * d * Math.tan((shot(b).fov * Math.PI) / 360);
    expect(STONE.wide).toBeGreaterThan(high * 1.2);
    expect(STONE.long).toBeGreaterThan(high * (9 / 16) * 1.2);
  });
  it('ends as it begins', () => {
    const [a, b] = [state(0), state(SECONDS)];
    expect(far(a.ball.at, b.ball.at)).toBeLessThan(1e-6);
    expect(far(a.shot.from, b.shot.from)).toBeLessThan(1e-6);
    expect([a.thrown, b.thrown]).toEqual([null, null]);
    expect(placeOf(0).y + R).toBeCloseTo(R);
  });
});
