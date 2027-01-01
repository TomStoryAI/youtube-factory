import { describe, expect, it } from 'vitest';
import {
  betFaults,
  councilFaults,
  filmFaults,
  grade,
  ideaFaults,
  judge,
  next,
  noteTest,
  openingFaults,
  pickFaults,
  sensesFaults,
  standing,
  tells,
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

describe('look and sound', () => {
  const round = (film, good = 80) => {
    const one = { film, good: [good], bad: [30] };
    return { look: one, sound: one, fault: 'f' };
  };
  it('have to be judged for this very film, in four rounds', () => {
    expect(sensesFaults(undefined, 'a')).toHaveLength(1);
    expect(sensesFaults({ film: 'b', rounds: [90, 90, 90, 90].map((x) => round(x)) }, 'a')).toEqual(
      ['nobody has judged look and sound of this version'],
    );
    expect(sensesFaults({ film: 'a', rounds: [round(90), round(90)] }, 'a')[0]).toMatch('2 of 4');
    expect(sensesFaults({ film: 'a', rounds: [90, 50, 90, 70].map((x) => round(x)) }, 'a')).toEqual(
      [],
    );
  });
  it('stop a film that is not close to what the owner likes', () => {
    const faults = sensesFaults({ film: 'a', rounds: [50, 52, 50, 52].map((x) => round(x)) }, 'a');
    expect(faults[0]).toMatch('look: 51, needed 68. Rebuild');
  });
  it('obey the owner, whatever the judge says', () => {
    const said = (look) => ({ film: 'a', owner: { look, sound: 'good' }, rounds: [] });
    expect(sensesFaults(said('good'), 'a')).toEqual([]);
    expect(sensesFaults(said('bad'), 'a')[0]).toMatch('look: the owner does not like it. Rebuild');
    expect(sensesFaults(said('good'), 'b')).toHaveLength(1);
  });
  it('leave it to the owner when the judge is blind for his taste', () => {
    const faults = sensesFaults(
      { film: 'a', rounds: [90, 90, 90, 90].map((x) => round(x, 33)) },
      'a',
    );
    expect(faults[0]).toMatch('the owner decides');
  });
  it('do not wait for him when he waived it, but still obey a judge who sees what he sees', () => {
    const waived = { said: 'do not wait for me', at: '2027-01-01' };
    const four = (x, good) => [x, x, x, x].map((n) => round(n, good));
    expect(sensesFaults({ film: 'a', waived, rounds: four(50, 33) }, 'a')).toEqual([]);
    expect(sensesFaults({ film: 'a', waived, rounds: four(50) }, 'a')[0]).toMatch('Rebuild');
    expect(sensesFaults({ film: 'a', waived, rounds: [round(90, 33)] }, 'a')[0]).toMatch('1 of 4');
  });
  it('count only when the judge sees what the owner sees', () => {
    const rows = (good, bad) => [
      { name: 'x', owner: {}, look: 55, sound: 80 },
      { name: 'g', owner: { look: 'good', sound: 'good' }, look: good, sound: 80 },
      { name: 'b', owner: { look: 'bad', sound: 'bad' }, look: bad, sound: 30 },
    ];
    expect(tells(rows(80, 30), 'look')).toBe(true);
    expect(tells(rows(50, 45), 'look')).toBe(false);
    expect(tells(rows(80, 30).slice(0, 2), 'look')).toBe(false);
    expect(grade(rows(80, 30), 'x')).toBeCloseTo(0.75);
  });
});
