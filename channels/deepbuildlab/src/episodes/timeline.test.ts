import { describe, expect, it } from 'vitest';
import type { CaptionPage } from '../captions/group';
import { episodePaths } from './paths';
import { parsePlan, type EpisodePlan, type PlanShot } from './plan';
import { parseEpisode } from './schema';
import { buildManifest, buildTimeline } from './timeline';

const paths = episodePaths('001', 'test');
const statement = { kind: 'statement' as const, props: { eyebrow: 'e', tag: 't', lines: ['One idea.'] } };
const hookScene = {
  kind: 'hook' as const,
  props: {
    eyebrow: '01 · The hook',
    tag: 'Real run',
    terminal: ['$ claude'],
    lines: ['Your CLAUDE.md', 'is eating your context.'],
  },
};

function shot(id: string, source: 'capture' | 'scene', extra: Partial<PlanShot> = {}): PlanShot {
  return {
    id,
    beat: 'Beat',
    scriptLine: `line ${id}`,
    keywords: [`word${id}`],
    source,
    ...(source === 'scene' ? { scene: statement } : {}),
    durationHint: 2,
    ...extra,
  };
}

function planWithSceneHookAndCapture(count = 8): EpisodePlan {
  const shots = Array.from({ length: count }, (_, i) => {
    const id = String(i + 1).padStart(2, '0');
    if (i === 0) return shot(id, 'scene', { scene: hookScene });
    return shot(id, i % 2 === 0 ? 'capture' : 'scene');
  });
  return parsePlan({
    id: '001',
    title: 'Test',
    slug: 'test',
    sourceScript: 'episodes/001-test/script.md',
    script: 'episodes/001-test/spoken.md',
    targetDuration: 32,
    shots,
    audio: { vo: 'episodes/001-test/work/audio/vo/raw.mp3', sfxDir: 'episodes/001-test/work/audio/sfx' },
  });
}

function planWithCaptureHook(count = 8): EpisodePlan {
  const shots = Array.from({ length: count }, (_, i) =>
    shot(String(i + 1).padStart(2, '0'), 'capture', i === 0 ? { motion: 'zoomIn' } : {}),
  );
  return parsePlan({
    id: '001',
    title: 'Test',
    slug: 'test',
    sourceScript: 'episodes/001-test/script.md',
    script: 'episodes/001-test/spoken.md',
    targetDuration: 32,
    shots,
    audio: { vo: 'episodes/001-test/work/audio/vo/raw.mp3', sfxDir: 'episodes/001-test/work/audio/sfx' },
  });
}

function captionsFor(count: number, stepMs = 4000): CaptionPage[] {
  const tokens: [string, number, number][] = Array.from({ length: count }, (_, i) => [
    `word${String(i + 1).padStart(2, '0')}`,
    i * stepMs,
    i * stepMs + 400,
  ]);
  return [
    {
      text: tokens.map((t) => t[0]).join(' '),
      startMs: tokens[0][1],
      endMs: tokens.at(-1)![2],
      tokens: tokens.map(([text, startMs, endMs]) => ({ text, startMs, endMs })),
    },
  ];
}

const captionsEndingAt = (seconds: number): CaptionPage[] => [
  {
    text: 'word08',
    startMs: seconds * 1000 - 400,
    endMs: seconds * 1000,
    tokens: [{ text: 'word08', startMs: seconds * 1000 - 400, endMs: seconds * 1000 }],
  },
];

describe('buildTimeline', () => {
  it('builds scene and capture shots and freezes the first scene in the loop-back', () => {
    const plan = planWithSceneHookAndCapture(8);
    plan.shots[0].sfx = [{ cue: 'keyboard-clack', at: '+0.1', gainDb: -6 }];
    const shots = buildTimeline(plan, captionsFor(8), paths);
    expect(shots).toHaveLength(9);

    expect(shots[0].scene?.kind).toBe('hook');
    expect(shots[0].image).toBeUndefined();
    expect(shots[0].motion.type).toBe('static');
    expect(shots[0].sfx).toEqual([
      { file: `public/${paths.sfxDir}/keyboard-clack.mp3`, at: 0.1, gainDb: -6 },
    ]);

    expect(shots[2].image).toBe(`public/${paths.pickedShots}/03.png`);
    expect(shots[2].motion.type).toBe('zoomIn');
    expect(shots[1].scene?.kind).toBe('statement');

    const last = shots.at(-1)!;
    expect(last.id).toBe('08-loop');
    expect(last.loopBack).toBe(true);
    expect(last.scene?.kind).toBe('hook');
    expect(last.scene?.frozenFrame).toBe(0);
    expect(last.image).toBeUndefined();
    expect(last.sfx).toBeUndefined();
    expect(last.motion.type).toBe('static');
    expect(last.end - last.start).toBeCloseTo(0.8, 3);
    expect(last.end).toBe(32);
    expect(shots.at(-2)!.end).toBe(last.start);
  });

  it('keeps the capture loop-back identical for an image first shot', () => {
    const plan = planWithCaptureHook(8);
    const shots = buildTimeline(plan, captionsFor(8), paths);
    const last = shots.at(-1)!;
    expect(last.loopBack).toBe(true);
    expect(last.image).toBe(shots[0].image);
    expect(last.scene).toBeUndefined();
    expect(last.motion.type).toBe('static');
    expect(last.sfx).toBeUndefined();
    expect(last.overlays).toBeUndefined();
  });

  it('rejects a capture first shot that does not open at scale 1', () => {
    const plan = planWithCaptureHook(8);
    plan.shots[0].motion = 'panRight';
    expect(() => buildTimeline(plan, captionsFor(8), paths)).toThrow(/scale 1/);
  });

  it('throws when the voice-over overruns the target', () => {
    expect(() =>
      buildTimeline(planWithSceneHookAndCapture(8), captionsEndingAt(35), paths),
    ).toThrow(/longer than the 32s target/);
  });

  it('builds a manifest that passes the episode schema', () => {
    const plan = planWithSceneHookAndCapture(8);
    const manifest = buildManifest(plan, captionsFor(8), paths);
    expect(() => parseEpisode(manifest)).not.toThrow();
    expect(manifest.shots).toHaveLength(9);
    expect(manifest.shots.at(-1)!.loopBack).toBe(true);
    expect(manifest.shots.at(-1)!.scene?.frozenFrame).toBe(0);
    expect(manifest.captionsFile).toBe(paths.captions);
  });
});
