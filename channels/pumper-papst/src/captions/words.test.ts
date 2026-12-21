import { describe, expect, it } from 'vitest';
import { tokensToWords, type RawToken } from './words';

const tok = (text: string, from: number, to: number): RawToken => ({
  text,
  offsets: { from, to },
});

describe('tokensToWords', () => {
  it('merges subword tokens into whole words', () => {
    const words = tokensToWords([tok(' Bez', 0, 100), tok('eps', 100, 200)]);
    expect(words).toHaveLength(1);
    expect(words[0]).toEqual({ text: 'Bezeps', startMs: 0, endMs: 200 });
  });

  it('strips quotes at word edges', () => {
    const words = tokensToWords([tok(' "Noah,', 0, 100), tok(' Arche"', 200, 300)]);
    expect(words.map((word) => word.text)).toEqual(['Noah,', 'Arche']);
  });

  it('leaves misheard words unchanged for script alignment to fix', () => {
    const words = tokensToWords([
      tok(' legday', 0, 100),
      tok(' skipt,', 200, 300),
      tok(' pumpt', 400, 500),
    ]);
    expect(words.map((word) => word.text)).toEqual(['legday', 'skipt,', 'pumpt']);
  });

  it('drops special tokens', () => {
    expect(tokensToWords([tok('[_BEG_]', 0, 10), tok(' Gott', 10, 100)])).toHaveLength(1);
  });
});
