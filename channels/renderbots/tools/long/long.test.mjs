import { expect, test } from 'vitest';
import { BOOP, EARTH, label, length, SECONDS, TIMES, way, when } from './model.mjs';

test('she only ever gets longer, and at the end she is once round the Earth', () => {
  let last = 0;
  for (let t = 0; t < SECONDS; t += 1 / 60) {
    expect(length(t)).toBeGreaterThanOrEqual(last);
    last = length(t);
  }
  expect(last).toBe(EARTH);
  expect(label(0)).toBe('0.4 m');
  expect(label(SECONDS - 1)).toBe('40,075 km');
});
test('the camera never jumps on the ground: out faster and faster, home slower and slower', () => {
  for (let t = 0; t < TIMES.up; t += 1 / 60) {
    const [a, b] = [way(t), way(t + 1 / 60)];
    // Seen in the picture, which grows with the way, it is never more than a twelfth of its width.
    expect((b - a) / (a + 2)).toBeLessThan(0.02);
    expect(b).toBeGreaterThanOrEqual(a);
  }
  for (let t = TIMES.land; t < SECONDS - 0.02; t += 1 / 60)
    expect(way(t + 1 / 60)).toBeLessThanOrEqual(way(t));
  expect(way(TIMES.home)).toBeLessThan(0.01);
});
test('her tail finds her nose before the film begins again', () => {
  expect(BOOP).toBeGreaterThan(TIMES.home);
  expect(SECONDS - BOOP).toBeGreaterThan(0.6);
  expect(when(50)).toBeGreaterThan(3);
});
