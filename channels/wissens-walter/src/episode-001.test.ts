import { parseEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { expect, it } from 'vitest';
import config from '../pipeline.config';

it('a 40 s, 11-shot episode validates and tiles 0..duration', () => {
  const shots = Array.from({ length: 11 }, (_, i) => ({
    id: String(i + 1).padStart(2, '0'),
    start: (i * 40) / 11,
    end: ((i + 1) * 40) / 11,
    image: `public/shots/001/picked/${String(i + 1).padStart(2, '0')}.png`,
    motion: { type: 'zoomIn' as const },
  }));
  const e = parseEpisode(
    {
      id: '001',
      title: 'Der Tür-Effekt',
      width: 1080,
      height: 1920,
      fps: 30,
      vo: 'public/audio/001/vo/vo.mp3',
      shots,
    },
    config,
  );
  expect(e.shots[0].start).toBe(0);
  expect(e.shots.at(-1)!.end).toBeLessThanOrEqual(55);
  for (let i = 1; i < e.shots.length; i++) {
    expect(e.shots[i].start).toBe(e.shots[i - 1].end);
  }
});
