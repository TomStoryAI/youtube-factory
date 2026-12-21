import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';
import { describe, expect, it } from 'vitest';
import { renderEpisodeContactHtml } from './episode-sheet';

const plan = {
  id: '001',
  title: 'Your CLAUDE.md is eating your context',
  slug: 'test',
  shots: [
    {
      id: '01',
      beat: 'Hook',
      scriptLine: 'Your <CLAUDE.md> is eating your context.',
      keywords: ['claude'],
      source: 'scene',
      scene: {
        kind: 'terminal',
        props: {
          eyebrow: '01 · The hook',
          tag: 'Real run',
          title: 'claude code',
          lines: [{ segments: [{ text: '$ claude' }], atMs: 0 }],
        },
      },
      durationHint: 3,
    },
    {
      id: '03',
      beat: 'Capture',
      scriptLine: 'Look & see.',
      keywords: ['see'],
      source: 'capture',
      durationHint: 2.5,
    },
  ],
} as unknown as EpisodePlan;

describe('renderEpisodeContactHtml', () => {
  it('renders one card per shot with still/picked image and escapes script text', () => {
    const html = renderEpisodeContactHtml(plan, { '01': 'stills/01.png' });
    expect(html).toContain('stills/01.png');
    expect(html).toContain('picked/03.png');
    expect(html).toContain('&lt;CLAUDE.md&gt;');
    expect(html).toContain('Look &amp; see.');
    expect(html).toContain('terminal');
    expect(html).toContain('capture');
    expect(html).toContain('01');
    expect(html).toContain('03');
    expect(html).not.toMatch(/https?:\/\//);
  });
});
