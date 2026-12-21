import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { episodePaths, resolveEpisodeSlug, slugify, stagedPath } from './paths';

describe('slugify', () => {
  it('turns English titles into stable filename slugs', () => {
    expect(slugify('Your CLAUDE.md is eating your context')).toBe(
      'your-claudemd-is-eating-your-context',
    );
    expect(slugify('Same task, 3× fewer tokens')).toBe('same-task-3-fewer-tokens');
    expect(slugify('Ärger & Öl: 100% Bizeps!')).toBe('aerger-oel-100-bizeps');
  });
});

describe('episodePaths', () => {
  it('puts human files at the episode root and machine files under work/', () => {
    const p = episodePaths('001', 'your-claudemd-is-eating-your-context');
    expect(p.dir).toBe('episodes/001-your-claudemd-is-eating-your-context');
    expect(p.script).toBe('episodes/001-your-claudemd-is-eating-your-context/script.md');
    expect(p.spokenScript).toBe('episodes/001-your-claudemd-is-eating-your-context/spoken.md');
    expect(p.prompts).toBe('episodes/001-your-claudemd-is-eating-your-context/prompts.md');
    expect(p.upload).toBe('episodes/001-your-claudemd-is-eating-your-context/upload.md');
    expect(p.final).toBe('episodes/001-your-claudemd-is-eating-your-context/final.mp4');
    expect(p.plan).toBe('episodes/001-your-claudemd-is-eating-your-context/work/plan.json');
    expect(p.previewManifest).toBe(
      'episodes/001-your-claudemd-is-eating-your-context/work/preview.json',
    );
    expect(p.stillsDir).toBe(
      'episodes/001-your-claudemd-is-eating-your-context/work/shots/stills',
    );
    expect(p.pickedShots).toBe(
      'episodes/001-your-claudemd-is-eating-your-context/work/shots/picked',
    );
    expect(p.vo).toBe('episodes/001-your-claudemd-is-eating-your-context/work/audio/vo/vo.mp3');
    expect(p.outVisual).toBe('build/out/001-visual.mp4');
  });

  it('stages logical public paths under build/public', () => {
    expect(stagedPath('public/episodes/001-test/work/shots/picked/01.png')).toBe(
      'build/public/episodes/001-test/work/shots/picked/01.png',
    );
  });
});

describe('resolveEpisodeSlug', () => {
  it('reads the slug from the episode folder name and fails for unknown ids', () => {
    const root = mkdtempSync(join(tmpdir(), 'paths-'));
    try {
      mkdirSync(join(root, 'episodes/001-your-claudemd'), { recursive: true });
      expect(resolveEpisodeSlug('001', root)).toBe('your-claudemd');

      mkdirSync(join(root, 'episodes/dry-run'), { recursive: true });
      expect(resolveEpisodeSlug('dry-run', root)).toBe('');

      expect(() => resolveEpisodeSlug('003', root)).toThrow(/no folder/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
