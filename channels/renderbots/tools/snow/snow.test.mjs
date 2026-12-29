import { expect, test } from 'vitest';
import { RATE } from '../race/sound.mjs';
import {
  BACK,
  CLEAR,
  camera,
  crowd,
  GLOBE,
  GROW,
  label,
  MID,
  meals,
  onHill,
  overlap,
  paw,
  pressed,
  R0,
  R1,
  radius,
  rise,
  SECONDS,
  TAP,
  touch,
  turned,
  WHUMP,
  way,
} from './model.mjs';
import { compose } from './sound.mjs';

test('the last picture runs into the first one', () => {
  const [a, b] = [paw(SECONDS - 1e-6), paw(0)];
  for (const i of [0, 1, 2]) expect(a.at[i]).toBeCloseTo(b.at[i], 3);
  expect(label(SECONDS)).toBe(label(0));
  expect(label(0)).toBe('9 cm');
});

test('the ball rolls without slipping and grows with the way it has gone', () => {
  expect(radius(TAP)).toBe(R0);
  expect(radius(GLOBE)).toBeCloseTo(R1, 6);
  for (let t = TAP + 0.05; t < GLOBE; t += 0.05) {
    const d = 1e-4;
    expect(radius(t)).toBeCloseTo(GROW * way(t), 6);
    const rolled = ((turned(t + d) - turned(t - d)) * radius(t)) / (way(t + d) - way(t - d));
    expect(rolled).toBeCloseTo(1, 3);
  }
});

test('everything is eaten the moment the ball touches it, never earlier or later', () => {
  for (const m of meals) {
    expect(Math.abs(touch(m) - m.at)).toBeLessThan(0.004);
    expect((m.at * 2) % 1).toBe(0);
  }
  let eaten = 0;
  for (const o of [...meals, ...crowd]) {
    // Every picture is looked at; the deepest overlap, measured in balls, is judged.
    let worst = Number.NEGATIVE_INFINITY;
    for (let t = 0; t < Math.min(GLOBE, o.at ?? GLOBE); t += 1 / 60)
      worst = Math.max(worst, overlap(o, t) / radius(t));
    expect(worst).toBeLessThan(1e-3);
    // Nothing jumps on the ball from beside the track.
    if (o.at === undefined) continue;
    expect(overlap(o, o.at)).toBeGreaterThan(-1e-6 * radius(o.at));
    eaten++;
  }
  expect(eaten).toBeGreaterThan(80);
});

test('no two things stand in each other', () => {
  const all = [...meals, ...crowd];
  for (let i = 0; i < all.length; i++)
    for (let j = 0; j < i; j++) {
      const [a, b] = [all[i], all[j]];
      if (Math.abs(a.x - b.x) > a.half + b.half) continue;
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.half + b.half);
    }
});

test('nothing on the ball is pushed through the ground', () => {
  for (const h of [0.1, 0.6, 1.9])
    for (let down = 0.02; down <= 1; down += 0.02) {
      const tip = 1 - pressed(h, 1, down) + h;
      expect(tip * down).toBeLessThanOrEqual(MID + 1e-9);
    }
});

test('the camera never goes through the ball, the snow or a house', () => {
  for (let t = 0; t < GLOBE; t += 1 / 60) {
    const { from } = camera(t);
    expect(Math.hypot(from[0], from[1] - MID, from[2])).toBeGreaterThan(3);
    expect(from[1]).toBeGreaterThan(1);
    const [x, y, z] = onHill(from, t);
    for (const o of crowd) {
      if (o.at !== undefined && t > o.at) continue;
      if (Math.hypot(o.x - x, o.z - z) < o.half) expect(y).toBeGreaterThan(o.h);
    }
  }
});

test('the paw touches the ball at the tap and not before', () => {
  const gap = (t) => {
    const { at } = paw(t);
    return Math.hypot(...at);
  };
  const ball = R0 / 0.18;
  for (let t = 0; t < TAP - 0.08; t += 0.02) expect(gap(t)).toBeGreaterThan(ball + 0.1);
  expect(gap(TAP)).toBeLessThan(ball + 0.3);
});

test('the big one starts below the horizon and arrives at the whump', () => {
  expect(rise(BACK)).toBe(0);
  expect(rise(WHUMP)).toBe(1);
  expect(CLEAR).toBeGreaterThan(WHUMP);
});

test('every hit is heard in the picture in which it happens', () => {
  const [left] = compose('hits');
  const loud = (from, to) => {
    let s = 0;
    for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++)
      s = Math.max(s, Math.abs(left[i]));
    return s;
  };
  for (const at of [TAP, ...meals.map((m) => m.at)]) {
    // One picture is 1/60 of a second.
    expect(loud(at, at + 1 / 60)).toBeGreaterThan(0.08);
    expect(loud(at, at + 1 / 60)).toBeGreaterThan(1.8 * loud(at - 1 / 60, at));
  }
});
