import { parseEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { expect, it } from 'vitest';
import episode from '../episodes/001-die-arche-des-bizeps/work/episode.json';
import config from '../pipeline.config';

it('episode 1 validates and tiles 0..duration', () => {
  const e = parseEpisode(episode, config);
  expect(e.shots[0].start).toBe(0);
  expect(e.shots.at(-1)!.end).toBeLessThanOrEqual(60);
  for (let i = 1; i < e.shots.length; i++) {
    expect(e.shots[i].start).toBe(e.shots[i - 1].end);
  }
});
