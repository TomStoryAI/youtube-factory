import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildMixArgs } from '../audio/mix';
import { assertCaptions, prepareAssets } from '../cli/prepare-assets';
import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import { assertEpisodeOwnership } from './ownership';
import { episodePaths } from './paths';
import { checkPlanFiles, parsePlan } from './plan';
import { parseEpisode } from './schema';
import { buildManifest } from './timeline';

const silent: PipelineConfig = {
  ...DEFAULT_PIPELINE_CONFIG,
  format: {
    ...DEFAULT_PIPELINE_CONFIG.format,
    silent: true,
    scenes: true,
    promptBased: false,
    loopBackSeconds: 0,
    planShots: { min: 1, max: 9 },
    targetDuration: { min: 5, max: 55 },
  },
};
const loud = { ...silent, format: { ...silent.format, silent: false } };
const shot = (id: string, durationHint: number) => ({
  id,
  beat: 'Fold',
  scriptLine: 'The paper opens.',
  keywords: [],
  source: 'capture',
  motion: 'static',
  durationHint,
  sfx: [{ cue: `rustle-${id}`, at: '+0.5' }],
});
const base = 'episodes/001-test/work/audio';
const plan = {
  id: '001',
  title: 'Test',
  slug: 'test',
  sourceScript: 'episodes/001-test/script.md',
  script: 'episodes/001-test/script.md',
  targetDuration: 10,
  shots: [shot('01', 4), shot('02', 6)],
  audio: { sfxDir: `${base}/sfx`, music: `${base}/music/bed.mp3` },
};

describe('episodes without a voice', () => {
  it('needs the silent format to leave out the voice', () => {
    expect(() => parsePlan(plan, loud)).toThrow(/audio\.vo is required/);
    expect(parsePlan(plan, silent).audio.vo).toBeUndefined();
  });

  it('places the shots by their duration hints and leaves out voice and captions', () => {
    const paths = episodePaths('001', 'test');
    const manifest = buildManifest(parsePlan(plan, silent), [], paths, silent);
    expect(manifest).not.toHaveProperty('vo');
    expect(manifest).not.toHaveProperty('captionsFile');
    expect(manifest.shots.map((s) => [s.start, s.end])).toEqual([
      [0, 4],
      [4, 10],
    ]);
    expect(manifest.shots[1].sfx?.[0].at).toBe(4.5);
    expect(() => parseEpisode(manifest, silent)).not.toThrow();
    expect(() => parseEpisode(manifest, loud)).toThrow(/voice-over/);
    expect(() => assertEpisodeOwnership('001', manifest, paths)).not.toThrow();
    expect(() => assertCaptions(manifest, silent)).not.toThrow();
    expect(() => assertCaptions(manifest, loud)).toThrow(/caption/);
  });

  it('checks and stages every file except the voice', () => {
    const root = mkdtempSync(join(tmpdir(), 'silent-'));
    try {
      const put = (file: string) => {
        mkdirSync(dirname(join(root, file)), { recursive: true });
        writeFileSync(join(root, file), 'x');
      };
      for (const id of ['01', '02']) {
        put(`episodes/001-test/work/shots/picked/${id}.png`);
        put(`${base}/sfx/rustle-${id}.mp3`);
      }
      put('episodes/001-test/script.md');
      put(`${base}/music/bed.mp3`);
      const parsed = parsePlan(plan, silent);
      expect(
        checkPlanFiles(parsed, root, { config: silent }),
      ).toEqual([]);
      const manifest = buildManifest(parsed, [], episodePaths('001', 'test'), silent);
      expect(prepareAssets(manifest, root)).toHaveLength(5);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('mixes music and sounds without ducking', () => {
    const args = buildMixArgs({
      video: 'v.mp4',
      music: 'bed.mp3',
      sfx: [{ file: 'a.mp3', at: 1 }],
      out: 'o.mp4',
      duration: 10,
    });
    const graph = args[args.indexOf('-filter_complex') + 1];
    expect(args.filter((a) => a === '-i')).toHaveLength(3);
    expect(graph).toContain('[1:a]volume=0.251');
    expect(graph).toContain('[2:a]adelay=1000|1000');
    expect(graph).toContain('amix=inputs=2');
    expect(graph).not.toContain('sidechaincompress');
  });

  it('needs at least music or a sound', () => {
    expect(() => buildMixArgs({ video: 'v.mp4', sfx: [], out: 'o.mp4' })).toThrow(/nothing to mix/);
  });
});
