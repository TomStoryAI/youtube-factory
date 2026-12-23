import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';
import { buildUploadSheet } from '@youtube-factory/pipeline/upload/sheet';
import { describe, expect, it } from 'vitest';
import config from '../pipeline.config';

const capturePlan = {
  id: '002',
  title: 'A test episode',
  slug: 'a-test-episode',
  shots: [
    {
      id: '01',
      beat: 'Hook',
      scriptLine: 'One line.',
      keywords: ['one'],
      source: 'capture',
      prompt: '',
      refs: [],
      motion: 'zoomIn',
    },
  ],
} as unknown as EpisodePlan;

describe('deepbuildlab brand', () => {
  it('builds the English upload sheet with Deep Build Lab contract lines', () => {
    const md = buildUploadSheet(capturePlan, config);
    expect(md).toContain('Deep Build Lab Upload Sheet');
    expect(md).toContain('Deep Build Lab #002');
    expect(md).toContain('Unofficial. Not affiliated with DeepSeek or Anthropic.');
    expect(md).toContain('No DeepSeek, Claude or Anthropic logo');
    expect(md).not.toContain('mascot');
    expect(md).toContain('<=40 s');
    expect(md).toContain('Loop seam QA passed');
    expect(md).not.toContain('Wissens-Walter');
  });

  it('scaffolds an English episode skeleton', () => {
    // The scaffold itself is covered via pipeline tests; here we assert the brand copy.
    const tpl = config.brand.scaffold({
      id: '003',
      title: 'Test Title',
      slug: 'test-title',
      styleSuffix: '',
    });
    expect(tpl.script).toContain('**Episode 003**');
    expect(tpl.script).toContain('English · Deep Build Lab');
    expect(tpl.script).toContain('Deep Dive');
    expect(tpl.spokenScript).toContain('Spoken Script');
  });

  it('uses English Whisper language and 40 s format flags', () => {
    expect(config.format.whisperLanguage).toBe('en');
    expect(config.format.maxEpisodeSec).toBe(40);
    expect(config.format.scenes).toBe(true);
    expect(config.format.promptBased).toBe(false);
    expect(config.format.loopSeamQa).toBe(true);
  });
});
