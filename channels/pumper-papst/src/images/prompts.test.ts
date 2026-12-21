import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { episodePaths } from '../episodes/paths';
import type { EpisodePlan } from '../episodes/plan';
import { expectedImages, renderPromptSheet, verifyImages } from './prompts';

const suffix = 'vertical 9:16, no text';
const plan = {
  id: '002',
  title: 'Test',
  slug: 'test',
  imageOptions: 2,
  styleSuffix: suffix,
  shots: [
    {
      id: '01',
      beat: 'Hook',
      scriptLine: 'Gott sprach',
      keywords: ['Gott'],
      prompt: `Szene. ${suffix}`,
      refs: [],
      motion: 'zoomIn',
    },
  ],
} as unknown as EpisodePlan;

it('lists both options per shot with exact save paths', () => {
  const paths = episodePaths('002', 'test');
  expect(expectedImages(plan, paths).map((x) => x.path)).toEqual([
    'episodes/002-test/work/shots/raw/01a.png',
    'episodes/002-test/work/shots/raw/01b.png',
  ]);
  const sheet = renderPromptSheet(plan, paths);
  expect(sheet).toContain('episodes/002-test/work/shots/raw/01a.png');
  expect(sheet).toContain('Gott sprach');
  expect(sheet).toContain('vertical 9:16, no text');
});

it('accepts jpg variants and reports missing shots', () => {
  const root = mkdtempSync(join(tmpdir(), 'imgs-'));
  try {
    const paths = episodePaths('002', 'test', root);
    mkdirSync(paths.rawShots, { recursive: true });
    writeFileSync(join(paths.rawShots, '01a.jpg'), 'x');
    expect(verifyImages(plan, paths, 2)).toEqual({ present: 1, missing: ['01b'] });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
