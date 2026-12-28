import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { elbow, LOWER, thickness, UPPER } from './joint.mjs';

const v = (x, y, z) => new Vector3(x, y, z);
const shoulder = v(0.1, 0.8, 0);
const side = v(0.8, 0.3, 0.5);

test('a bent leg keeps the length of both halves, wherever the paw is', () => {
  for (const paw of [v(0.4, 0.3, 0.2), v(-0.3, 0.2, 0.5), v(0.1, 0.1, 0.1)]) {
    const joint = elbow(shoulder, paw, side);
    expect(joint.distanceTo(shoulder)).toBeCloseTo(UPPER, 5);
    expect(joint.distanceTo(paw)).toBeCloseTo(LOWER, 5);
  }
});

test('a paw out of reach makes the leg longer instead of tearing it off', () => {
  const paw = v(3, 0.2, 0);
  const joint = elbow(shoulder, paw, side);
  expect(joint.distanceTo(shoulder) / joint.distanceTo(paw)).toBeCloseTo(UPPER / LOWER, 5);
  // It stays a little bent, a straight one looks like a stick.
  const there = joint.distanceTo(shoulder) + joint.distanceTo(paw);
  expect(there / shoulder.distanceTo(paw)).toBeCloseTo(1 / 0.985, 5);
});

test('the leg starts closed, is thickest at the shoulder and ends as a slim wrist', () => {
  expect(thickness(0)).toBe(0);
  const all = Array.from({ length: 101 }, (_, i) => thickness(i / 100));
  expect(all.indexOf(Math.max(...all))).toBeLessThan(20);
  expect(all[100]).toBeLessThan((2 / 3) * Math.max(...all));
});
