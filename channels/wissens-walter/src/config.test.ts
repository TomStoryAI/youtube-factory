import { loadPlan, parsePlan } from '@youtube-factory/pipeline/episodes/plan';
import { describe, expect, it } from 'vitest';
import config from '../pipeline.config';

describe('Mid-Century Motion pipeline config', () => {
  it('uses validated Remotion scenes instead of generated images', () => {
    expect(config.format.scenes).toBe(true);
    expect(config.format.promptBased).toBe(false);
    expect(config.format.loopSeamQa).toBe(true);
  });

  it('keeps released capture plans valid and accepts a walter scene plan', () => {
    for (const id of ['001', '002', '003', '004']) {
      const plan = loadPlan(id, '.', config);
      expect(plan.shots.every((shot) => shot.source === 'capture')).toBe(true);
    }

    const shots = Array.from({ length: 9 }, (_, index) => ({
      id: String(index + 1).padStart(2, '0'),
      beat: `Beat ${index + 1}`,
      scriptLine: 'Kitzel dich selbst.',
      keywords: ['Kitzel'],
      source: 'scene',
      scene: {
        kind: 'walter',
        props: { act: 'tickle', lines: ['Kitzel dich selbst.'], highlightIndex: 0 },
      },
      durationHint: 3,
    }));
    const plan = parsePlan(
      {
        id: 'test',
        title: 'Test',
        slug: 'test',
        sourceScript: 'script.md',
        script: 'spoken.md',
        targetDuration: 30,
        shots,
        audio: { vo: 'vo.mp3', sfxDir: 'sfx' },
      },
      config,
    );
    expect(plan.shots[0].scene?.kind).toBe('walter');
  });
});
