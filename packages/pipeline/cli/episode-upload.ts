import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadPipelineConfig } from '../config';
import { episodePaths } from '../episodes/paths';
import { loadPlan } from '../episodes/plan';
import { buildUploadSheet } from '../upload/sheet';

const args = process.argv.slice(2);
const id = args.find((arg) => !arg.startsWith('--'));
const force = args.includes('--force');

if (!id) {
  console.error('usage: npm run episode:upload -- <id> [--force]');
  process.exit(1);
}

const config = await loadPipelineConfig();

try {
  const plan = loadPlan(id, '.', config);
  const out = episodePaths(id, plan.slug).upload;

  if (existsSync(out) && !force) {
    console.error(`${out} exists - pass --force to refresh it`);
    process.exit(1);
  }

  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buildUploadSheet(plan, config));
  console.log(`wrote ${out}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
