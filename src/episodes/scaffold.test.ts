import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scaffoldEpisode } from './scaffold';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'scaffold-'));
  mkdirSync(join(root, 'bible'), { recursive: true });
  mkdirSync(join(root, 'audio/library/sfx'), { recursive: true });
  mkdirSync(join(root, 'audio/library/music'), { recursive: true });
  writeFileSync(join(root, 'bible/look.md'), '```\nvertical 9:16, no text\n```\n');
  writeFileSync(join(root, 'audio/library/sfx/slap.mp3'), 'x');
  writeFileSync(join(root, 'audio/library/sfx/SOURCES.md'), 'sources');
  writeFileSync(join(root, 'audio/library/music/organ.mp3'), 'y');
  return root;
}

describe('scaffoldEpisode', () => {
  it('creates the episode tree, templates, and library copies', () => {
    const root = fixture();
    try {
      const { paths, created } = scaffoldEpisode({ id: '002', title: 'Neue Predigt', root });
      expect(paths.slug).toBe('neue-predigt');
      for (const file of [paths.script, paths.spokenScript, paths.plan, paths.upload, 'audio/002/sfx/slap.mp3', 'audio/002/music/organ.mp3']) {
        expect(existsSync(join(root, file))).toBe(true);
      }
      expect(created.length).toBeGreaterThan(0);
      expect(readFileSync(join(root, paths.plan), 'utf8')).toContain('vertical 9:16, no text');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('Neue Predigt');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('refuses an existing episode and force never deletes', () => {
    const root = fixture();
    try {
      scaffoldEpisode({ id: '002', title: 'Neue Predigt', root });
      writeFileSync(join(root, 'audio/002/sfx/keep.mp3'), 'keep');
      expect(() => scaffoldEpisode({ id: '002', title: 'Neue Predigt', root })).toThrow(/exists/i);
      scaffoldEpisode({ id: '002', title: 'Neue Predigt', root, force: true });
      expect(existsSync(join(root, 'audio/002/sfx/keep.mp3'))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('copies the least-used music bed', () => {
    const root = fixture();
    try {
      writeFileSync(join(root, 'audio/library/music/piano.mp3'), 'z');
      mkdirSync(join(root, 'audio/005/music'), { recursive: true });
      writeFileSync(join(root, 'audio/005/music/organ.mp3'), 'used');
      const { paths } = scaffoldEpisode({ id: '002', title: 'Neue Predigt', root });
      const plan = JSON.parse(readFileSync(join(root, paths.plan), 'utf8'));
      expect(plan.audio.music).toBe('audio/002/music/piano.mp3');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
