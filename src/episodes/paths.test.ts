import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { episodePaths, resolveEpisodeSlug, slugify } from './paths';

describe('slugify', () => {
  it('keeps German titles readable in filenames', () => {
    expect(slugify('Die Arche des Bizeps')).toBe('die-arche-des-bizeps');
    expect(slugify('Broses und die Kreatinisierung der Muskeln'))
      .toBe('broses-und-die-kreatinisierung-der-muskeln');
    expect(slugify('Ärger & Öl: 100% Bizeps!')).toBe('aerger-oel-100-bizeps');
  });
});

describe('episodePaths', () => {
  it('keeps episode 001 output names exactly as before', () => {
    const p = episodePaths('001', 'die-arche-des-bizeps');
    expect(p.final).toBe('renders/001/die-arche-des-bizeps_v1.mp4');
    expect(p.outVisual).toBe('out/001-visual.mp4');
    expect(p.plan).toBe('episodes/001/plan.json');
    expect(p.rawShots).toBe('shots/001/raw');
    expect(p.vo).toBe('audio/001/vo/vo.mp3');
  });
});

describe('resolveEpisodeSlug', () => {
  it('prefers plan.slug, then the manifest title, then fails', () => {
    const root = mkdtempSync(join(tmpdir(), 'paths-'));
    try {
      mkdirSync(join(root, 'episodes/002'), { recursive: true });
      writeFileSync(join(root, 'episodes/002/plan.json'), JSON.stringify({ slug: 'from-plan' }));
      expect(resolveEpisodeSlug('002', root)).toBe('from-plan');

      mkdirSync(join(root, 'episodes/001'), { recursive: true });
      writeFileSync(join(root, 'episodes/001/episode.json'), JSON.stringify({ title: 'Die Arche des Bizeps' }));
      expect(resolveEpisodeSlug('001', root)).toBe('die-arche-des-bizeps');

      expect(() => resolveEpisodeSlug('003', root)).toThrow(/no plan\.json or episode\.json/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
