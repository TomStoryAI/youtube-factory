import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';
import { buildUploadSheet } from '@youtube-factory/pipeline/upload/sheet';
import { expect, it } from 'vitest';
import config from '../pipeline.config';

const plan = {
  id: '002',
  title: 'Broses und die Kreatinisierung der Muskeln',
  slug: 'broses',
} as EpisodePlan;

it('builds the pumper-papst upload skeleton', () => {
  const md = buildUploadSheet(plan, config);
  expect(md).toContain('# Broses und die Kreatinisierung der Muskeln — Upload Sheet');
  expect(md).toContain('Predigt 002');
  expect(md).toContain('Pumper Papstes');
  expect(md).toContain('#PumperPapst');
  expect(md).toContain('Die Fibel');
  expect(md).toContain('≤60 s');
  expect(md).not.toContain('Wissens-Walter');
});
