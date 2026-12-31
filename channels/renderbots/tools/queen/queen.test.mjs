import { expect, test } from 'vitest';
import {
  BACK,
  FOOT,
  HOME,
  PAWN,
  PIECES,
  pawn,
  queen,
  SECONDS,
  stand,
  THIN,
  tall,
} from './model.mjs';

test('she starts and ends at home, and everybody stands again', () => {
  expect(queen(0).at).toEqual([HOME[0], 0, HOME[1]]);
  expect(queen(SECONDS).at).toEqual(queen(0).at);
  PIECES.forEach((_, i) => {
    expect(tall(i, 0)).toBe(1);
    expect(tall(i, SECONDS)).toBeCloseTo(1, 1);
  });
});
test('she never jumps out of nowhere: from picture to picture she moves on', () => {
  for (let t = 0; t < SECONDS; t += 1 / 60) {
    const [a, b] = [queen(t).at, queen(t + 1 / 60).at];
    expect(Math.hypot(...a.map((x, i) => x - b[i]))).toBeLessThan(0.75);
  }
});
test('she stands on every head while it goes flat, and all six are flat before the pawn comes', () => {
  PIECES.forEach((p, i) => {
    const q = queen(p.land + p.flat * 0.5);
    expect(q.on).toBe(i);
    expect(q.at[1]).toBeCloseTo(FOOT + p.high * tall(i, p.land + p.flat * 0.5), 6);
    expect(tall(i, PAWN.show)).toBeCloseTo(THIN, 1);
  });
  expect(stand(0)).toBe(6);
  expect(stand(PAWN.show)).toBe(0);
});
test('he walks without a jump and arrives before she comes', () => {
  for (let t = PAWN.show; t < PAWN.off - 0.1; t += 1 / 60) {
    const [a, b] = [pawn(t).at, pawn(t + 1 / 60).at];
    expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(0.2);
  }
  expect(PAWN.crown).toBeLessThan(BACK.jump);
});
