import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkPlanFiles, formatPlanTable, parsePlan, type EpisodePlan, type PlanShot } from './plan';

const statementScene = {
  kind: 'statement' as const,
  props: { eyebrow: 'e', tag: 't', lines: ['One idea.'] },
};

const captureShot = (id: string): PlanShot => ({
  id,
  beat: 'Hook',
  scriptLine: `Line ${id}`,
  keywords: [`word${id}`],
  source: 'capture',
  durationHint: 2.5,
});

const plan = (count = 12): EpisodePlan => ({
  id: '001',
  title: 'Test',
  slug: 'test',
  sourceScript: 'episodes/001-test/script.md',
  script: 'episodes/001-test/spoken.md',
  targetDuration: 30,
  shots: Array.from({ length: count }, (_, i) => {
    const id = String(i + 1).padStart(2, '0');
    if (i % 2 === 0) return captureShot(id);
    return {
      id,
      beat: 'Proof',
      scriptLine: `Line ${id}`,
      keywords: [`word${id}`],
      source: 'scene' as const,
      scene: statementScene,
      durationHint: 2.5,
    };
  }),
  audio: {
    vo: 'episodes/001-test/work/audio/vo/raw.mp3',
    music: 'episodes/001-test/work/audio/music/lab-pulse.mp3',
    sfxDir: 'episodes/001-test/work/audio/sfx',
  },
});

describe('parsePlan', () => {
  it('accepts 8–18 shots within 25–40 s and rejects 7 shots / 41 s', () => {
    expect(parsePlan(plan(12)).shots).toHaveLength(12);
    expect(parsePlan(plan(8)).shots).toHaveLength(8);
    expect(parsePlan(plan(18)).shots).toHaveLength(18);
    expect(() => parsePlan(plan(7))).toThrow(/8/);
    expect(() => parsePlan(plan(19))).toThrow(/18/);
    expect(() => parsePlan({ ...plan(12), targetDuration: 41 })).toThrow(/25–40/);
    expect(() => parsePlan({ ...plan(12), targetDuration: 24 })).toThrow(/25–40/);
  });

  it('defaults motion to zoomIn and validates scene/capture sources', () => {
    const parsed = parsePlan(plan(10));
    expect(parsed.shots[0].motion).toBe('zoomIn');
    expect(parsed.shots[1].scene?.kind).toBe('statement');

    const missingScene = plan(10);
    missingScene.shots[1] = { ...missingScene.shots[1] };
    delete missingScene.shots[1].scene;
    expect(() => parsePlan(missingScene)).toThrow(/scene/);

    const invalidScene = plan(10);
    invalidScene.shots[1] = {
      ...invalidScene.shots[1],
      scene: { kind: 'hook', props: { eyebrow: 'x', tag: 'y', terminal: [], lines: [] } } as never,
    };
    expect(() => parsePlan(invalidScene)).toThrow(/invalid scene/);

    const captureWithScene = plan(10);
    captureWithScene.shots[0] = { ...captureWithScene.shots[0], scene: statementScene };
    expect(() => parsePlan(captureWithScene)).toThrow(/scene/);
  });

  it('rejects duplicate shot ids', () => {
    const p = plan(10);
    p.shots[1].id = '01';
    expect(() => parsePlan(p)).toThrow(/unique/i);
  });
});

describe('checkPlanFiles', () => {
  it('requires capture PNGs only when requireMedia is set', () => {
    const root = mkdtempSync(join(tmpdir(), 'plan-'));
    try {
      mkdirSync(join(root, 'episodes/001-test/work/audio/vo'), { recursive: true });
      writeFileSync(join(root, 'episodes/001-test/script.md'), '# Test');
      writeFileSync(join(root, 'episodes/001-test/spoken.md'), 'Hello');
      const p = plan(10);
      expect(checkPlanFiles(p, root).join('\n')).not.toMatch(/capture/);
      expect(checkPlanFiles(p, root, { requireMedia: true }).join('\n')).toMatch(/capture/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('formatPlanTable', () => {
  it('prints shot, beat, source, kind, hint and sfx columns', () => {
    const table = formatPlanTable(plan(10));
    expect(table.split('\n')).toHaveLength(11);
    expect(table).toContain('source');
    expect(table).toContain('kind');
    expect(table).toContain('statement');
    expect(table).toContain('capture');
  });
});
