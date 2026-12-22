import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateWiki } from '@youtube-factory/pipeline/wiki/validate';
import { expect, it } from 'vitest';

const dir = resolve(import.meta.dirname, '../../../channels/pumper-papst/docs/wiki');
const expected = [
  'voice/tone',
  'voice/rhythm',
  'voice/vocabulary',
  'voice/comment-format',
  'gags/wheymen',
  'gags/keine-pose-nur-hingabe',
  'gags/iss-rind-viel-rind',
  'gags/wer-leg-day-skippt',
  'gags/salat-schrumpft-den-bizeps',
  'gags/brosianer',
  'characters/noah',
  'characters/broses',
  'characters/die-pumper',
  'episodes/001-die-arche-des-bizeps',
  'episodes/002-broses-und-die-kreatinisierung-der-muskeln',
  'rules/no-self-promo',
  'rules/no-repetition',
  'rules/avoid',
];

it('docs/wiki is a conformant OKF v0.3 bundle with the expected concepts', () => {
  const report = validateWiki(dir);
  expect(report.violations).toEqual([]);
  expect(report.warnings).toEqual([]);
  const ids = report.concepts.map((c) => c.id);
  for (const id of expected) expect(ids).toContain(id);
  for (const id of expected) expect(existsSync(join(dir, `${id}.md`))).toBe(true);
  expect(
    report.concepts.every(
      (c) =>
        (c.trust === 'unverified' && c.status === 'draft') ||
        (c.trust === 'human-reviewed' && c.status === 'stable'),
    ),
  ).toBe(true);
});
