import { readFileSync } from 'node:fs';
import { loadPipelineConfig } from '@youtube-factory/pipeline/config';
import { loadPlan } from '@youtube-factory/pipeline/episodes/plan';
import { checkShots } from '../cartoon/schema';

const id = process.argv[2];
if (!id) {
  console.error('usage: npm run cartoon:check -- <id>');
  process.exit(1);
}

try {
  const plan = loadPlan(id, '.', await loadPipelineConfig());
  const spoken = readFileSync(plan.script, 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^#.*$/gm, '');
  const problems = checkShots(plan.shots, spoken);
  if (problems.length > 0) {
    console.error(`episode ${id}: ${problems.length} problem(s)`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(`cartoon ok: ${id} (${plan.shots.length} shots)`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
