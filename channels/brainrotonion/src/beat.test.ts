import { expect, it } from 'vitest';
// @ts-expect-error plain JavaScript shared with the browser
import { beatOf, CUT, DROP, SECONDS, timeOf } from '../tools/three/beat.js';

it('turns beats into seconds and back', () => {
  for (let beat = -2; beat <= CUT; beat += 0.25) expect(beatOf(timeOf(beat))).toBeCloseTo(beat, 6);
});

it('gets faster with every beat until the drop, and leaves room for the loop', () => {
  for (let beat = 1; beat < DROP; beat++) {
    expect(timeOf(beat + 1) - timeOf(beat)).toBeLessThan(timeOf(beat) - timeOf(beat - 1));
  }
  expect(timeOf(CUT)).toBeGreaterThan(SECONDS - 1.5);
  expect(timeOf(CUT)).toBeLessThan(SECONDS - 0.8);
});

it('stays below three flashes per second', () => {
  expect(1 / (timeOf(DROP + 1) - timeOf(DROP))).toBeLessThan(3);
});
