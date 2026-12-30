import { beforeAll, describe, expect, it } from 'vitest';
import { deepest, turn } from './bake.mjs';
import { clips } from './clip.mjs';
import {
  angle,
  BACK,
  BEATS,
  FRONT,
  HALF,
  moment,
  REST,
  SECONDS,
  STOP,
  TURNS,
  when,
} from './model.mjs';
import { chosen } from './sound.mjs';

describe('the turning room', () => {
  it('only ever turns forward and stops upright', () => {
    for (let t = -1; t < STOP; t += 0.05) expect(angle(t + 0.05)).toBeGreaterThanOrEqual(angle(t));
    expect(angle(STOP) % 360).toBeCloseTo(0, 3);
    expect(angle(REST)).toBeCloseTo(360 * TURNS, 3);
  });
  it('is long enough and ends in its first picture', () => {
    expect(SECONDS).toBeGreaterThanOrEqual(20);
    expect(moment(SECONDS)).toBeCloseTo(0, 6);
    expect(moment(REST)).toBeCloseTo(REST, 6);
  });
  it('plays every beat after the one before', () => {
    for (let n = 1; n < BEATS; n++) expect(when(n)).toBeGreaterThan(when(n - 1));
    expect(when(Math.ceil(BEATS) + 1)).toBeUndefined();
  });
  it('never plays two of a kind or more than two knocks at once', () => {
    const list = chosen([
      [1, 'marble1', 3, 0],
      [1.01, 'marble2', 9, 0],
      [1.02, 'block1', 2, 0],
      [1.03, 'piano', 2, 0],
    ]);
    expect(list.map((h) => h[1])).toEqual(['piano', 'marble2']);
  });
});

describe('the physics', () => {
  let show;
  beforeAll(async () => {
    show = await turn({ until: 6 });
  }, 60_000);
  const each = (visit) => {
    show.things.forEach(({ id, track }) => {
      for (let i = 0; i < track.length; i += 7 * 3) visit(id, track.slice(i, i + 7));
    });
  };
  it('keeps everything inside the room', () => {
    each((id, [x, y, z]) => {
      expect(Math.abs(x), id).toBeLessThan(HALF + 0.05);
      expect(y, id).toBeGreaterThan(-0.05);
      expect(y, id).toBeLessThan(2 * HALF + 0.05);
      expect(z, id).toBeGreaterThan(BACK - 0.05);
      expect(z, id).toBeLessThan(FRONT + 0.05);
    });
  });
  it('never lets anything into the cat', () => {
    // A twentieth of her head: less than the length of her fur.
    expect(deepest(show.things).deep).toBeLessThan(0.06);
  });

  it('never lets things into each other or into a wall', async () => {
    const all = new Float32Array(show.things.length * show.total * 7);
    show.things.forEach((t, n) => {
      all.set(t.track, n * show.total * 7);
    });
    const [worst] = await clips(all, show.total);
    expect(worst.deep, worst.pair).toBeLessThan(0.1);
  });

  it('notices a thing that is pushed into the wall', async () => {
    const all = new Float32Array(show.things.length * show.total * 7);
    show.things.forEach((t, n) => {
      all.set(t.track, n * show.total * 7);
    });
    all[0] = 5;
    const [worst] = await clips(all, show.total);
    expect(worst.pair).toMatch(/^ball/);
    expect(worst.deep).toBeGreaterThan(0.5);
  });
});
