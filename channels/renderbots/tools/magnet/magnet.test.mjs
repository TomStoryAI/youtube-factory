import { Euler, Matrix3, Matrix4, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  BUTTON,
  by,
  CLUNK,
  CUCUMBER,
  camera,
  carried,
  cucumber,
  FACE,
  flown,
  HITS,
  MAGNET,
  POLE,
  PRESSES,
  SECONDS,
  spot,
  THINGS,
} from './model.mjs';
import { compose } from './sound.mjs';

/** A box: middle, half sizes, turn. */
const box = (at, half, turn = [0, 0, 0]) => {
  const m = new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...turn)));
  const axes = [0, 1, 2].map((i) => new Vector3().setFromMatrix3Column(m, i));
  return { at: new Vector3(...at), half, axes };
};
/** How deep two boxes are in each other; 0 or less: there is air between them. */
function depth(a, b) {
  const way = b.at.clone().sub(a.at);
  const axes = [...a.axes, ...b.axes];
  for (const p of a.axes)
    for (const q of b.axes) {
      const c = p.clone().cross(q);
      if (c.length() > 1e-4) axes.push(c.normalize());
    }
  const reach = (x, n) => x.axes.reduce((s, e, i) => s + Math.abs(e.dot(n)) * x.half[i], 0);
  return Math.min(...axes.map((n) => reach(a, n) + reach(b, n) - Math.abs(way.dot(n))));
}
/** A thing as boxes. The bow gets wider towards the back, the pan has a handle. */
function boxes(x, t) {
  const p = spot(x, t);
  if (x.id !== 'ship') return [box(p, x.half, x.turn)];
  const back = (z) => new Vector3(0, 0, -z).applyEuler(new Euler(...x.turn)).add(new Vector3(...p));
  return [
    [0.5, 0.5, 0.45],
    [1.6, 1, 0.65],
    [5, 1.6, 2.7],
  ].map(([z, w, d]) => box(back(z).toArray(), [w, 1.7, d], x.turn));
}
const [mx, my, mz] = MAGNET;
const HORSESHOE = [
  ...[-1, 1].map((k) =>
    box([mx + k * POLE.at, my + POLE.tall / 2, mz], [POLE.wide / 2, POLE.tall / 2, POLE.deep / 2]),
  ),
  box([mx, my + POLE.tall + 0.35, mz], [0.6, 0.35, POLE.deep / 2]),
];
const cat = (t) => {
  const [x, y, z] = carried(t);
  return box([-0.34 + x, 1.1 + y, -0.92 + z], [0.52, 1.1, 0.42]);
};
const big = THINGS.filter((x) => x.id !== 'clip');

test('nothing flies through anything else, at any moment', () => {
  const worst = [];
  for (let t = 0; t < CLUNK; t += 1 / 30) {
    const here = big.filter((x) => t >= x.at);
    const all = here.map((x) => [x.id, boxes(x, t)]);
    all.push(['magnet', HORSESHOE], ['cat', [cat(t)]]);
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        for (const a of all[i][1])
          for (const b of all[j][1]) {
            const d = depth(a, b);
            if (d > 0.09)
              worst.push(`${all[i][0]} in ${all[j][0]} at ${t.toFixed(2)}: ${d.toFixed(2)}`);
          }
  }
  expect(worst.slice(0, 12)).toEqual([]);
});

test('one press after the other, and everything arrives before the next one', () => {
  for (let i = 1; i < PRESSES.length; i++)
    expect(PRESSES[i] - PRESSES[i - 1]).toBeGreaterThan(1.55);
  for (const x of big) {
    const before = PRESSES.filter((p) => p <= x.at).at(-1);
    expect(x.at - before).toBeGreaterThan(0.05);
    const next = PRESSES.find((p) => p > x.at);
    expect(x.at + x.long).toBeLessThan(next);
    expect(flown(x, x.at + x.long)).toBeCloseTo(1, 6);
  }
});

test('the cucumber falls onto the button, the camera ends in front of the magnet', () => {
  const { p } = cucumber(CUCUMBER.hit);
  expect(Math.hypot(p[0] - BUTTON[0], p[2] - BUTTON[2])).toBeLessThan(0.02);
  expect(CUCUMBER.hit).toBe(PRESSES.at(-1));
  for (const [i, x] of camera(CLUNK).from.entries()) expect(x).toBeCloseTo(FACE[i], 6);
  expect(SECONDS).toBeGreaterThanOrEqual(20);
});

test('every blow is heard at the moment it is seen', () => {
  const [l, r] = compose('hits');
  const loud = (a, b) => {
    let m = 0;
    for (let i = Math.round(a * RATE); i < Math.round(b * RATE); i++)
      m = Math.max(m, Math.abs(l[i]) + Math.abs(r[i]));
    return m;
  };
  for (const [at, hard, id] of HITS) {
    if (at < 0 || id === 'clip') continue;
    expect(loud(at, at + 0.05), id).toBeGreaterThan(hard > 0.5 ? 0.6 : 0.15);
  }
  expect(by.ship.at).toBeGreaterThan(by.taxi.at);
}, 60000);
