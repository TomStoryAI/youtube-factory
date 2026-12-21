import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// join is used for the temp root only.
import { episodePaths } from './paths';
import type { EpisodePlan } from './plan';
import { missingCaptures, renderShotSheet } from './shot-sheet';

const plan = {
  id: '001',
  title: 'Your CLAUDE.md is eating your context',
  slug: 'test',
  sourceScript: 'episodes/001-test/script.md',
  script: 'episodes/001-test/spoken.md',
  targetDuration: 30,
  audio: { vo: 'episodes/001-test/work/audio/vo/raw.mp3', sfxDir: 'episodes/001-test/work/audio/sfx' },
  shots: [
    {
      id: '01',
      beat: 'Hook',
      scriptLine: 'Your CLAUDE.md is eating your context.',
      keywords: ['claude'],
      source: 'scene',
      scene: {
        kind: 'hook',
        props: {
          eyebrow: '01 · The hook',
          tag: 'Real run',
          terminal: ['$ claude'],
          lines: ['Your CLAUDE.md', 'is eating your context.'],
        },
      },
      durationHint: 3,
      sfx: [{ cue: 'keyboard-clack', at: '+0.05' }],
    },
    {
      id: '02',
      beat: 'Proof',
      scriptLine: 'Measured in one real run.',
      keywords: ['measured'],
      source: 'scene',
      scene: {
        kind: 'terminal',
        props: {
          eyebrow: '02 · The proof',
          tag: 'Real run',
          title: 'claude code',
          lines: [{ segments: [{ text: '› read CLAUDE.md' }], atMs: 0 }],
        },
      },
      durationHint: 2.6,
    },
    {
      id: '03',
      beat: 'Capture',
      scriptLine: 'Look at the terminal.',
      keywords: ['terminal'],
      source: 'capture',
      durationHint: 2.4,
    },
  ],
  audio2: undefined,
} as unknown as EpisodePlan;

describe('renderShotSheet', () => {
  it('lists every shot, its source and scene JSON, and capture requirements', () => {
    const md = renderShotSheet(plan);
    expect(md).toContain('02');
    expect(md).toContain('"kind": "terminal"');
    expect(md).toContain('picked/03.png');
    expect(md).toContain('redact');
    expect(md).toContain('keyboard-clack');
    expect(md).toContain('hook');
  });
});

describe('missingCaptures', () => {
  it('reports capture shots without a picked PNG and ignores scene shots', () => {
    const root = mkdtempSync(join(tmpdir(), 'captures-'));
    try {
      const paths = episodePaths('001', 'test', root);
      mkdirSync(paths.pickedShots, { recursive: true });
      expect(missingCaptures(plan, paths)).toEqual([`${paths.pickedShots}/03.png`]);
      writeFileSync(`${paths.pickedShots}/03.png`, 'png');
      expect(missingCaptures(plan, paths)).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
