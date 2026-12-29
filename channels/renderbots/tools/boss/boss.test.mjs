import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  AGES,
  ARM,
  BACK,
  bow,
  by,
  CUP,
  cup,
  DESK,
  EDGE,
  elbow,
  FLOOR,
  HALL,
  mug,
  now,
  paw,
  SECONDS,
  shoulder,
  wrist,
} from './model.mjs';
import { CRASHES, compose, FALL } from './sound.mjs';

test('one age follows the other without a gap, and the film is long enough', () => {
  expect(SECONDS).toBeGreaterThanOrEqual(20);
  expect(AGES[0].from).toBe(0);
  AGES.forEach((x, i) => {
    if (i) expect(x.from).toBe(AGES[i - 1].to);
  });
  expect(AGES.at(-1).to).toBe(SECONDS);
});

test('she pushes the cup, never through it, and it breaks just before the cut', () => {
  for (const x of AGES.filter((a) => a.edge < 90)) {
    for (let t = x.touch; t < x.edge; t += 1 / 120) {
      const c = cup(x, t).p;
      const p = paw(t).at;
      expect(c[0]).toBeLessThanOrEqual(EDGE);
      // Half a paw and half a cup fit between the two middles.
      expect(c[0] - p[0]).toBeGreaterThan(0.18);
      expect(c[0] - p[0]).toBeLessThan(0.24);
    }
    if (x.id === 'moon') continue;
    const left = x.to - (x.edge + FALL);
    expect(left).toBeGreaterThan(0.02);
    expect(left).toBeLessThan(0.12);
    expect(cup(x, x.edge + FALL).p[1]).toBeCloseTo(FLOOR, 6);
  }
});

test('on the moon the cup rises, today the man saves his and brings it back', () => {
  expect(cup(by.moon, by.moon.to).p[1]).toBeGreaterThan(0.5);
  expect(mug(DESK.saved + 0.1).p[0]).toBeLessThan(-0.5);
  mug(BACK.given + 0.01).p.forEach((p, i) => {
    expect(p).toBeCloseTo(CUP[i], 6);
  });
  for (let t = by.today.from; t < SECONDS - 1; t += 1 / 60) {
    if (now(t).id === 'inside' || now(t + 1 / 60).id !== now(t).id) continue;
    const [a, b] = [mug(t).p, mug(t + 1 / 60).p];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(0.12);
  }
});

test('people bow in every age but today, and the machines do it again', () => {
  for (const id of ['cave', 'egypt', 'rome', 'castle', 'moon']) {
    let most = 0;
    for (let t = by[id].from; t < by[id].to; t += 0.02) most = Math.max(most, bow(t));
    expect(most).toBeGreaterThan(0.95);
  }
  let most = 0;
  for (let t = by.inside.from; t < HALL.paper; t += 0.02) most = Math.max(most, bow(t));
  expect(most).toBeGreaterThan(0.95);
});

test('every crash is heard at the moment it is seen', () => {
  const [l, r] = compose('hits');
  for (const [at] of CRASHES) {
    let m = 0;
    for (let i = Math.round(at * RATE); i < Math.round((at + 0.05) * RATE); i++)
      m = Math.max(m, Math.abs(l[i % l.length]) + Math.abs(r[i % l.length]));
    expect(m).toBeGreaterThan(0.3);
  }
}, 60000);

test('his sleeves go over the desk, not through it', () => {
  const hands = [];
  for (let t = by.today.from; t < SECONDS; t += 1 / 30) {
    const [x, y, z] = mug(t).p;
    if (mug(t).held) hands.push([[x - 0.02, y + 0.31, z + 0.27], 1]);
  }
  for (const k of [-1, 1]) hands.push([[-1.78 + k * 0.3, 0.25, 0.52], k]);
  expect(hands.length).toBeGreaterThan(20);
  for (const [hand, k] of hands) {
    const way = [shoulder(k), elbow(hand, k), wrist(hand)];
    for (let i = 0; i < 2; i++)
      for (let u = 0; u <= 1; u += 0.02) {
        const [, y, z] = way[i].map((p, j) => p + (way[i + 1][j] - p) * u);
        // Above the plate, or clear in front of its edge.
        expect(y > ARM.r * 1.13 || z > ARM.front + ARM.r * 1.13).toBe(true);
      }
  }
});
