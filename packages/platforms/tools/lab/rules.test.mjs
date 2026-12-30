import { describe, expect, it } from 'vitest';
import {
  betFaults,
  councilFaults,
  filmFaults,
  ideaFaults,
  judge,
  next,
  noteTest,
  openingFaults,
  pickFaults,
  standing,
} from './rules.mjs';
import { rankTheories, spearman } from './theories.mjs';

const t = (...results) => ({
  id: 'x',
  tests: results.map((result, i) => ({ episode: String(i), result, final: true })),
});
const idea = (n) => ({
  name: `n${n}`,
  mechanism: `m${n}`,
  first: 'a',
  stake: 's',
  surprise: 'b',
  like: 'c',
});

describe('theories', () => {
  it('are judged by marks that were fixed before', () => {
    expect(judge(62, 3)).toEqual({ result: 'holds', final: false });
    expect(judge(58, 30)).toEqual({ result: 'wrong', final: true });
    expect(judge(60, 30).result).toBe('open');
    expect(judge(70, 1)).toBeNull();
    expect(judge(null, 30)).toBeNull();
  });
  it('die after two misses and are proven after three hits', () => {
    expect(standing(t('wrong'))).toBe('open');
    expect(standing(t('wrong', 'wrong'))).toBe('dead');
    expect(standing(t('holds', 'holds'))).toBe('open');
    expect(standing(t('holds', 'holds', 'holds', 'wrong'))).toBe('proven');
  });
  it('do not count an early reading, and a final one stays', () => {
    const theory = { id: 'x', tests: [] };
    noteTest(theory, '033', { result: 'wrong', final: false });
    expect(standing(theory)).toBe('open');
    noteTest(theory, '033', { result: 'holds', final: true });
    expect(noteTest(theory, '033', { result: 'wrong', final: true })).toBe(false);
    expect(theory.tests).toEqual([{ episode: '033', result: 'holds', final: true }]);
  });
});

describe('gates', () => {
  it('want ten ideas with ten mechanisms and a reasoned pick', () => {
    const ideas = Array.from({ length: 10 }, (_, i) => idea(i));
    expect(ideaFaults({ ideas })).toEqual([]);
    expect(ideaFaults({ ideas: [...ideas.slice(1), { ...idea(1), name: 'other' }] })).toContain(
      'two ideas share a mechanism',
    );
    expect(ideaFaults({ ideas: ideas.slice(3) })[0]).toMatch('ten ideas');
    expect(ideaFaults({ ideas: [...ideas.slice(1), { ...idea(0), stake: '' }] })).toEqual([
      'idea 10 has no "stake"',
    ]);
    expect(pickFaults({ ideas, pick: 'n3', why: 'x'.repeat(40) })).toEqual([]);
    expect(pickFaults({ ideas, pick: 'no', why: '' })).toHaveLength(1);
  });
  it('refuse a bet on a dead theory', () => {
    const bet = { fresh: 'a', views24h: 5000, theory: 'x', forecast: 55 };
    expect(betFaults({ ...bet, forecast: undefined }, [t('holds')])[0]).toMatch('forecast');
    expect(betFaults(bet, [t('holds')])).toEqual([]);
    expect(betFaults(bet, [t('wrong', 'wrong')])[0]).toMatch('wrong twice');
  });
  it('stop a short, loud or silent film, and only warn about hints', () => {
    const good = {
      width: 1080,
      height: 1920,
      'pictures per second': 60,
      'seconds long': 23,
      'loudness (LUFS)': -17,
      'peak (dB)': -3,
      'treble share (%)': 1,
      'sound starts (s)': 0,
      'moves first half second': 9,
      'light first second': 90,
      'detail first picture': 5,
      'first second vs film (dB)': -9,
      loop: 0.4,
    };
    expect(filmFaults(good)).toEqual({ hard: [], soft: [] });
    expect(filmFaults(good, ['perfect-loop']).soft).toHaveLength(1);
    expect(filmFaults({ ...good, 'seconds long': 15 }).hard[0]).toMatch('never below 20');
    expect(filmFaults({ ...good, 'light first second': 20 }).hard).toEqual([]);
    expect(filmFaults({ ...good, 'peak (dB)': undefined }).hard[0]).toMatch('not measured');
  });
  it('want the council to have seen this very film', () => {
    expect(councilFaults({}, 'a')).toHaveLength(1);
    expect(councilFaults({ film: { seen: ['b'] }, taken: ['x'] }, 'a')).toEqual([
      'the council saw another version of the film',
    ]);
    expect(councilFaults({ film: { seen: ['a'] }, taken: ['x'] }, 'a')).toEqual([]);
  });
  it('go in order', () => {
    expect(next({})).toBe('learn');
    expect(next({ learn: { done: true }, idea: { done: true } })).toBe('scout');
  });
});

describe('the lab', () => {
  it('finds an order and calls noise noise', () => {
    expect(spearman([1, 2, 3], [10, 20, 30])).toBeCloseTo(1);
    expect(spearman([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1);
    const films = Array.from({ length: 16 }, (_, i) => ({
      facts: { real: i, noise: (i * 7) % 16 },
    }));
    const table = rankTheories(
      films,
      films.map((_, i) => i * 2),
      400,
    );
    expect(table[0].name).toBe('real');
    expect(table[0].among).toBeLessThan(0.05);
    expect(table[1].among).toBeGreaterThan(0.05);
  });
});

describe('the opening before the film', () => {
  const jury = { opening: 'h', beaten: 6, of: 18, link: 0.5 };
  it('goes on only with an opening above our bottom third', () => {
    expect(openingFaults(jury, 'h')).toEqual([]);
    expect(openingFaults({ ...jury, beaten: 5 }, 'h')[0]).toMatch('5 of 18');
  });
  it('does not trust a weak jury, another version or a missing opening', () => {
    expect(openingFaults({ ...jury, link: 0.2 }, 'h')[0]).toMatch('too weak');
    expect(openingFaults(jury, 'other')[0]).toMatch('not seen');
    expect(openingFaults(undefined, undefined)[0]).toMatch('no work/opening.mp4');
  });
});
