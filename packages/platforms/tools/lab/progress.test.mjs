import { describe, expect, it } from 'vitest';
import { juryFilms, knowledge, needed, trend } from './progress.mjs';

const films = (stayed, forecast) =>
  stayed.map((s, i) => ({ stayed: s, forecast: forecast?.(s, i) }));

describe('are we getting better', () => {
  it('calls a clear gain a gain and noise luck', () => {
    expect(trend([40, 41, 42, 43, 44, 60, 61, 62, 63, 64]).luck).toBeLessThan(0.02);
    expect(trend([40, 60, 50, 45, 55, 50, 56, 44, 61, 41]).luck).toBeGreaterThan(0.3);
    expect(trend([40, 60, 50])).toBeNull();
  });
  it('rewards forecasts only when they beat the average film', () => {
    const real = [50, 40, 60, 45, 70, 42, 66, 48, 61, 39, 72];
    expect(knowledge(films(real, (s) => s + 2)).verdict).toBe('we know something');
    expect(knowledge(films(real, (s) => 110 - s)).verdict).toBe('we are guessing');
    expect(knowledge(films(real.slice(0, 6), (s) => s)).verdict).toBe('too few');
    expect(knowledge(films(real))).toEqual({ films: 0 });
  });
  it('counts only the first word of the jury on a film', () => {
    const lines = [
      { answers: [{ name: 'a', forecast: 40 }] },
      { answers: [{ name: 'a', forecast: 70 }] },
    ];
    const list = juryFilms(
      [
        { name: 'a', stayed: 50, forecast: 61 },
        { name: 'b', stayed: 60 },
      ],
      lines,
    );
    expect(list.map((f) => f.forecast)).toEqual([40, undefined]);
  });
  it('knows how many films a small difference needs', () => {
    expect(needed(10)).toBe(16);
    expect(needed(5)).toBe(4);
  });
});
