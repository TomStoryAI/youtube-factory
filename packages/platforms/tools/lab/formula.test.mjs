import { expect as claim, describe, it } from 'vitest';
import { above, apart, check, expect, films, grades, line, onwards, worth } from './formula.mjs';

const straight = [0.2, 0.4, 0.5, 0.7, 0.9].map((x) => ({ x, y: 2 + 1.5 * x }));

describe('the formula', () => {
  it('finds the line it was made from, and predicts unseen films better than the average', () => {
    const { a, b } = line(straight);
    claim(a).toBeCloseTo(2);
    claim(b).toBeCloseTo(1.5);
    const { miss, dull } = check(straight);
    claim(miss).toBeCloseTo(0);
    claim(dull).toBeGreaterThan(0.3);
  });
  it('does not claim to know anything when stay and views have nothing to do with each other', () => {
    const noise = [1, 5, 1, 5, 5, 1, 1, 5].map((y, x) => ({ x, y }));
    const { miss, dull } = check(noise);
    claim(miss).toBeGreaterThan(dull);
  });
  it('knows the bell curve', () => {
    claim(above(0)).toBeCloseTo(0.5, 4);
    claim(above(1.96)).toBeCloseTo(0.025, 3);
    claim(above(-1)).toBeCloseTo(0.8413, 3);
  });
  it('promises more for more staying, and never more for the bar than for the gate', () => {
    const model = { a: 2.4, b: 1.8, miss: 0.35 };
    const low = expect({ stay: 0.5, watched: 1 }, model);
    const high = expect({ stay: 0.7, watched: 1 }, model);
    claim(high.gate).toBeGreaterThan(low.gate);
    claim(high.bar).toBeCloseTo(high.gate * onwards(0));
    claim(expect({ stay: 0.7, watched: 1, subscribers: 2000 }, model).bar).toBeGreaterThan(
      high.bar,
    );
  });
  it('counts films until an even chance', () => {
    claim(films(0.05)).toBe(14);
    claim(films(0.1)).toBe(7);
  });
  it('needs a smaller gap between two drafts after more rounds', () => {
    claim(apart(7, 2)).toBeCloseTo(14);
    claim(apart(7, 8)).toBeCloseTo(7);
  });
  it('lets look and sound move the forecast only when they predict something', () => {
    const real = [0.1, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 1].map((x) => ({ x, y: 0.4 + 0.3 * x }));
    claim(worth(real).shift(1)).toBeGreaterThan(0.1);
    const nothing = real.map((p, i) => ({ x: p.x, y: i % 2 }));
    claim(worth(nothing)).toMatchObject({ counts: false });
    claim(worth(nothing).shift(1)).toBe(0);
    claim(worth(real.slice(0, 5)).shift(1)).toBe(0);
  });
  it('leaves out rounds in which the judge missed what the owner sees', () => {
    const rows = (good) => [
      { name: 'x', owner: {}, look: 55, sound: 55 },
      { name: 'g', owner: { look: 'good', sound: 'good' }, look: good, sound: good },
      { name: 'b', owner: { look: 'bad', sound: 'bad' }, look: 30, sound: 30 },
    ];
    claim(grades([{ rows: rows(80) }, { rows: rows(20) }]).get('x')).toBeCloseTo(0.5);
  });
});
