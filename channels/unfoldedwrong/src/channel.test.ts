import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parsePlan } from '@youtube-factory/pipeline/episodes/plan';
import { expect, it } from 'vitest';
import config from '../pipeline.config';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

it('is a channel without a voice', () => {
  expect(config.format.silent).toBe(true);
});

const folders = readdirSync('episodes').filter((name) =>
  existsSync(`episodes/${name}/work/plan.json`),
);
it.each(folders)('%s has a valid plan with a sound at least every three seconds', (name) => {
  const plan = parsePlan(read(`episodes/${name}/work/plan.json`), config);
  const times = [0, plan.targetDuration];
  let start = 0;
  for (const shot of plan.shots) {
    for (const cue of shot.sfx ?? []) times.push(start + Number(cue.at));
    start += shot.durationHint ?? 0;
  }
  expect(plan.audio.vo).toBeUndefined();
  expect(start).toBeCloseTo(plan.targetDuration, 2);
  times.sort((a, b) => a - b);
  expect(Math.max(...times.slice(1).map((t, i) => t - times[i]))).toBeLessThanOrEqual(3);
});
