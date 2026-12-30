import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  BIG,
  BOTTLE,
  BURSTS,
  bigger,
  CABINS,
  CAT,
  CLOSE,
  clock,
  END,
  FEET,
  FUSES,
  flown,
  JUMP,
  LEAVE,
  LENGTH,
  label,
  look,
  NEXT,
  POP,
  real,
  SECONDS,
  SMALL,
  SPARKLE,
  STEP,
  STICK,
  shell,
  stick,
  TOUCH,
  tip,
  town,
  trees,
  WORLD,
  width,
} from './model.mjs';
import { BANGS, compose } from './sound.mjs';

test('the last picture of the bigger world is the first picture of ours', () => {
  const [a, b] = [bigger(END), { w: width(clock(0)), look: look(clock(0)) }];
  expect(a.w).toBeCloseTo(b.w, 9);
  for (const i of [0, 1]) expect(a.look[i]).toBeCloseTo(b.look[i], 4);
  expect(b.w).toBeCloseTo(CLOSE, 9);
  // It ends with the size of what she really holds, and starts with the promise.
  expect(label(END - 0.01)).toBe('30 CM');
  expect(label(clock(0))).toMatch('10x');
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
  const [x, y] = look(clock(0));
  const w = width(clock(0));
  expect(Math.abs(tip[0] - x) + SPARKLE / 4).toBeLessThan(w / 2);
  expect(tip[1] - y + SPARKLE / 2).toBeLessThan((w * 16) / 9 / 2 - 0.25);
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

test('the camera waits for the fuse, flies evenly and comes to rest', () => {
  expect(clock(LENGTH) - clock(0)).toBeCloseTo(SECONDS, 9);
  expect(clock(LENGTH - 1e-9)).toBeCloseTo(END, 6);
  const speed = (t) => (clock(t + 1e-4) - clock(t - 1e-4)) / 2e-4;
  expect(speed(1)).toBeLessThan(0.1);
  expect(speed(LENGTH - 0.05)).toBeCloseTo(speed(1), 6);
  expect(speed(5)).toBeCloseTo(speed(18), 6);
  for (const t of [-0.2, 0, 4.4, 9, 13.5, END]) expect(clock(real(t))).toBeCloseTo(t, 6);
});

test('the big rocket is ten times the small one, and too tall for the first picture', () => {
  expect(BIG.r / SMALL.r).toBeCloseTo(10, 9);
  expect(BIG.high / SMALL.high).toBeCloseTo(10, 9);
  const top = look(clock(0))[1] + (width(clock(0)) * 16) / 9 / 2;
  expect((FEET[1][1] + BIG.high) * CAT).toBeGreaterThan(1.15 * top);
});

test('cause before effect: the stick touches the fuse, then one thing sets off the next', () => {
  stick(TOUCH).tip.forEach((x, i) => {
    expect(FUSES[0][0][i]).toBeCloseTo(x, 9);
  });
  expect(Math.hypot(...stick(0).tip.map((x, i) => x - FUSES[0][0][i]))).toBeGreaterThan(0.1);
  const order = [TOUCH, JUMP, POP, NEXT, LEAVE, real(BURSTS[1].at)];
  expect(order).toEqual([...order].sort((a, b) => a - b));
});

test('stick, bottle, rockets and cat do not run into each other', () => {
  const air = (p, [x, , z], r) => Math.hypot(p[0] - x, p[2] - z) - r;
  let least = 9;
  for (let t = 0; t < 3; t += 1 / 120) {
    const { hand, dir } = stick(t);
    for (let s = -0.3; s <= STICK; s += 0.02) {
      const p = hand.map((x, i) => x + s * dir[i]);
      // Rocket and bottle share one axis; the bottle is the wider one.
      least = Math.min(
        least,
        air(p, BOTTLE, 0.185) + (p[1] > 0.6 ? 0.1 : 0),
        air(p, FEET[1], BIG.r * 1.16),
      );
    }
  }
  expect(least).toBeGreaterThan(0.02);
  expect(air(BOTTLE, FEET[1], BIG.r * 1.16 + 0.185)).toBeGreaterThan(0.1);
  // On its way up the big one leaves the cat alone: her body is within 0.75 of (-0.34, -0.92).
  const goal = BURSTS[1].mid.map((x) => x / CAT);
  for (let u = 0; u <= 1; u += 0.02) {
    const way = u ** 1.7;
    const [x, y, z] = FEET[1].map(
      (a, i) => a + (goal[i] - (i === 1 ? BIG.high * 0.55 : 0) - a) * way,
    );
    if (y < 2.6) expect(Math.hypot(x + 0.34, z + 0.92) - BIG.r * 1.16).toBeGreaterThan(0.75);
  }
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
