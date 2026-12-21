import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { episodePaths } from '../episodes/paths';
import { loadPlan } from '../episodes/plan';
import { renderShotSheet } from '../episodes/shot-sheet';

const id = process.argv.slice(2).find((arg) => !arg.startsWith('--'));

if (!id) {
  console.error('usage: npm run episode:prompts -- <id>');
  process.exit(1);
}

try {
  const plan = loadPlan(id);
  const paths = episodePaths(id, plan.slug);
  mkdirSync(dirname(paths.prompts), { recursive: true });
  writeFileSync(paths.prompts, renderShotSheet(plan));
  console.log(`wrote ${paths.prompts} (${plan.shots.length} shots)`);
  console.log('review the shot sheet and scene JSON; Captures must be redacted before G2');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
