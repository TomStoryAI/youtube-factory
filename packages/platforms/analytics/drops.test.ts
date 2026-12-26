import { describe, expect, it } from 'vitest';
import { biggestDrops, type RetentionPoint, rankAt, saidBetween, watchedAt } from './drops';

// Curve of Clanker Studio 001 as YouTube Studio showed it on 2026-12-26 (42 s, 310 engaged views).
const CLANKER_001 =
  '125 124 120 115 112 108 108 106 105 105 103 99 96 92 86 82 80 78 77 75 73 72 72 72 70 66 64 62 61 58 56 55 54 53 53 52 50 48 48 48 47 47 45 44 44 44 44 44 44 44 45 44 45 44 44 44 43 43 43 42 40 40 40 39 39 39 39 38 38 37 37 37 37 37 37 37 37 37 37 37 37 36 36 36 36 36 36 35 35 34 34 33 32 31 31 30 29 29 27 27';
const curve = (text: string): RetentionPoint[] =>
  text.split(' ').map((value, i) => ({ ratio: (i + 1) / 100, watched: Number(value) / 100 }));
const captions = [
  { text: "there's a catch.", startMs: 1900, endMs: 3000 },
  { text: 'Blender is the giant', startMs: 4200, endMs: 6000 },
  { text: 'eleven parts.', startMs: 18000, endMs: 19000 },
];

describe('biggestDrops', () => {
  it('finds the introduction as the place where viewers left', () => {
    const [first, ...rest] = biggestDrops(curve(CLANKER_001), 42, captions);
    expect(first.fromSec).toBeGreaterThan(3);
    expect(first.toSec).toBeLessThan(8);
    expect(first.lost).toBeGreaterThan(20);
    expect(first.said).toBe('Blender is the giant');
    for (const drop of rest) {
      expect(drop.lost).toBeLessThanOrEqual(first.lost);
      expect(drop.toSec <= first.fromSec || drop.fromSec >= first.toSec).toBe(true);
    }
  });

  it('ignores the fall at the very end', () => {
    const flat = Array.from({ length: 100 }, (_, i) => (i < 96 ? 90 : 10)).join(' ');
    expect(biggestDrops(curve(flat), 30)).toEqual([]);
  });

  it('returns nothing without a curve', () => {
    expect(biggestDrops([], 30)).toEqual([]);
    expect(watchedAt([], 30, 3)).toBe(0);
  });
});

it('reads the audience at a second and the words of a window', () => {
  expect(watchedAt(curve(CLANKER_001), 42, 3)).toBe(106);
  expect(saidBetween(captions, 2.5, 5)).toBe("there's a catch. Blender is the giant");
});

it('ranks the curve against similar videos', () => {
  const points = [
    { ratio: 0.5, watched: 1, relative: 0.316 },
    { ratio: 1, watched: 0.5, relative: 0.6 },
  ];
  expect(rankAt(points, 10, 5)).toBe(32);
  expect(rankAt([], 10, 5)).toBeNull();
});
