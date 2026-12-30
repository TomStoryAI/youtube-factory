import { describe, expect, it } from 'vitest';
import { again, shuffle, votes, weigh } from './jury.mjs';

describe('the blind jury', () => {
  it('takes only a complete answer', () => {
    expect(votes('Gemini hat gesagt\n\nA 47\nB 63 %\nC: 12', 3).get('C')).toBe(12);
    expect(() => votes('A 47\nC 12', 3)).toThrow('B');
  });
  it('asks again after a refusal, but not for ever', () => {
    let asked = 0;
    const answer = () => {
      if (++asked < 3) throw new Error('no numbers');
      return 'ok';
    };
    expect(again(answer)).toBe('ok');
    expect(() => again(() => votes('no', 2))).toThrow('no number');
  });
  it('mixes the films anew without losing one', () => {
    const list = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(shuffle(list, 1)).not.toEqual(shuffle(list, 2));
    expect([...shuffle(list, 1)].sort()).toEqual(list);
  });
  it('turns guesses on another scale into ours and sees luck as luck', () => {
    const real = [20, 35, 42, 48, 51, 56, 60, 66, 71, 77];
    const good = weigh(real.map((stayed, i) => ({ stayed, said: 10 + 8 * i })));
    expect(good.link).toBeCloseTo(1);
    expect(good.luck).toBeLessThan(0.01);
    expect(good.scale(82)).toBeGreaterThan(70);
    const mixed = [40, 70, 20, 60, 30, 65, 25, 55, 35, 45];
    expect(weigh(real.map((stayed, i) => ({ stayed, said: mixed[i] }))).luck).toBeGreaterThan(0.1);
  });
});
