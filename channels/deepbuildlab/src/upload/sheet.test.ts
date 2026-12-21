import { describe, expect, it } from 'vitest';
import { buildUploadSheet } from './sheet';
import type { EpisodePlan } from '../episodes/plan';

const plan = {
  id: '001',
  title: 'Your CLAUDE.md is eating your context',
  slug: 'your-claudemd-is-eating-your-context',
} as EpisodePlan;

it('builds an English upload sheet with official-account and AI disclaimers', () => {
  const md = buildUploadSheet(plan);
  expect(md).toContain('Deep Build Lab');
  expect(md).toContain('Unofficial. Not affiliated with DeepSeek.');
  expect(md).toContain('Language | English');
  expect(md).toContain('Category | Science & Technology');
  expect(md).toContain('Altered / synthetic content disclosure | Yes');
  expect(md).toContain('40 s');
  expect(md).toContain('## Instagram Reel');
  expect(md).toContain('## TikTok');
  expect(md).toContain('- [ ] Final render passes');
  expect(md).toContain('- [ ] Frame 0 is caption-free');
  expect(md).toContain('- [ ] Loop seam QA passed');
  expect(md).toContain('Captures redacted');
  expect(md).toContain('No DeepSeek/Claude logo');
  expect(md).not.toContain('Wissens-Walter');
});
