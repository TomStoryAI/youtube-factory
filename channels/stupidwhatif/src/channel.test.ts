import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parsePlan } from '@youtube-factory/pipeline/episodes/plan';
import { describe, expect, it } from 'vitest';
import config from '../pipeline.config';
import { catalogMarkdown } from './cartoon/catalog';
import { checkShots } from './cartoon/schema';

it('docs/CATALOG.md matches the code (run npm run catalog)', () => {
  const written = readFileSync('docs/CATALOG.md', 'utf8').replace(/\r\n/g, '\n');
  expect(written).toBe(catalogMarkdown());
});

describe('episodes', () => {
  const plans = readdirSync('episodes')
    .map((folder) => `episodes/${folder}/work/plan.json`)
    .filter((path) => existsSync(path));

  it.each(plans)('%s follows the rules', (path) => {
    const raw = JSON.parse(readFileSync(path, 'utf8'));
    // A freshly scaffolded episode has no shots yet.
    if (raw.shots.length === 0) return;
    expect(checkShots(parsePlan(raw, config).shots)).toEqual([]);
  });
});
