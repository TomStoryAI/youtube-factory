import { describe, expect, it } from 'vitest';
import { parseEpisode } from './schema';

const base = {
  id: '001',
  title: 'Die Arche des Bizeps',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/audio/001/vo/vo.mp3',
  shots: [
    { id: '01', start: 0, end: 3, image: 'public/shots/001/picked/01.png', motion: { type: 'zoomIn' } },
    { id: '02', start: 3, end: 12, image: 'public/shots/001/picked/02.png', motion: { type: 'panRight' } },
  ],
};

describe('parseEpisode', () => {
  it('accepts a contiguous episode', () => {
    expect(parseEpisode(base).shots).toHaveLength(2);
  });

  it('rejects a gap between shots', () => {
    const bad = structuredClone(base);
    bad.shots[1].start = 4;
    expect(() => parseEpisode(bad)).toThrow(/gap/i);
  });

  it('rejects an episode longer than 55 seconds', () => {
    const bad = structuredClone(base);
    bad.shots[1].end = 56;
    expect(() => parseEpisode(bad)).toThrow(/55/);
  });

  it('accepts an episode right at the 55 second hard cap', () => {
    const longer = structuredClone(base);
    longer.shots[1].end = 55;
    expect(parseEpisode(longer).shots[1].end).toBe(55);
  });

  it('rejects a shot image outside public/', () => {
    const bad = structuredClone(base);
    bad.shots[0].image = 'C:/tmp/01.png';
    expect(() => parseEpisode(bad)).toThrow(/public\//);
  });
});
