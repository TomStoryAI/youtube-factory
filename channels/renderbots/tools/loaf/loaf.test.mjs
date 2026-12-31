import { expect, test } from 'vitest';
import { box, front, LEVELS, left, pusher, SECONDS, SHELF, TURN, turns } from './model.mjs';

test('one cat in every level, and in the last one nobody else', () => {
  for (const level of LEVELS) {
    const boxes = Array.from({ length: level.cols * level.rows }, (_, i) => turns(level, i));
    const cats = boxes.filter((x) => x !== undefined);
    expect(cats).toHaveLength(level.cat < 0 ? boxes.length : 1);
  }
});
test('everybody has the time to search, and nobody has to wait long for the answer', () => {
  for (const { from, show } of LEVELS) {
    expect(show - from).toBeGreaterThan(2.3);
    expect(show - from).toBeLessThan(4.5);
  }
});
test('the shelf stands still while one searches, and ends where it began', () => {
  LEVELS.forEach((level, n) => {
    expect(front(level.from)).toBeCloseTo(n, 6);
    expect(front(level.show)).toBeCloseTo(n, 6);
    expect(left(level, level.from)).toBe(1);
    expect(left(level, level.show)).toBe(0);
  });
  expect(front(SECONDS)).toBeCloseTo(LEVELS.length, 6);
  // The last of the twenty has turned round before the shelf goes.
  expect(
    Math.max(...Array.from({ length: 20 }, (_, i) => turns(LEVELS[3], i))) + 0.55,
  ).toBeLessThan(SECONDS - TURN);
});
test('nobody who pushes stands before the breads while one searches', () => {
  for (const { from, show } of LEVELS)
    for (const who of ['ham', 'cow'])
      for (const t of [from + 0.12, show - 0.02]) expect(pusher(who, t)).toBeUndefined();
});
test('she fits into her box with her ears up and her tail around', () => {
  for (const level of LEVELS)
    for (let i = 0; i < level.cols * level.rows; i++) {
      const b = box(level, i);
      expect(b.size * 1.12).toBeLessThan(b.h);
      expect(b.size * 0.59).toBeLessThan(b.w / 2);
      // All of her on the board, also while she turns round.
      expect(b.z + b.size * 0.49).toBeLessThan(0);
      expect(b.z - b.size * 0.53).toBeGreaterThan(-SHELF.deep);
    }
});
