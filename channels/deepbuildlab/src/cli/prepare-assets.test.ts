import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseEpisode } from '../episodes/schema';
import { assertProductionCaptions, prepareAssets } from './prepare-assets';

const base = {
  id: '001',
  title: 'Your CLAUDE.md is eating your context',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/episodes/001-test/work/audio/vo/vo.mp3',
  captionsFile: 'episodes/001-test/work/captions.json',
};

const episode = parseEpisode({
  ...base,
  shots: [
    {
      id: '01',
      start: 0,
      end: 3,
      scene: { kind: 'statement', props: { eyebrow: 'e', tag: 't', lines: ['One idea.'] } },
      motion: { type: 'static' },
    },
    {
      id: '02',
      start: 3,
      end: 6,
      image: 'public/episodes/001-test/work/shots/picked/02.png',
      motion: { type: 'zoomIn' },
    },
  ],
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'prepare-'));
  mkdirSync(join(root, 'episodes/001-test/work/shots/picked'), { recursive: true });
  mkdirSync(join(root, 'episodes/001-test/work/audio/vo'), { recursive: true });
  writeFileSync(join(root, 'episodes/001-test/work/shots/picked/02.png'), 'png');
  writeFileSync(join(root, 'episodes/001-test/work/audio/vo/vo.mp3'), 'mp3');
  writeFileSync(
    join(root, 'episodes/001-test/work/captions.json'),
    JSON.stringify([{ text: 'a', startMs: 0, endMs: 500, tokens: [] }]),
  );
  return root;
}

describe('prepareAssets', () => {
  it('copies capture, VO and captions and skips the scene shot', () => {
    const root = fixture();
    try {
      const prepared = prepareAssets(episode, root);
      expect(prepared).toEqual([
        'public/episodes/001-test/work/shots/picked/02.png',
        'public/episodes/001-test/work/audio/vo/vo.mp3',
        'public/episodes/001-test/work/captions.json',
      ]);
      expect(prepared.join('\n')).not.toMatch(/\b01\b/);
      expect(
        existsSync(join(root, 'build/public/episodes/001-test/work/shots/picked/02.png')),
      ).toBe(true);
      expect(existsSync(join(root, 'build/public/episodes/001-test/work/audio/vo/vo.mp3'))).toBe(
        true,
      );
      expect(existsSync(join(root, 'build/public/episodes/001-test/work/captions.json'))).toBe(
        true,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('throws with the missing shot id when a capture is absent', () => {
    const root = mkdtempSync(join(tmpdir(), 'prepare-missing-'));
    try {
      expect(() => prepareAssets(episode, root)).toThrow(/missing asset for shot 02/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('assertProductionCaptions', () => {
  it('rejects a missing or empty caption file and accepts pages', () => {
    const dir = mkdtempSync(join(tmpdir(), 'captions-'));
    try {
      expect(() => assertProductionCaptions(undefined)).toThrow(/caption/i);

      const empty = join(dir, 'empty.json');
      writeFileSync(empty, '[]');
      expect(() => assertProductionCaptions(empty)).toThrow(/caption/i);

      const pages = join(dir, 'pages.json');
      writeFileSync(pages, JSON.stringify([{ text: 'a', startMs: 0, endMs: 500, tokens: [] }]));
      expect(() => assertProductionCaptions(pages)).not.toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
