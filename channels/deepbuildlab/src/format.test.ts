import { parsePlan } from '@youtube-factory/pipeline/episodes/plan';
import { buildPreviewManifest } from '@youtube-factory/pipeline/episodes/preview';
import { parseEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { buildTimeline } from '@youtube-factory/pipeline/episodes/timeline';
import { describe, expect, it } from 'vitest';
import config from '../pipeline.config';

const hookScene = (frozenFrame?: number) => ({
  kind: 'hook',
  props: {
    eyebrow: '01 · Hook',
    tag: 'Real run',
    terminal: ['$ claude'],
    lines: ['One idea.'],
  },
  ...(frozenFrame === undefined ? {} : { frozenFrame }),
});

function planWith(shots: unknown[], targetDuration = 30, pad = true) {
  const padded = [...shots];
  while (pad && padded.length < 8) padded.push(baseShot(padded.length, { source: 'capture' }));
  return {
    id: '001',
    title: 'Scene test',
    slug: 'scene-test',
    sourceScript: 'episodes/001-scene-test/script.md',
    script: 'episodes/001-scene-test/spoken.md',
    targetDuration,
    shots: padded,
    audio: {
      vo: 'episodes/001-scene-test/work/audio/vo/raw.mp3',
      sfxDir: 'episodes/001-scene-test/work/audio/sfx',
    },
  };
}

const baseShot = (index: number, extra: Record<string, unknown> = {}) => ({
  id: String(index + 1).padStart(2, '0'),
  beat: 'Beat',
  scriptLine: 'Line',
  keywords: ['line'],
  source: 'capture',
  durationHint: 1,
  ...extra,
});

describe('deepbuildlab format config', () => {
  it('enforces 8–18 shots and 25–40 s targets', () => {
    const eight = Array.from({ length: 8 }, (_, i) => baseShot(i));
    expect(parsePlan(planWith(eight), config).shots).toHaveLength(8);
    expect(() => parsePlan(planWith(eight.slice(0, 7), 30, false), config)).toThrow(/8–18 shots/);
    expect(() =>
      parsePlan(
        planWith(
          Array.from({ length: 19 }, (_, i) => baseShot(i)),
          30,
          false,
        ),
        config,
      ),
    ).toThrow(/8–18 shots/);
    expect(() => parsePlan(planWith(eight, 41), config)).toThrow(/25–40 seconds/);
  });

  it('validates scene and capture shot sources', () => {
    const sceneShots = [
      baseShot(0, { source: 'scene', scene: hookScene() }),
      baseShot(1, { source: 'capture' }),
    ];
    const plan = parsePlan(planWith(sceneShots), config);
    expect(plan.shots[0].scene?.kind).toBe('hook');
    expect(plan.shots[0].motion).toBe('zoomIn');
    expect(() =>
      parsePlan(planWith([baseShot(0, { source: 'scene' }), baseShot(1)]), config),
    ).toThrow(/scene source needs a scene spec/);
    expect(() =>
      parsePlan(
        planWith([baseShot(0, { source: 'capture', scene: hookScene() }), baseShot(1)]),
        config,
      ),
    ).toThrow(/capture shot must not have a scene/);
  });

  it('builds scene timeline shots with a loop-back segment', () => {
    const shots = [
      baseShot(0, { source: 'scene', scene: hookScene(), motion: 'static' }),
      baseShot(1, { source: 'scene', scene: hookScene(), motion: 'static' }),
      baseShot(2, { source: 'capture', motion: 'zoomIn' }),
    ];
    const plan = parsePlan(planWith(shots, 30), config);
    const captions = plan.shots.map((shot, index) => ({
      text: shot.scriptLine,
      startMs: index * 3000,
      endMs: index * 3000 + 1200,
      tokens: shot.scriptLine.split(' ').map((word) => ({
        text: word,
        startMs: index * 3000,
        endMs: index * 3000 + 1200,
      })),
    }));
    const timeline = buildTimeline(plan, captions as never, undefined, config);
    const loop = timeline.at(-1)!;
    expect(loop.id).toBe('08-loop');
    expect(loop.loopBack).toBe(true);
    expect(loop.image).toBeUndefined();
    expect(loop.scene?.kind).toBe('hook');
    expect(timeline[0].scene?.kind).toBe('hook');
    expect(timeline[0].image).toBeUndefined();
    expect(loop.scene?.frozenFrame).toBe(0);
    expect(loop.end - loop.start).toBeCloseTo(0.8, 3);
  });

  it('rejects scenes in a prompt-based (wissens-walter default) format and validates loop-back frames', () => {
    const episode = {
      id: '001',
      title: 'Scene episode',
      width: 1080,
      height: 1920,
      fps: 30,
      vo: 'public/episodes/001/work/audio/vo/vo.mp3',
      shots: [
        { id: '01', start: 0, end: 10, scene: hookScene(), motion: { type: 'static' } },
        {
          id: '02',
          start: 10,
          end: 30,
          image: 'public/episodes/001/work/shots/picked/02.png',
          motion: { type: 'zoomIn' },
        },
      ],
    };
    expect(parseEpisode(episode, config).shots[0].scene?.kind).toBe('hook');
    expect(() => parseEpisode(episode, undefined)).toThrow(/scene is not supported/);
    const badLoop = {
      ...episode,
      shots: [{ ...episode.shots[0], loopBack: true, scene: hookScene(2) }, episode.shots[1]],
    };
    expect(() => parseEpisode(badLoop, config)).toThrow(/frozenFrame === 0/);
  });

  it('builds a caption-free preview manifest and shot sheet', () => {
    const plan = parsePlan(
      planWith(
        [baseShot(0, { source: 'scene', scene: hookScene(), motion: 'static' }), baseShot(1)],
        30,
      ),
      config,
    );
    const preview = buildPreviewManifest(plan, undefined, config);
    expect(preview.captionsFile).toBeUndefined();
    expect(preview.shots.length).toBeGreaterThanOrEqual(2);
  });
});
