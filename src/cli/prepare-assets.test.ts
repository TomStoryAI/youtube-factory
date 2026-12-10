import { describe, expect, it } from 'vitest';
import { parseEpisode } from '../episodes/schema';
import { prepareAssets } from './prepare-assets';

const base = {
  id: '001',
  title: 'Die Arche des Bizeps',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/audio/001/vo/vo.mp3',
};

describe('prepareAssets', () => {
  it('throws with the missing shot id', () => {
    const episode = parseEpisode({
      ...base,
      shots: [
        { id: '07', start: 0, end: 3, image: 'public/shots/001/picked/07.png', motion: { type: 'zoomIn' } },
      ],
    });

    expect(() => prepareAssets(episode)).toThrow(/07/);
  });
});
