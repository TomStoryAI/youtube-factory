import { describe, expect, it } from 'vitest';
import { episodePaths } from './paths';
import { assertEpisodeOwnership } from './ownership';
import type { Episode, Shot } from './schema';

const statement = { kind: 'statement' as const, props: { eyebrow: 'e', tag: 't', lines: ['One idea.'] } };

const sceneShot: Shot = { id: '01', start: 0, end: 3, scene: statement, motion: { type: 'static' } };
const captureShot: Shot = {
  id: '02',
  start: 3,
  end: 6,
  image: 'public/episodes/001-test/work/shots/picked/02.png',
  motion: { type: 'zoomIn' },
  sfx: [{ file: 'public/episodes/001-test/work/audio/sfx/whoosh.mp3', at: 1 }],
};

const make = (overrides: Partial<Episode> = {}): Episode => ({
  id: '001',
  title: 'Test',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/episodes/001-test/work/audio/vo/vo.mp3',
  music: { file: 'public/episodes/001-test/work/audio/music/lab-pulse.mp3', gainDb: -18 },
  captionsFile: 'episodes/001-test/work/captions.json',
  shots: [sceneShot, captureShot],
  ...overrides,
});

const paths = episodePaths('001', 'test');

it('accepts scene shots, capture shots in picked/ and scene loop-back shots', () => {
  expect(() => assertEpisodeOwnership('001', make(), paths)).not.toThrow();
  const loopBack: Shot = {
    id: '02-loop',
    start: 5.2,
    end: 6,
    loopBack: true,
    scene: { ...statement, frozenFrame: 0 },
    motion: { type: 'static' },
  };
  expect(() =>
    assertEpisodeOwnership('001', make({ shots: [sceneShot, loopBack] }), paths),
  ).not.toThrow();
});

it('rejects a capture image outside pickedShots', () => {
  const bad = make({
    shots: [
      sceneShot,
      { ...captureShot, image: 'public/episodes/001-other/work/shots/picked/02.png' },
    ],
  });
  expect(() => assertEpisodeOwnership('001', bad, paths)).toThrow(/outside/);
});

it('rejects a manifest for another episode and foreign audio or captions', () => {
  expect(() => assertEpisodeOwnership('001', make({ id: '002' }), paths)).toThrow(
    /belongs to episode 002/,
  );
  expect(() =>
    assertEpisodeOwnership('001', make({ vo: 'public/episodes/002-other/work/audio/vo/vo.mp3' }), paths),
  ).toThrow(/outside/);
  expect(() =>
    assertEpisodeOwnership('001', make({ captionsFile: 'episodes/002-other/work/captions.json' }), paths),
  ).toThrow(/outside/);
  expect(() =>
    assertEpisodeOwnership('001', make({ music: { file: 'public/episodes/002-other/work/audio/music/m.mp3', gainDb: -18 } }), paths),
  ).toThrow(/outside/);
});
