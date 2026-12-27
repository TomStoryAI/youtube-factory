import { expect, it } from 'vitest';
// @ts-expect-error plain JavaScript shared with the browser
import { beatOf, CUT, DROP, END, RUN, SECONDS, timeOf } from '../tools/three/beat002.js';

it('turns beats into seconds and back', () => {
  for (let beat = 0; beat <= END; beat += 0.25) expect(beatOf(timeOf(beat))).toBeCloseTo(beat, 6);
});

it('runs faster and faster up to the drop and ends exactly with the film', () => {
  for (let beat = RUN; beat < DROP - 1; beat++)
    expect(timeOf(beat + 2) - timeOf(beat + 1)).toBeLessThan(timeOf(beat + 1) - timeOf(beat));
  expect(timeOf(END)).toBeCloseTo(SECONDS, 6);
  expect(timeOf(CUT)).toBeLessThan(SECONDS - 2.5);
});
