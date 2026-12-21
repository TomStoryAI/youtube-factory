import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseEpisode } from '../episodes/schema';
import { assertProductionCaptions, prepareAssets } from './prepare-assets';

const base = {
  id: '001',
  title: 'Die Arche des Bizeps',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/episodes/001-die-arche-des-bizeps/work/audio/vo/vo.mp3',
};

describe('prepareAssets', () => {
  it('throws with the missing shot id', () => {
    const episode = parseEpisode({
      ...base,
      shots: [
        {
          id: '99',
          start: 0,
          end: 3,
          image: 'public/episodes/001-die-arche-des-bizeps/work/shots/picked/99.png',
          motion: { type: 'zoomIn' },
        },
      ],
    });

    expect(() => prepareAssets(episode)).toThrow(/99/);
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
