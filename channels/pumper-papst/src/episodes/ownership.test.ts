import { describe, expect, it } from 'vitest';
import { episodePaths } from './paths';
import { assertEpisodeOwnership } from './ownership';
import type { Episode } from './schema';

const make = (overrides: Partial<Episode> = {}): Episode => ({
  id: '002',
  title: 'Test',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/episodes/002-test/work/audio/vo/vo.mp3',
  music: { file: 'public/episodes/002-test/work/audio/music/organ.mp3', gainDb: -18 },
  captionsFile: 'episodes/002-test/work/captions.json',
  shots: [
    {
      id: '01',
      start: 0,
      end: 3,
      image: 'public/episodes/002-test/work/shots/picked/01.png',
      motion: { type: 'zoomIn' },
      sfx: [{ file: 'public/episodes/002-test/work/audio/sfx/slap.mp3', at: 1 }],
    },
  ],
  ...overrides,
});

const paths = episodePaths('002', 'test');

it('accepts a manifest that belongs to the episode', () => {
  expect(() => assertEpisodeOwnership('002', make(), paths)).not.toThrow();
});

it('rejects a manifest for another episode', () => {
  expect(() => assertEpisodeOwnership('002', make({ id: '001' }), paths)).toThrow(
    /belongs to episode 001/,
  );
});

it('rejects 001 images, audio, or captions in a 002 manifest', () => {
  const owned = make();
  expect(() =>
    assertEpisodeOwnership(
      '002',
      make({
        shots: [
          { ...owned.shots[0], image: 'public/episodes/001-other/work/shots/picked/01.png' },
        ],
      }),
      paths,
    ),
  ).toThrow(/outside/);

  expect(() =>
    assertEpisodeOwnership(
      '002',
      make({ vo: 'public/episodes/001-other/work/audio/vo/vo.mp3' }),
      paths,
    ),
  ).toThrow(/outside/);

  expect(() =>
    assertEpisodeOwnership(
      '002',
      make({ captionsFile: 'episodes/001-other/work/captions.json' }),
      paths,
    ),
  ).toThrow(/outside/);
});
