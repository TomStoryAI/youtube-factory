import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { episodePaths, resolveEpisodeSlug, slugify, stagedPath } from './paths';

describe('slugify', () => {
  it('keeps German titles readable in filenames', () => {
    expect(slugify('Die Arche des Bizeps')).toBe('die-arche-des-bizeps');
    expect(slugify('Broses und die Kreatinisierung der Muskeln'))
      .toBe('broses-und-die-kreatinisierung-der-muskeln');
    expect(slugify('Ärger & Öl: 100% Bizeps!')).toBe('aerger-oel-100-bizeps');
  });
});

describe('episodePaths', () => {
  it('puts human files at the episode root and machine files under work/', () => {
    const p = episodePaths('001', 'die-arche-des-bizeps');
    expect(p.dir).toBe('episodes/001-die-arche-des-bizeps');
    expect(p.script).toBe('episodes/001-die-arche-des-bizeps/script.md');
    expect(p.spokenScript).toBe('episodes/001-die-arche-des-bizeps/spoken.md');
    expect(p.prompts).toBe('episodes/001-die-arche-des-bizeps/prompts.md');
    expect(p.upload).toBe('episodes/001-die-arche-des-bizeps/upload.md');
    expect(p.final).toBe('episodes/001-die-arche-des-bizeps/final.mp4');
    expect(p.plan).toBe('episodes/001-die-arche-des-bizeps/work/plan.json');
    expect(p.rawShots).toBe('episodes/001-die-arche-des-bizeps/work/shots/raw');
    expect(p.vo).toBe('episodes/001-die-arche-des-bizeps/work/audio/vo/vo.mp3');
    expect(p.outVisual).toBe('build/out/001-visual.mp4');
  });

  it('stages logical public paths under build/public', () => {
    expect(stagedPath('public/episodes/002-test/work/shots/picked/01.png'))
      .toBe('build/public/episodes/002-test/work/shots/picked/01.png');
  });
});

describe('resolveEpisodeSlug', () => {
  it('reads the slug from the episode folder name and fails for unknown ids', () => {
    const root = mkdtempSync(join(tmpdir(), 'paths-'));
    try {
      mkdirSync(join(root, 'episodes/002-broses'), { recursive: true });
      expect(resolveEpisodeSlug('002', root)).toBe('broses');

      mkdirSync(join(root, 'episodes/dry-run'), { recursive: true });
      expect(resolveEpisodeSlug('dry-run', root)).toBe('');

      expect(() => resolveEpisodeSlug('003', root)).toThrow(/no folder/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
