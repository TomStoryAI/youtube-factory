import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scaffoldEpisode } from '@youtube-factory/pipeline/episodes/scaffold';
import { describe, expect, it } from 'vitest';
import config from '../pipeline.config';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'scaffold-'));
  mkdirSync(join(root, 'content/bible'), { recursive: true });
  mkdirSync(join(root, 'content/library/audio/sfx'), { recursive: true });
  mkdirSync(join(root, 'content/library/audio/music'), { recursive: true });
  writeFileSync(join(root, 'content/bible/look.md'), '```\nvertical 9:16, no text\n```\n');
  writeFileSync(join(root, 'content/library/audio/sfx/slap.mp3'), 'x');
  writeFileSync(join(root, 'content/library/audio/sfx/SOURCES.md'), 'sources');
  writeFileSync(join(root, 'content/library/audio/music/organ.mp3'), 'y');
  return root;
}

describe('scaffoldEpisode', () => {
  it('creates the episode tree, templates, and library copies', () => {
    const root = fixture();
    try {
      const { paths, created } = scaffoldEpisode({
        id: '002',
        title: 'Neue Predigt',
        root,
        config,
      });
      expect(paths.slug).toBe('neue-predigt');
      expect(paths.dir).toBe('episodes/002-neue-predigt');
      for (const file of [
        paths.script,
        paths.spokenScript,
        paths.plan,
        paths.upload,
        `${paths.dir}/work/audio/sfx/slap.mp3`,
        `${paths.dir}/work/audio/music/organ.mp3`,
      ]) {
        expect(existsSync(join(root, file))).toBe(true);
      }
      expect(created.length).toBeGreaterThan(0);
      const plan = JSON.parse(readFileSync(join(root, paths.plan), 'utf8'));
      expect(plan.shots).toEqual([]);
      expect(plan.styleSuffix).toBeUndefined();
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('Neue Predigt');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('content/bible/look.md');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('Mid-Century Motion');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('kind: "walter"');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('refuses an existing episode and force never deletes', () => {
    const root = fixture();
    try {
      const { paths } = scaffoldEpisode({ id: '002', title: 'Neue Predigt', root, config });
      writeFileSync(join(root, paths.sfxDir, 'keep.mp3'), 'keep');
      expect(() => scaffoldEpisode({ id: '002', title: 'Neue Predigt', root })).toThrow(/exists/i);
      scaffoldEpisode({ id: '002', title: 'Neue Predigt', root, force: true, config });
      expect(existsSync(join(root, paths.sfxDir, 'keep.mp3'))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('copies the least-used music bed', () => {
    const root = fixture();
    try {
      writeFileSync(join(root, 'content/library/audio/music/piano.mp3'), 'z');
      mkdirSync(join(root, 'episodes/005-alt/work/audio/music'), { recursive: true });
      writeFileSync(join(root, 'episodes/005-alt/work/audio/music/organ.mp3'), 'used');
      const { paths } = scaffoldEpisode({ id: '002', title: 'Neue Predigt', root, config });
      const plan = JSON.parse(readFileSync(join(root, paths.plan), 'utf8'));
      expect(plan.audio.music).toBe('episodes/002-neue-predigt/work/audio/music/piano.mp3');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
