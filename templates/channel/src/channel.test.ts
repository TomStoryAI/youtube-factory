import { readFileSync } from 'node:fs';
import { parseEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { expect, it } from 'vitest';
import config from '../pipeline.config';

it('pipeline config and dry-run sample are valid', () => {
  expect(config.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  const episode = parseEpisode(
    JSON.parse(readFileSync('episodes/dry-run/work/episode.json', 'utf8')),
    config,
  );
  expect(episode.shots).toHaveLength(2);
  expect(episode.shots[episode.shots.length - 1].end).toBe(4);
  const captions = JSON.parse(
    readFileSync('episodes/dry-run/work/captions.json', 'utf8'),
  ) as unknown[];
  expect(captions.length).toBeGreaterThan(0);
});
