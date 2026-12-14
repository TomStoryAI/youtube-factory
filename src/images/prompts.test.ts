import { describe, expect, it } from 'vitest';
import { episodePaths } from '../episodes/paths';
import { expectedImages, renderPromptSheet } from './prompts';
import type { EpisodePlan } from '../episodes/plan';

const suffix = 'vertical 9:16, no text';
const plan = {
  id: '002', title: 'Test', slug: 'test', imageOptions: 2, styleSuffix: suffix,
  shots: [{ id: '01', beat: 'Hook', scriptLine: 'Gott sprach', keywords: ['Gott'], prompt: `Szene. ${suffix}`, refs: [], motion: 'zoomIn' }],
} as EpisodePlan;

it('lists both options per shot with exact save paths', () => {
  const paths = episodePaths('002', 'test');
  expect(expectedImages(plan, paths).map((x) => x.path)).toEqual([
    'shots/002/raw/01a.png', 'shots/002/raw/01b.png',
  ]);
  const sheet = renderPromptSheet(plan, paths);
  expect(sheet).toContain('shots/002/raw/01a.png');
  expect(sheet).toContain('Gott sprach');
  expect(sheet).toContain('vertical 9:16, no text');
});
