import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { EXTRA, faults, THINGS } from '../arena/egg.mjs';
import { RATE } from '../race/sound.mjs';
import {
  AIS,
  BARE,
  DROP,
  EDGE,
  END,
  EPISODE,
  FPS,
  LABEL,
  lossOf,
  noises,
  PUSH,
  ROUNDS,
  SECONDS,
  STANDS,
  sceneAt,
  TIDY,
  touchOf,
} from './model.mjs';
import { compose } from './sound.mjs';

/** What bake.mjs recorded; only there after a build, because one recording takes a minute. */
const show = join('build', 'race', 'egg', 'show.json');
const there = existsSync(show);
const { tests } = there ? JSON.parse(readFileSync(show, 'utf8')) : {};
const results = JSON.parse(readFileSync(join(EPISODE, 'work', 'results.json'), 'utf8'));
test('the film shows the best try of each AI, played by the rules', () => {
  for (const { id } of AIS) {
    const own = results.filter((r) => r.file.startsWith(id));
    expect(own).toHaveLength(3);
    const best = own.find((r) => r.best);
    expect(best.held).toBe(Math.max(...own.map((r) => r.held)));
    expect(faults(best.bricks)).toEqual([]);
    // The film shows exactly this design and this result.
    if (!there) continue;
    expect(tests[id].bricks).toEqual(best.bricks);
    expect(tests[id].held).toBe(best.held);
    expect(lossOf(tests[id])).toBe(best.held);
  }
});

test('things have the weight the test gave them, and every round is on screen in its order', () => {
  expect(ROUNDS.map((r) => r.name)).toEqual([...THINGS, EXTRA].map(([n]) => n));
  for (const [name, , , kg] of THINGS) expect(LABEL[name][1]).toBe(`${kg} kg`);
  expect(LABEL.taxi[1]).toBe('1,500 kg');
  expect(SECONDS).toBeGreaterThanOrEqual(20);
});

