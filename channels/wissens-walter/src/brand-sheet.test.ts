import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';
import { buildUploadSheet } from '@youtube-factory/pipeline/upload/sheet';
import { expect, it } from 'vitest';
import config from '../pipeline.config';

const plan = {
  id: '002',
  title: 'Broses und die Kreatinisierung der Muskeln',
  slug: 'broses',
} as EpisodePlan;

it('builds a complete upload skeleton', () => {
  const md = buildUploadSheet(plan, config);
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
