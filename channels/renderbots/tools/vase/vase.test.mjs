import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, expect, test } from 'vitest';
import { faults, ready, run } from '../arena/vase.mjs';
import { better } from './bake.mjs';
import {
  AIS,
  between,
  bumps,
  EPISODE,
  frameAt,
  leaves,
  SECONDS,
  SPOKEN,
  STRIPS,
  SWIPES,
  swipeAt,
} from './model.mjs';

beforeAll(ready);
const WALL = [
  [-35, 10, 'up'],
  [-25, 10, 'up'],
  [-15, 10, 'up'],
];

test('the rules of the task are checked', () => {
  expect(faults(WALL)).toEqual([]);
  expect(faults(undefined)).toEqual(['no design']);
  expect(faults([[0, 10, 'up']])[0]).toMatch(/overlaps the vase/);
  expect(faults([[-45, 10, 'up']])[0]).toMatch(/out of bounds/);
  expect(faults([[-30, 5, 'up']])[0]).toMatch(/inside the shelf/);
  expect(faults([[-30, 5, 'side']])[0]).toMatch(/brick 1/);
  expect(faults([...WALL, [-14, 10, 'up']])[0]).toMatch(/overlaps brick 3/);
  expect(faults(Array.from({ length: 11 }, (_, i) => [-30, 5 + 10 * i, 'flat']))[0]).toBe(
    '11 bricks',
  );
});

test('a bare vase falls at the second swipe, a wall helps, and the same test ends the same', () => {
  const bare = run([], { steps: 4 });
  expect(bare.held).toBe(1);
  expect(bare.swipes.at(-1).lost).toBe(true);
  expect(leaves(bare)).toBeGreaterThan(0);
  const wall = run(WALL, { steps: 4 });
  expect(wall.held).toBeGreaterThan(1);
  expect(run(WALL, { steps: 4 })).toEqual(wall);
  expect(bumps(wall, 1, wall.pictures.length, 5).length).toBeGreaterThan(0);
}, 30_000);

test('more swipes win, and at a tie the vase that moved less', () => {
  expect(better({ held: 7, moved: 30 }, { held: 6, moved: 1 })).toBe(true);
  expect(better({ held: 7, moved: 30 }, { held: 7, moved: 31 })).toBe(true);
  expect(better({ held: 7, moved: 32 }, { held: 7, moved: 31 })).toBe(false);
});

test('the film says what the test measured', () => {
  const results = JSON.parse(readFileSync(join(EPISODE, 'work', 'results.json'), 'utf8'));
  const designs = readdirSync(join(EPISODE, 'work', 'designs')).filter((f) => f.endsWith('.json'));
  expect(results.map((r) => r.file)).toEqual(designs.sort());
  expect(results.every((r) => r.faults.length === 0)).toBe(true);
  const best = results.filter((r) => r.best);
  expect(best).toHaveLength(AIS.length);
  // "Seven, and all three are still standing", then the eighth takes them all.
  expect(best.map((r) => r.held)).toEqual([7, 7, 7]);
  expect(SWIPES).toHaveLength(8);
});

test('every shelf shows its swipes in order and stops where the recording stops', () => {
  const fake = {
    swipes: SWIPES.map((_, i) => ({ from: 60 + i * 150 })),
    pictures: { length: 60 + 8 * 150 },
  };
  let last = -1;
  for (let t = 0; t < SECONDS; t += 1 / 60) {
    const f = frameAt(t, 1, fake);
    expect(f).toBeGreaterThanOrEqual(last);
    expect(f).toBeLessThan(fake.pictures.length);
    last = f;
  }
  expect(swipeAt(SWIPES[7], 2).n).toBe(7);
  expect(swipeAt(STRIPS[3], 2).n).toBe(8);
});

test('the voice keeps its order, and turning takes the short way', () => {
  for (const [i, [, from, to, at]] of SPOKEN.entries()) {
    expect(to).toBeGreaterThan(from);
    if (i) expect(at).toBeGreaterThan(SPOKEN[i - 1][3]);
  }
  const a = [0, 0, 0, 0, 0, 0, 1];
  expect(between(a, [2, 0, 0, 0, 0, 0, -1], 0.5)).toEqual([1, 0, 0, 0, 0, 0, 1]);
});
