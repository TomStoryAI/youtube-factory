import { parsePlan } from '@youtube-factory/pipeline/episodes/plan';
import { parseEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { buildTimeline } from '@youtube-factory/pipeline/episodes/timeline';
import { describe, expect, it } from 'vitest';
import config from '../pipeline.config';

function planWith(shots: number, targetDuration = 69) {
  return {
    id: '001',
    title: 'Test',
    slug: 'test',
    sourceScript: 'episodes/001-test/script.md',
    script: 'episodes/001-test/spoken.md',
    targetDuration,
    imageOptions: 1,
    styleSuffix: 'oil painting',
    refs: {},
    shots: Array.from({ length: shots }, (_, i) => ({
      id: String(i + 1).padStart(2, '0'),
      beat: 'Beat',
      scriptLine: 'Line',
      keywords: ['line'],
      prompt: 'a frame, oil painting',
      refs: [],
      motion: 'zoomIn',
      durationHint: 1,
    })),
    audio: {
      vo: 'episodes/001-test/work/audio/vo/raw.mp3',
      sfxDir: 'episodes/001-test/work/audio/sfx',
    },
  };
}

describe('pumper-papst format config', () => {
  it('accepts 14–26 shots and 55–180 s targets', () => {
    expect(parsePlan(planWith(14), config).shots).toHaveLength(14);
    expect(parsePlan(planWith(26, 180), config).shots).toHaveLength(26);
    expect(() => parsePlan(planWith(13), config)).toThrow(/14–26 shots/);
    expect(() => parsePlan(planWith(27), config)).toThrow(/14–26 shots/);
    expect(() => parsePlan(planWith(14, 54), config)).toThrow(/55–180 seconds/);
  });

  it('allows episodes up to 180 s and rejects the static motion', () => {
    const shots = [
      {
        id: '01',
        start: 0,
        end: 100,
        image: 'public/episodes/001/work/shots/picked/01.png',
        motion: { type: 'zoomIn' },
      },
      {
        id: '02',
        start: 100,
        end: 120,
        image: 'public/episodes/001/work/shots/picked/02.png',
        motion: { type: 'panLeft' },
      },
    ];
    const episode = {
      id: '001',
      title: 'Long one',
      width: 1080,
      height: 1920,
      fps: 30,
      vo: 'public/episodes/001/work/audio/vo/vo.mp3',
      shots,
    };
    expect(parseEpisode(episode, config).shots).toHaveLength(2);
    const tooLong = { ...episode, shots: [shots[0], { ...shots[1], end: 181 }] };
    expect(() => parseEpisode(tooLong, config)).toThrow(/exceed 180 seconds/);
    const staticShot = {
      ...episode,
      shots: [{ ...shots[0], motion: { type: 'static' } }, shots[1]],
    };
    expect(() => parseEpisode(staticShot, config)).toThrow(/not allowed/);
  });

  it('does not append a loop-back shot', () => {
    const plan = parsePlan(planWith(14, 60), config);
    const captions = plan.shots.map((shot, index) => ({
      text: shot.scriptLine,
      startMs: index * 3000,
      endMs: index * 3000 + 600,
      tokens: shot.scriptLine.split(' ').map((word) => ({
        text: word,
        startMs: index * 3000,
        endMs: index * 3000 + 600,
      })),
    }));
    const shots = buildTimeline(plan, captions as never, undefined, config);
    expect(shots.some((shot) => shot.id.endsWith('-loop') || shot.loopBack)).toBe(false);
  });
});
