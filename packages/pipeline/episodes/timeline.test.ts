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

it('anchors on the shot line when a keyword already occurs in the previous shot', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  plan.shots[0].scriptLine = 'Du bist nicht vergesslich.';
  plan.shots[0].keywords = ['nicht'];
  plan.shots[1].scriptLine = 'Du stehst in der Küche und weißt nicht mehr.';
  plan.shots[1].keywords = ['stehst', 'Küche', 'weißt', 'nicht'];
  plan.shots[2].keywords = ['wort3'];
  plan.shots[3].keywords = ['wort4'];
  const caps = [
    page([
      ['Du', 0, 100], ['bist', 150, 300], ['nicht', 450, 600], ['vergesslich.', 830, 1200],
      ['Du', 3380, 3480], ['stehst', 3810, 4000], ['in', 4210, 4250], ['der', 4280, 4300],
      ['Küche', 4480, 4700], ['und', 4820, 4900], ['weißt', 5100, 5300], ['nicht', 5490, 5600],
      ['mehr.', 5920, 6200],
      ['wort3', 7400, 7600], ['wort4', 9000, 9200],
    ]),
  ];
  const shots = buildTimeline(plan, caps);
  expect(shots[0].end).toBe(3.38);
  expect(shots[1].start).toBe(3.38);
  expect(shots[1].end).toBe(7.4);
  expect(shots[2].end).toBe(9);
});

it('does not take a word of the line before for the next shot', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  plan.shots[3].scriptLine = 'It is short, and it is free.';
  plan.shots[4].scriptLine = 'And';
  const caps = [
    page([
      ['zeile1', 0, 500], ['zeile2', 2000, 2400], ['zeile3', 4000, 4400],
      ['It', 6000, 6100], ['is', 6200, 6300], ['short,', 6400, 6900], ['and', 7500, 7600],
      ['it', 7700, 7800], ['is', 7900, 8000], ['free.', 8100, 8600], ['And', 9000, 9400],
    ]),
  ];
  const shots = buildTimeline(plan, caps);
  expect(shots[3].start).toBe(6);
  expect(shots[4].start).toBe(9);
});

it('ends with a static loop-back on the first shot image', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  const caps = [
    page([
      ['wort1', 0, 500], ['wort2', 2400, 2800], ['wort3', 4800, 5200],
      ['wort4', 7200, 7600], ['wort5', 9600, 10000],
    ]),
  ];
  const shots = buildTimeline(plan, caps);
  expect(shots).toHaveLength(6);
  const loop = shots[5];
  expect(shots[4].end).toBe(loop.start);
  expect(loop.end).toBe(12);
  expect(loop.end - loop.start).toBeCloseTo(0.8, 3);
  expect(loop.image).toBe(shots[0].image);
  expect(loop.motion.type).toBe('static');
  expect(loop.sfx).toBeUndefined();
});

it('rejects a first shot that does not open at scale 1', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  plan.shots[0].motion = 'panRight';
  const caps = [page([['wort1', 0, 500], ['wort2', 2400, 2800]])];
  expect(() => buildTimeline(plan, caps)).toThrow(/scale 1/);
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
