import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { scaffoldEpisode } from './scaffold';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'dbl-scaffold-'));
  mkdirSync(join(root, 'content/bible'), { recursive: true });
  mkdirSync(join(root, 'content/library/audio/sfx'), { recursive: true });
  mkdirSync(join(root, 'content/library/audio/music'), { recursive: true });
  writeFileSync(join(root, 'content/bible/look.md'), '# Look\n\nPine & Paper.\n');
  writeFileSync(join(root, 'content/library/audio/sfx/glint.mp3'), 'x');
  writeFileSync(join(root, 'content/library/audio/sfx/SOURCES.md'), 'sources');
  writeFileSync(join(root, 'content/library/audio/music/pulse.mp3'), 'y');
  return root;
}

describe('scaffoldEpisode', () => {
  it('scaffolds the English 30 s plan shell and copies the least-used music bed', () => {
    const root = fixture();
    try {
      const { paths, created } = scaffoldEpisode({ id: '001', title: 'Test Episode', root });
      const plan = JSON.parse(readFileSync(join(root, paths.plan), 'utf8'));
      expect(plan.targetDuration).toBe(30);
      expect(plan.shots).toEqual([]);
      expect(plan.audio.music).toBe('episodes/001-test-episode/work/audio/music/pulse.mp3');
      expect(plan.audio.vo).toBe('episodes/001-test-episode/work/audio/vo/raw.mp3');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('25–40 s');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('English');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('Deep Build Lab');
      expect(readFileSync(join(root, paths.upload), 'utf8')).toContain(
        'Unofficial. Not affiliated with DeepSeek.',
      );
      for (const file of [
        paths.script,
        paths.spokenScript,
        paths.plan,
        paths.upload,
        `${paths.sfxDir}/glint.mp3`,
        `${paths.sfxDir}/SOURCES.md`,
        `${paths.musicDir}/pulse.mp3`,
        paths.stillsDir,
      ]) {
        expect(existsSync(join(root, file))).toBe(true);
      }
      expect(created.length).toBeGreaterThan(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('refuses an existing episode and force never deletes', () => {
    const root = fixture();
    try {
      const { paths } = scaffoldEpisode({ id: '001', title: 'Test Episode', root });
      writeFileSync(join(root, paths.sfxDir, 'keep.mp3'), 'keep');
      expect(() => scaffoldEpisode({ id: '001', title: 'Test Episode', root })).toThrow(/exists/i);
      scaffoldEpisode({ id: '001', title: 'Test Episode', root, force: true });
      expect(existsSync(join(root, paths.sfxDir, 'keep.mp3'))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('copies the least-used music bed', () => {
    const root = fixture();
    try {
      writeFileSync(join(root, 'content/library/audio/music/lab-pulse.mp3'), 'z');
      mkdirSync(join(root, 'episodes/005-alt/work/audio/music'), { recursive: true });
      writeFileSync(join(root, 'episodes/005-alt/work/audio/music/pulse.mp3'), 'used');
      const { paths } = scaffoldEpisode({ id: '001', title: 'Test Episode', root });
      const plan = JSON.parse(readFileSync(join(root, paths.plan), 'utf8'));
      expect(plan.audio.music).toBe('episodes/001-test-episode/work/audio/music/lab-pulse.mp3');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
