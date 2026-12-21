import { expect, it } from 'vitest';
import { alignWords, splitScript } from './align';
import type { Word } from './group';

const w = (text: string, startMs: number, endMs: number): Word => ({ text, startMs, endMs });

it('keeps script text and heard timing', () => {
  const out = alignWords(
    splitScript('Gott sprach zu Noah'),
    [w('Gott', 0, 300), w('sprach', 300, 800), w('zu', 800, 950), w('Noah', 950, 1400)],
    1400,
  );
  expect(out.map((x) => x.text)).toEqual(['Gott', 'sprach', 'zu', 'Noah']);
  expect(out[3]).toMatchObject({ startMs: 950, endMs: 1400 });
});

it('lets the script win a one-word mishearing', () => {
  const out = alignWords(
    splitScript('Salat schrumpft den Bizeps'),
    [w('Salat', 0, 400), w('schrumpft', 400, 900), w('den', 900, 1100), w('Bezeps', 1100, 1600)],
    1600,
  );
  expect(out.map((x) => x.text)).toEqual(['Salat', 'schrumpft', 'den', 'Bizeps']);
  expect(out[3]).toMatchObject({ startMs: 1100, endMs: 1600 });
});

it('drops extra heard words and interpolates missing ones', () => {
  const extra = alignWords(
    splitScript('Gott sprach zu Noah'),
    [
      w('Gott', 0, 300),
      w('äh', 300, 400),
      w('sprach', 400, 800),
      w('zu', 800, 950),
      w('Noah', 950, 1400),
    ],
    1400,
  );
  expect(extra.map((x) => x.text)).not.toContain('äh');
  expect(extra).toHaveLength(4);

  const missing = alignWords(
    splitScript('Gott sprach zu Noah'),
    [w('Gott', 0, 300), w('sprach', 300, 800), w('Noah', 950, 1400)],
    1400,
  );
  expect(missing).toHaveLength(4);
  for (let i = 1; i < missing.length; i++) {
    expect(missing[i].startMs).toBeGreaterThanOrEqual(missing[i - 1].startMs);
    expect(missing[i].endMs).toBeGreaterThanOrEqual(missing[i].startMs);
  }
});

it('spreads everything when nothing matches', () => {
  const out = alignWords(splitScript('eins zwei drei'), [w('völlig', 0, 100)], 3000);
  expect(out.map((x) => x.text)).toEqual(['eins', 'zwei', 'drei']);
  expect(out[0].startMs).toBe(0);
  expect(out[2].endMs).toBe(3000);
});
