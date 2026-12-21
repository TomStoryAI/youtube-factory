import { describe, expect, it } from 'vitest';
import { parseEpisode } from './schema';

const sceneHook = {
  kind: 'hook',
  props: {
    eyebrow: '01 · The hook',
    tag: 'Real run',
    terminal: ['$ claude'],
    lines: ['Your CLAUDE.md', 'is eating your context.'],
  },
};

const capture = (id: string, start: number, end: number) => ({
  id,
  start,
  end,
  image: `public/episodes/001-x/work/shots/picked/${id}.png`,
  motion: { type: 'zoomIn' as const },
});

const base = (shots: unknown[]) => ({
  id: '001',
  title: 'Your CLAUDE.md is eating your context',
  width: 1080,
  height: 1920,
  fps: 30,
  vo: 'public/episodes/001-x/work/audio/vo/vo.mp3',
  shots,
});

function mixedManifest() {
  const at = (n: number) => Number(n.toFixed(3));
  const step = 29.2 / 12;
  const shots: unknown[] = Array.from({ length: 12 }, (_, i) => {
    const id = String(i + 1).padStart(2, '0');
    if (i === 0) {
      return { id, start: 0, end: at(step), scene: sceneHook, motion: { type: 'static' } };
    }
    return capture(id, at(i * step), at((i + 1) * step));
  });
  shots.push({
    id: '12-loop',
    start: 29.2,
    end: 30,
    scene: { ...sceneHook, frozenFrame: 0 },
    loopBack: true,
    motion: { type: 'static' },
  });
  return base(shots);
}

describe('parseEpisode', () => {
  it('accepts a 12-shot mix of scene and capture shots with loop-back', () => {
    const episode = parseEpisode(mixedManifest());
    expect(episode.shots).toHaveLength(13);
    expect(episode.shots[0].scene?.kind).toBe('hook');
    expect(episode.shots[1].image).toContain('picked/02.png');
    expect(episode.shots[12].loopBack).toBe(true);
  });

  it('rejects an episode longer than 40 seconds', () => {
    const bad = mixedManifest();
    (bad.shots as Array<{ end: number }>)[11].end = 41;
    (bad.shots as Array<{ start: number; end: number }>)[12].start = 41;
    (bad.shots as Array<{ start: number; end: number }>)[12].end = 41.8;
    expect(() => parseEpisode(bad)).toThrow(/40/);
  });

  it('rejects a shot with both image and scene, or neither', () => {
    const both = base([{ ...capture('01', 0, 3), scene: sceneHook }]);
    expect(() => parseEpisode(both)).toThrow(/exactly one of image or scene/);
    const neither = base([{ id: '01', start: 0, end: 3, motion: { type: 'zoomIn' } }]);
    expect(() => parseEpisode(neither)).toThrow(/exactly one of image or scene/);
  });

  it('rejects a loop-back scene without frozenFrame 0', () => {
    const bad = mixedManifest();
    (bad.shots as Array<Record<string, unknown>>)[12].scene = sceneHook;
    expect(() => parseEpisode(bad)).toThrow(/frozenFrame/);
  });

  it('rejects an image outside public/ and a gap between shots', () => {
    const outside = base([capture('01', 0, 3)]);
    (outside.shots[0] as { image: string }).image = 'C:/tmp/01.png';
    expect(() => parseEpisode(outside)).toThrow(/public\//);

    const gap = base([capture('01', 0, 3), capture('02', 4, 6)]);
    expect(() => parseEpisode(gap)).toThrow(/gap/i);
  });
});
