import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  ahead,
  CORE,
  depth,
  heat,
  LONG,
  label,
  place,
  ROOMS,
  SECONDS,
  SHAFT,
  TAP,
  TOP,
  train,
  turned,
} from './model.mjs';
import { compose, SNAP, SPLASH, speed } from './sound.mjs';

const every = (step, look) => {
  for (let t = 0; t < SECONDS; t += step) look(t);
};

test('the last picture runs into the first one', () => {
  expect(place(SECONDS)).toBeCloseTo(place(0), 2);
  expect(turned(SECONDS)).toBeCloseTo(turned(0), 3);
  expect(ahead(SECONDS - 0.001)).toBeCloseTo(ahead(0), 2);
  expect(heat(SECONDS)).toBe(0);
});
test('the ball falls through, turns round at the far rim and comes home without a jump', () => {
  every(1 / 60, (t) => {
    const step = place(Math.min(SECONDS, t + 1 / 60)) - place(t);
    if (t < TOP - 0.05) expect(step).toBeGreaterThanOrEqual(-0.001);
    else if (t > TAP + 0.05) expect(step).toBeLessThanOrEqual(0.001);
    expect(Math.abs(step)).toBeLessThan(0.7);
  });
  // Physics: at the other rim it stands still for a moment.
  expect(speed(TOP)).toBeLessThan(0.3);
  expect(place(TOP)).toBeGreaterThan(LONG);
});
test('down is up after the core, and only there', () => {
  expect(turned(1)).toBe(0);
  expect(turned(TOP)).toBeCloseTo(Math.PI, 5);
  expect(turned(SECONDS - 2)).toBeCloseTo(0, 5);
});
test('the counter tells the truth', () => {
  expect(label(depth(CORE))).toBe('6,371 km');
  expect(depth(35.1)).toBeCloseTo(12262, -1);
  let last = -1;
  for (let s = 0; s < CORE; s += 0.2) {
    expect(depth(s)).toBeGreaterThanOrEqual(last);
    last = depth(s);
  }
  expect(depth(LONG)).toBeLessThan(1);
});
test('the train is there when the ball is, and the caves lie apart', () => {
  const middle = (ROOMS.metro.from + ROOMS.metro.to) / 2;
  every(1 / 60, (t) => {
    if (Math.abs(place(t) - middle) < 0.2) expect(Math.abs(train(t))).toBeLessThan(4);
  });
  const all = Object.values(ROOMS);
  for (let i = 1; i < all.length; i++)
    expect(all[i].from - all[i - 1].to).toBeGreaterThan(2 * SHAFT);
});
test('every hit is heard in the picture in which it happens', () => {
  const [l, r] = compose('hits');
  const loud = (from, to) => {
    let s = 0;
    for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++)
      s = Math.max(s, Math.abs(l[i]), Math.abs(r[i]));
    return s;
  };
  for (const at of [0.02, SNAP, SPLASH, TAP]) {
    expect(loud(at, at + 2 / 60)).toBeGreaterThan(0.05);
    if (at > 0.1) expect(loud(at, at + 2 / 60)).toBeGreaterThan(1.4 * loud(at - 1 / 60, at));
  }
});
