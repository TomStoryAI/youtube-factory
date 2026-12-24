import { episodePaths } from '@youtube-factory/pipeline/episodes/paths';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';
import { describe, expect, it } from 'vitest';
import config from '../../pipeline.config';
import { escapeHtml, renderEpisodeContactHtml } from './episode-sheet';
import { previewManifestFor } from './preview';

const plan = {
  id: '005',
  title: 'Kitzeln & Co',
  slug: 'warum-du-dich-nicht-selbst-kitzeln-kannst',
  sourceScript: 'script.md',
  script: 'spoken.md',
  targetDuration: 48,
  imageOptions: 1,
  styleSuffix: '',
  refs: {},
  audio: { vo: 'vo.mp3', sfxDir: 'sfx' },
  shots: [
    {
      id: '01',
      beat: 'Hook',
      scriptLine: 'Kitzel dich selbst. Es kitzelt nicht.',
      keywords: ['Kitzel'],
      source: 'scene',
      prompt: '',
      refs: [],
      motion: 'static',
      scene: {
        kind: 'walter',
        props: { act: 'tickle', lines: ['Kitzel dich selbst.'], highlightIndex: 0 },
      },
      sfx: [{ cue: 'feather-swoosh', at: '+0' }],
    },
    {
      id: '02',
      beat: 'Alltag',
      scriptLine: 'Fremde Finger kitzeln sofort.',
      keywords: ['Fremde'],
      source: 'scene',
      prompt: '',
      refs: [],
      motion: 'static',
      scene: {
        kind: 'walter',
        props: {
          act: 'tickleCompare',
          lines: ['Fremde Finger kitzeln sofort.'],
          items: [
            { label: 'Fremde Finger', value: 'sofort', amount: 100 },
            { label: 'Eigene Hand', value: 'fast nichts', amount: 12 },
          ],
        },
      },
      durationHint: 4,
    },
  ],
} as unknown as EpisodePlan;

describe('episode contact sheet', () => {
  it('escapes html', () => {
    expect(escapeHtml('<b>"x" & \'y\'</b>')).toBe(
      '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;',
    );
  });

  it('renders one card per shot and loops clips only when a preview exists', () => {
    const html = renderEpisodeContactHtml(
      plan,
      { '01': 'stills/01.png', '02': 'stills/02.png' },
      { src: 'stills/preview.mp4', ranges: { '01': [0, 2.48], '02': [2.48, 6.52] } },
    );
    expect(html).toContain('Kitzeln &amp; Co — G2 contact sheet');
    expect(html).toContain('class="clip"');
    expect(html).toContain('data-start="0"');
    expect(html).toContain('data-end="2.48"');
    expect(html).toContain('data-start="2.48"');
    expect(html).toContain('data-end="6.52"');
    expect(html).toContain('feather-swoosh');
    expect(html).toContain('<script>');

    const stills = renderEpisodeContactHtml(plan, { '01': 'stills/01.png' });
    expect(stills).toContain('<img');
    expect(stills).not.toContain('<script>');
  });
});

describe('preview manifest choice', () => {
  const paths = episodePaths('005', plan.slug);

  it('uses the real caption-anchored timeline when captions exist', () => {
    const choice = previewManifestFor(plan, paths, config);
    expect(choice.withCaptions).toBe(true);
    expect(choice.manifest.shots).toHaveLength(3);
    expect(choice.manifest.shots[0].end).toBe(2.48);
    expect(choice.manifest.shots[2].id).toBe('02-loop');
    expect(choice.manifest.captionsFile).toBe(paths.captions);
  });

  it('falls back to the caption-free durationHint preview when captions are missing', () => {
    const choice = previewManifestFor(
      plan,
      { ...paths, captions: 'episodes/005-missing/work/captions.json' },
      config,
    );
    expect(choice.withCaptions).toBe(false);
    expect(choice.manifest.captionsFile).toBeUndefined();
    expect(choice.manifest.shots[0].start).toBe(0);
  });
});
