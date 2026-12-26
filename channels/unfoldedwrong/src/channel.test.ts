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
type Film = { id: string; slug: string; psychology: string; description: string; seconds: number };
const drawn: Film[] = read('content/thoughts.json').films;
const isDrawn = (name: string) => drawn.some((film) => name === `${film.id}-${film.slug}`);
const paper = folders.filter((name) => !isDrawn(name));

it.each(drawn)(
  'film $id explains its psychology and names the study in the description',
  (film) => {
    const effect = film.psychology.split(':')[0].toLowerCase();
    expect(film.description).toContain('The psychology:');
    expect(film.description).toContain('Source:');
    expect(film.description.toLowerCase()).toContain(effect);
  },
);

it.each(folders.filter(isDrawn))('%s has a valid plan as long as its film', (name) => {
  const plan = parsePlan(read(`episodes/${name}/work/plan.json`), config);
  const film = drawn.find((f) => f.id === plan.id);
  const sum = plan.shots.reduce((total, shot) => total + (shot.durationHint ?? 0), 0);
  expect(sum).toBeCloseTo(film?.seconds ?? 0, 2);
});

it.each(paper)('%s has a valid plan with a sound at least every three seconds', (name) => {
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
