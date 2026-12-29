import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  bobbin,
  CAT,
  camera,
  catY,
  FALL,
  LANDS,
  left,
  onPlanet,
  PLACES,
  PULLS,
  R,
  REWIND,
  SEAT,
  SECONDS,
  SHAPES,
  seat,
  wind,
  YARN,
} from './model.mjs';
import { compose, HITS } from './sound.mjs';

test('the last picture runs into the first one', () => {
  const [a, b] = [camera(SECONDS), camera(0)];
  expect(a.wide).toBeCloseTo(b.wide, 6);
  for (const i of [0, 1, 2]) expect(a.look[i]).toBeCloseTo(b.look[i], 6);
  for (const p of PULLS) expect(left(p.id, SECONDS - 1e-3)).toBe(1);
  expect(catY(SECONDS - 1e-3)).toBeCloseTo(catY(0), 3);
  expect(bobbin(SECONDS - 1e-3)).toBeCloseTo(bobbin(0), 3);
});

test('one thing after the other, and never yarn from nowhere', () => {
  for (let i = 1; i < PULLS.length; i++) expect(PULLS[i].at).toBeGreaterThan(PULLS[i - 1].to);
  for (const p of PULLS) {
    let before = 1;
    for (let t = 0; t < REWIND; t += 1 / 60) {
      expect(left(p.id, t)).toBeLessThanOrEqual(before);
      before = left(p.id, t);
    }
    expect(before).toBe(0);
  }
  for (let t = 0; t < REWIND - 0.02; t += 1 / 60)
    expect(bobbin(t + 1 / 60)).toBeGreaterThanOrEqual(bobbin(t) - 1e-9);
});

test('every thing is one thread: no gap and no knot', () => {
  for (const [id, pieces] of Object.entries(SHAPES))
    for (const s of pieces) {
      const p = wind(s.rows, { ...YARN[id], across: s.across });
      let far = 0;
      for (let i = 3; i < p.at.length; i += 3) {
        const d = Math.hypot(
          p.at[i] - p.at[i - 3],
          p.at[i + 1] - p.at[i - 2],
          p.at[i + 2] - p.at[i - 1],
        );
        expect(Number.isFinite(d)).toBe(true);
        far = Math.max(far, d);
      }
      expect(far).toBeLessThan(id === 'earth' ? 0.7 : 0.6);
    }
});

test('the cat never sinks into the sofa and lands on the ground', () => {
  expect(FALL).toBeGreaterThan(2.4);
  for (let t = 0; t < SECONDS; t += 1 / 120)
    if (t < LANDS || t > REWIND) expect(catY(t)).toBeGreaterThanOrEqual(seat(t) - 0.03);
  expect(catY(0)).toBe(SEAT);
  expect(catY(LANDS)).toBeCloseTo(0, 2);
});

test('the ball of yarn touches neither cat nor sofa nor sheep nor the ground', () => {
  for (let t = 0; t < REWIND; t += 1 / 60) {
    const b = bobbin(t);
    const x = 2.5 + b;
    const z = 3.6 + 1.6 * Math.min(1, Math.max(0, (t - 1.9) / 1.3)) ** 2;
    // The cat: a fat ball around its body.
    const cat = [0.34 * CAT, catY(t) + 1.6, 2.2];
    const y = b - (x * x + z * z) / 2 / R - 0.05;
    expect(Math.hypot(x - cat[0], y - cat[1], z - cat[2])).toBeGreaterThan(b + 1.2);
    const [sx, sz] = PLACES.sheep;
    const { at } = onPlanet(sx, sz);
    expect(Math.hypot(x - at[0], y - at[1] - 2.4, z - at[2])).toBeGreaterThan(b + 1.7);
    // Its lowest point lies on the planet, not in it.
    if (left('earth', t) === 1) expect(Math.hypot(x, y + R, z) - R).toBeGreaterThan(b - 0.12);
  }
});

test('every hit is heard in the picture in which it happens', () => {
  const [l, r] = compose('hits');
  const loud = (from, to) => {
    let s = 0;
    for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++)
      s = Math.max(s, Math.abs(l[i]), Math.abs(r[i]));
    return s;
  };
  for (const at of HITS) {
    expect(loud(at, at + 1.5 / 60)).toBeGreaterThan(0.05);
    expect(loud(at, at + 1.5 / 60)).toBeGreaterThan(1.4 * loud(at - 1 / 60, at));
  }
});
