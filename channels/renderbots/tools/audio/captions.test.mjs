import { describe, expect, it } from 'vitest';
import { mapper, matchPauses, pages } from './captions.mjs';

const word = (text, startMs) => ({ text, startMs, endMs: startMs + 100 });

describe('captions', () => {
  it('follows trimmed pauses', () => {
    const move = mapper([1, 2, 4], [1, 1.5, 3.5]);
    expect(move(0.5)).toBeCloseTo(0.5);
    expect(move(3)).toBeCloseTo(2.5);
  });

  it('stops when the pauses do not match', () => {
    expect(() => mapper([1, 2], [1])).toThrow(/pauses differ/);
  });

  it('never mixes two sentences and never overlaps', () => {
    const result = pages([word('It', 0), word('is', 100), word('940.', 200), word('Same', 310)]);
    expect(result.map((page) => page.text)).toEqual(['It is 940.', 'Same']);
    expect(result[0].endMs).toBeLessThanOrEqual(result[1].startMs);
  });
});

describe('matchPauses', () => {
  it('skips a borderline pause that only one file shows', () => {
    const extra = [1, 1.2, 1.5, 1.62, 2, 2.5];
    const raw = [1, 1.2, 2, 2.5];
    const clean = [1, 1.1, 1.9, 2.2];
    expect(matchPauses([extra, raw], [clean])).toMatchObject({ raw, clean });
  });

  it('fails when speech lengths disagree', () => {
    expect(() => matchPauses([[1, 1.2, 2, 2.5]], [[1, 1.1, 2.9, 3]])).toThrow('do not match');
  });
});
