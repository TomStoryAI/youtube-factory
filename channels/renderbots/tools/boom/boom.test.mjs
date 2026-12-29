import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  BURSTS,
  bigger,
  CABINS,
  clock,
  flown,
  LENGTH,
  label,
  look,
  real,
  SECONDS,
  SPARKLE,
  STEP,
  shell,
  tip,
  town,
  trees,
  WORLD,
  width,
} from './model.mjs';
import { BANGS, compose } from './sound.mjs';

test('the last picture of the bigger world is the first picture of ours', () => {
  const [a, b] = [bigger(SECONDS), { w: width(0), look: look(0) }];
  expect(a.w).toBeCloseTo(b.w, 9);
  for (const i of [0, 1]) expect(a.look[i]).toBeCloseTo(b.look[i], 4);
  expect(label(SECONDS - 0.01)).toBe(label(0));
});

test('every firework is ten times as big as the one before, and that is what is written there', () => {
  const metres = (name) => {
    const [n, ...unit] = name.replace(',', '').split(' ');
    return (
      Number(n) * { CM: 0.01, M: 1, KM: 1e3, 'MILLION KM': 1e9, 'BILLION KM': 1e12 }[unit.join(' ')]
    );
  };
  for (const b of BURSTS) {
    expect(metres(b.name) / b.size).toBeCloseTo(1, 6);
    if (b.k) expect(b.size / BURSTS[b.k - 1].size).toBeCloseTo(10, 6);
    if (b.k > 1) expect(b.at - BURSTS[b.k - 1].at).toBeCloseTo(STEP, 6);
  }
  // The last one is the sparkler of the bigger world.
  expect(BURSTS.at(-1).size / WORLD).toBeCloseTo(SPARKLE, 6);
});

test('every firework fits into the picture when it is open', () => {
  for (const b of BANGS) {
    const t = BURSTS[b.k].at + 0.36;
    const wide = Math.max(...shell(b.k).stars.map((s) => Math.abs(s.dir[0]))) * flown(0.36);
    const out = Math.abs(b.mid[0] - look(t)[0]) + (wide * b.size) / 2;
    expect(out / width(t)).toBeLessThan(0.5);
    expect(out / width(t)).toBeGreaterThan(0.3);
  }
});

test('the spark is in the first picture', () => {
  const [x, y] = look(0);
  expect(Math.abs(tip[0] - x) + SPARKLE / 2).toBeLessThan(width(0) / 2);
  expect(tip[1] - y + SPARKLE / 2).toBeLessThan((width(0) * 16) / 9 / 2 - 0.25);
});

test('the camera never flies through a house or a tree', () => {
  const things = [
    ...town().map(([x, z, w, d, h]) => [x, z, Math.hypot(w, d) / 2, h]),
    ...trees().map(([x, z, h]) => [x, z, 0.35 * h, h]),
    ...CABINS.map(([x, z]) => [x, z, 6, 10]),
  ];
  for (let t = 0; t < 8; t += 1 / 60) {
    const w = width(t);
    const [x, y] = look(t);
    const [cx, cy, cz] = [x, y - 0.12 * w, 2.35 * w];
    // The near end of the picture is a little in front of the camera.
    for (const [px, pz, r, h] of things)
      if (Math.hypot(px - cx, pz - cz) < r + 0.05 * w) expect(cy).toBeGreaterThan(h);
  }
});

test('nothing in the village stands in something else', () => {
  const houses = CABINS.map(([x, z]) => [x, z, 6]);
  const pines = trees().map(([x, z, h]) => [x, z, 0.35 * h]);
  const blocks = town();
  // Without things to compare the test would say nothing.
  expect(houses.length * pines.length * blocks.length).toBeGreaterThan(0);
  const hits = [];
  houses.forEach(([x, z, r], i) => {
    for (const [px, pz, pr] of houses.slice(0, i))
      if (Math.hypot(x - px, z - pz) <= r + pr) hits.push(['house in house', x, z, px, pz]);
    for (const [px, pz, pr] of pines)
      if (Math.hypot(x - px, z - pz) <= r + pr * 0.6) hits.push(['tree in house', x, z, px, pz]);
  });
  for (const [x, z, w, d] of blocks)
    for (const [px, pz, r] of [...houses, ...pines]) {
      const dx = Math.max(0, Math.abs(px - x) - w / 2);
      const dz = Math.max(0, Math.abs(pz - z) - d / 2);
      if (Math.hypot(dx, dz) <= r * 0.9) hits.push(['in a block', x, z, px, pz]);
    }
  expect(hits).toEqual([]);
});

test('the flight hurries in the middle and nowhere else', () => {
  expect(clock(0)).toBe(0);
  expect(clock(LENGTH)).toBeCloseTo(SECONDS, 9);
  const speed = (t) => (clock(t + 1e-4) - clock(t - 1e-4)) / 2e-4;
  expect(speed(0)).toBeCloseTo(1, 3);
  expect(speed(LENGTH)).toBeCloseTo(1, 3);
  expect(speed(LENGTH / 2)).toBeGreaterThan(1.02);
  for (const t of [-1, 0, 4.4, 9, 13.5, SECONDS]) expect(clock(real(t))).toBeCloseTo(t, 6);
});

test('every bang is heard in the picture in which it happens', () => {
  const [left] = compose('hits');
  const loud = (from, to) => {
    let s = 0;
    for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++)
      s = Math.max(s, Math.abs(left[i]));
    return s;
  };
  for (const { at, k } of BANGS) {
    expect(at).toBeCloseTo(real(BURSTS[k].at), 9);
    expect(loud(at, at + 1 / 60)).toBeGreaterThan(0.1);
    expect(loud(at, at + 1 / 60)).toBeGreaterThan(1.8 * loud(at - 1 / 60, at));
  }
});
