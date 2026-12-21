import { describe, expect, it } from 'vitest';
import { groupWords, type Word } from './group';

const w = (text: string, startMs: number, endMs: number): Word => ({ text, startMs, endMs });

describe('groupWords', () => {
  it('splits after four words', () => {
    const words = [
      w('a', 0, 200),
      w('b', 200, 400),
      w('c', 400, 600),
      w('d', 600, 800),
      w('e', 800, 1000),
    ];
    const pages = groupWords(words);
    expect(pages).toHaveLength(2);
    expect(pages[0].text).toBe('a b c d');
    expect(pages[1].text).toBe('e');
  });

  it('splits on a pause longer than 300 ms', () => {
    const words = [w('a', 0, 200), w('b', 200, 400), w('c', 800, 1000)];
    expect(groupWords(words)).toHaveLength(2);
  });

  it('never exceeds 1200 ms per page', () => {
    const words = [w('a', 0, 500), w('b', 500, 1000), w('c', 1000, 1500), w('d', 1500, 2000)];
    for (const page of groupWords(words)) {
      expect(page.endMs - page.startMs).toBeLessThanOrEqual(1200);
    }
  });
});
