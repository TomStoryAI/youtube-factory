import { describe, expect, it } from 'vitest';
import { episodePaths } from './paths';
import { parsePlan, type EpisodePlan } from './plan';
import { buildPreviewManifest } from './preview';
import { parseEpisode } from './schema';

const paths = episodePaths('001', 'test');
const statement = { kind: 'statement' as const, props: { eyebrow: 'e', tag: 't', lines: ['One idea.'] } };
const hook = {
  kind: 'hook' as const,
  props: {
    eyebrow: '01 · The hook',
    tag: 'Real run',
    terminal: ['$ claude'],
    lines: ['Your CLAUDE.md', 'is eating your context.'],
  },
};

function planWithSceneAndCapture(): EpisodePlan {
  const shots = [
    { id: '01', beat: 'Hook', scriptLine: 'Your CLAUDE.md is eating your context.', keywords: ['claude'], source: 'scene', scene: hook, durationHint: 3 },
    { id: '02', beat: 'Why', scriptLine: 'Every session starts with the same tax.', keywords: ['session'], source: 'scene', scene: statement, durationHint: 2 },
    { id: '03', beat: 'Capture', scriptLine: 'Look at the terminal.', keywords: ['terminal'], source: 'capture', durationHint: 2 },
    ...Array.from({ length: 5 }, (_, i) => ({
      id: String(i + 4).padStart(2, '0'),
      beat: 'More',
      scriptLine: `line ${i + 4}`,
      keywords: [`w${i + 4}`],
      source: 'capture' as const,
      durationHint: 2,
    })),
  ];
  return parsePlan({
    id: '001',
    title: 'Test',
    slug: 'test',
    sourceScript: 's',
    script: 'v',
    targetDuration: 32,
    shots,
    audio: { vo: 'v', sfxDir: 'sfx' },
  });
}

describe('buildPreviewManifest', () => {
  it('builds a caption-free preview manifest with loop-back and scene/capture shots', () => {
    const plan = planWithSceneAndCapture();
    const m = buildPreviewManifest(plan, paths);
    expect(m.captionsFile).toBeUndefined();
    expect(m.shots.at(-1)!.loopBack).toBe(true);
    expect(m.shots.at(-1)!.scene?.frozenFrame).toBe(0);
    expect(parseEpisode(m).shots.length).toBe(plan.shots.length + 1);
  });

  it('throws when the plan exceeds the 40 s hard limit', () => {
    const plan = { ...planWithSceneAndCapture(), targetDuration: 41 } as EpisodePlan;
    expect(() => buildPreviewManifest(plan, paths)).toThrow(/40/);
  });
});
