import { describe, expect, it } from 'vitest';
import { buildUploadSheet } from './sheet';
import type { EpisodePlan } from '../episodes/plan';

const plan = {
  id: '002', title: 'Broses und die Kreatinisierung der Muskeln', slug: 'broses',
} as EpisodePlan;

it('builds a complete upload skeleton', () => {
  const md = buildUploadSheet(plan);
  expect(md).toContain('# Broses und die Kreatinisierung der Muskeln — Upload Sheet');
  expect(md).toContain('## Title (pick one, <=100 chars)');
  expect(md).toContain('## Settings');
  expect(md).toContain('- [ ] Final render passes');
  expect(md).toContain('Wissens-Walter #002');
  expect(md).toContain('≤55 s');
  expect(md).toContain('## Instagram Reel');
  expect(md).toContain('## TikTok');
  expect(md).toContain('**Caption:**');
  expect(md).not.toContain('die-arche-des-bizeps');
});