describe.skipIf(!there)('the recording', () => {
  test('every landing is seen in real time, with a moment to look at it', () => {
    for (const now of ROUNDS)
      for (const [column, { id }] of AIS.entries()) {
        const r = tests[id].rounds.find((q) => q.name === now.name);
        if (!r) continue;
        const n = noises(tests).find(
          (q) => q.first && q.name === now.name && q.column === column && q.at > BARE.to,
        );
        expect(now.to - TIDY - n.at).toBeGreaterThan(0.1);
        // The picture at this moment is the one in which the test recorded the blow.
        expect(sceneAt(tests, n.at, column).f).toBeCloseTo(touchOf(tests[id], r), 6);
      }
    for (const n of noises(tests).filter((q) => q.lost)) expect(n.at).toBeGreaterThan(0);
  });

  test('nothing passes through anything: bricks, egg, things and shelf', () => {
    const size = Object.fromEntries([...THINGS, EXTRA].map(([n, , s]) => [n, s]));
    const corners = ([x, , z, qx, qy, qz, qw], w, h) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => {
        const [px, pz] = [(a * w) / 2, (b * h) / 2];
        // Turned by the quaternion, seen from the front.
        const c = [
          (1 - 2 * (qy * qy + qz * qz)) * px + 2 * (qx * qz + qw * qy) * pz,
          2 * (qx * qz - qw * qy) * px + (1 - 2 * (qx * qx + qy * qy)) * pz,
        ];
        return [x + c[0], z + c[1]];
      });
    /** How deep two boxes are in each other: 0 or less is apart. */
    const depth = (a, b) => {
      let least = 1e9;
      for (const box of [a, b])
        for (const i of [0, 1]) {
          const [dx, dz] = [box[i + 1][0] - box[i][0], box[i + 1][1] - box[i][1]];
          const long = Math.hypot(dx, dz);
          const on = (q) => q.map(([x, z]) => (x * -dz + z * dx) / long);
          const [p, r] = [on(a), on(b)];
          least = Math.min(least, Math.max(...p) - Math.min(...r), Math.max(...r) - Math.min(...p));
        }
      return least;
    };
    for (const { id } of AIS) {
      const { bricks, pictures, rounds } = tests[id];
      for (const r of rounds) {
        // One unit is 10 cm. Only a falling piano may press things together for a moment.
        const near = r.name === 'taxi' || r.name === 'piano' ? 0.16 : 0.06;
        for (let f = r.from; f < r.to; f += 3) {
          const now = pictures[f];
          const solid = bricks.map(([, , how], k) =>
            corners(now.bodies[k + 1], how === 'up' ? 1 : 2, how === 'up' ? 2 : 1),
          );
          // What lies beside the table or turned out of the plane is not looked at.
          const flat = now.bodies.slice(1).map((b) => Math.abs(b[1]) < 0.3 && Math.abs(b[3]) < 0.1);
          for (let i = 0; i < solid.length; i++)
            for (let j = i + 1; j < solid.length; j++)
              if (flat[i] && flat[j]) expect(depth(solid[i], solid[j])).toBeLessThan(near);
          if (
            now.thing &&
            ['tv', 'anvil', 'washer', 'piano', 'taxi'].includes(r.name) &&
            Math.abs(now.thing[3]) < 0.1
          ) {
            const [w, h] = size[r.name];
            const box = corners(now.thing, w, h);
            for (const [i, s] of solid.entries())
              if (flat[i]) expect(depth(box, s)).toBeLessThan(near);
          }
        }
      }
    }
    // It falls in front of the shelf, and stands on it only just behind the edge.
    for (const [, , [, , deep]] of [...THINGS, EXTRA]) expect(deep / 2).toBeLessThan(-EDGE);
    expect(STANDS).toBeLessThan(EDGE);
  });

  test('the taxi and both towers never pass through each other or the tables', () => {
    const box = ([x, y, z, a, b, c, w], [W, H, D], dx = 0) => ({
      at: [x + dx, y, z],
      half: [W / 2, D / 2, H / 2],
      axes: [
        [1 - 2 * (b * b + c * c), 2 * (a * b + c * w), 2 * (a * c - b * w)],
        [2 * (a * b - c * w), 1 - 2 * (a * a + c * c), 2 * (b * c + a * w)],
        [2 * (a * c + b * w), 2 * (b * c - a * w), 1 - 2 * (a * a + b * b)],
      ],
    });
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const cross = (p, q) => [
      p[1] * q[2] - p[2] * q[1],
      p[2] * q[0] - p[0] * q[2],
      p[0] * q[1] - p[1] * q[0],
    ];
    /** How deep two boxes are in each other, in all three dimensions. */
    const inside = (p, q) => {
      const way = p.at.map((v, i) => q.at[i] - v);
      const axes = [...p.axes, ...q.axes];
      for (const u of p.axes)
        for (const o of q.axes) {
          const n = cross(u, o);
          const long = Math.hypot(...n);
          if (long > 1e-3) axes.push(n.map((e) => e / long));
        }
      let least = 1e9;
      for (const n of axes) {
        const reach = [p, q].reduce(
          (sum, b) => sum + b.half.reduce((s, h, i) => s + h * Math.abs(dot(n, b.axes[i])), 0),
          0,
        );
        least = Math.min(least, reach - Math.abs(dot(n, way)));
      }
      return least;
    };
    const [left, right] = AIS.map(({ id }) => tests[id]);
    const gap = AIS[0].x - AIS[1].x;
    const size = (how) => (how === 'up' ? [1, 2, 2] : [2, 1, 2]);
    const from = right.rounds.at(-1).from;
    const tables = [0, gap].map((x) => box([x, 0, -0.2, 0, 0, 0, 1], [6, 0.4, 3]));
    for (let k = 0; k < left.wreck.to - left.wreck.from; k += 2) {
      const [a, b] = [right.pictures[from + k], left.pictures[left.wreck.from + k]];
      const all = [
        box(a.thing, EXTRA[2]),
        ...right.bricks.map(([, , how], i) => box(a.bodies[i + 1], size(how))),
        ...left.bricks.map(([, , how], i) => box(b.bodies[i + 1], size(how), gap)),
        ...tables,
      ];
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) expect(inside(all[i], all[j])).toBeLessThan(0.18);
    }
  });

  test('the end is the beginning', () => {
    const [a, b] = [0, 1].map((c) => sceneAt(tests, SECONDS - 1e-6, c).f - sceneAt(tests, 0, c).f);
    expect(a).toBeCloseTo(0, 3);
    expect(b).toBeCloseTo(0, 3);
    expect(sceneAt(tests, 0, 0).name).toBe('melon');
    expect(BARE.at + PUSH).toBeLessThan(0);
    expect(DROP.y).toBe(15);
    expect(END).toBeLessThan(SECONDS - 1);
  });

  test('every landing and every broken egg is heard in its own picture', () => {
    const [left, right] = compose(tests, 'hits');
    const loud = (from, to) => {
      let s = 0;
      for (let i = Math.max(0, Math.round(from * RATE)); i < Math.round(to * RATE); i++)
        s = Math.max(s, Math.abs(left[i]) + Math.abs(right[i]));
      return s;
    };
    for (const n of noises(tests).filter((q) => q.first || q.lost))
      expect(loud(n.at, n.at + 1 / FPS)).toBeGreaterThan(0.12);
    // And nothing is heard before the first thing lands.
    const first = noises(tests).find((q) => q.first && q.at > BARE.to);
    expect(loud(BARE.to + 1, first.at - 1 / FPS)).toBeLessThan(0.03);
  });
});
