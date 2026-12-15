import { describe, expect, it } from 'vitest';
import { parseEpisode } from './schema';
import { episodePaths } from './paths';
import { buildManifest, buildTimeline } from './timeline';
import type { EpisodePlan } from './plan';
import type { CaptionPage } from '../captions/group';

const suffix = 'vertical 9:16, no text';
const mkPlan = (hints: number[]): EpisodePlan => ({
  id: '002', title: 'Test', slug: 'test', sourceScript: 's', script: 'v',
  targetDuration: 12, imageOptions: 2, styleSuffix: suffix, refs: {},
  shots: hints.map((durationHint, i) => ({
    id: String(i + 1).padStart(2, '0'), beat: 'Beat', scriptLine: `zeile${i + 1}`,
    keywords: [`wort${i + 1}`], prompt: `p. ${suffix}`, refs: [], motion: 'zoomIn', durationHint,
  })),
  audio: {
    vo: 'episodes/002-test/work/audio/vo/raw.mp3',
    music: 'episodes/002-test/work/audio/music/organ.mp3',
    sfxDir: 'episodes/002-test/work/audio/sfx',
  },
});

const page = (tokens: [string, number, number][]): CaptionPage => ({
  text: tokens.map((t) => t[0]).join(' '),
  startMs: tokens[0][1], endMs: tokens.at(-1)![2],
  tokens: tokens.map(([text, startMs, endMs]) => ({ text, startMs, endMs })),
});

it('matches keywords and searches after the previous shot', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  plan.shots[2].keywords = ['wort2'];
  plan.shots[3].keywords = ['wort3'];
  const caps = [page([['wort1', 0, 500], ['wort2', 2000, 2400], ['wort2', 5000, 5400], ['wort3', 7000, 7400]])];
  const shots = buildTimeline(plan, caps);
  expect(shots[1].start).toBe(2);
  expect(shots[2].start).toBe(5);
  expect(shots[3].start).toBe(7);
  for (let i = 1; i < shots.length; i++) expect(shots[i].start).toBe(shots[i - 1].end);
});

it('interpolates unmatched shots by durationHint', () => {
  const plan = mkPlan([1, 1, 2, 2, 2]);
  const caps = [page([['wort1', 0, 500], ['wort3', 6000, 6400]])];
  const shots = buildTimeline(plan, caps);
  expect(shots[1].start).toBe(3); // 1/(1+1) of the 6 s gap
  expect(shots[2].start).toBe(6);
});

it('fails when the VO overruns the target', () => {
  const plan = mkPlan(Array(5).fill(2));
  const caps = [page([['wort1', 0, 500], ['wort5', 13000, 13600]])];
  expect(() => buildTimeline(plan, caps)).toThrow(/13\.60.*12/);
});

it('builds a manifest that passes the episode schema', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  plan.shots[0].sfx = [{ cue: 'thunder', at: '+0.5', gainDb: -6 }];
  plan.shots[1].sfx = [{ cue: 'grunt', at: 4 }];
  const caps = [page([['wort1', 0, 500], ['wort2', 2400, 2800], ['wort3', 4800, 5200], ['wort4', 7200, 7600], ['wort5', 9600, 10000]])];
  const manifest = buildManifest(plan, caps, episodePaths('002', 'test'));
  expect(() => parseEpisode(manifest)).not.toThrow();
  expect(manifest.shots[0].image).toBe('public/episodes/002-test/work/shots/picked/01.png');
  expect(manifest.vo).toBe('public/episodes/002-test/work/audio/vo/vo.mp3');
  expect(manifest.music).toEqual({
    file: 'public/episodes/002-test/work/audio/music/organ.mp3',
    gainDb: -18,
  });
  expect(manifest.captionsFile).toBe('episodes/002-test/work/captions.json');
  expect(manifest.shots[0].sfx).toEqual([
    { file: 'public/episodes/002-test/work/audio/sfx/thunder.mp3', at: 0.5, gainDb: -6 },
  ]);
  expect(manifest.shots[1].sfx).toEqual([
    { file: 'public/episodes/002-test/work/audio/sfx/grunt.mp3', at: 4, gainDb: -8 },
  ]);
});
