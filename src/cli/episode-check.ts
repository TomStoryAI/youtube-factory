import { existsSync, readFileSync } from 'node:fs';
import { episodePaths } from '../episodes/paths';
import { checkPlanFiles, formatPlanTable, loadPlan } from '../episodes/plan';
import { parseEpisode } from '../episodes/schema';

const id = process.argv[2];

if (!id) {
  console.error('usage: npm run episode:check -- <id>');
  process.exit(1);
}

try {
  const plan = loadPlan(id);
  const failures = checkPlanFiles(plan);
  const manifestPath = episodePaths(id, plan.slug).manifest;

  if (existsSync(manifestPath)) {
    try {
      parseEpisode(JSON.parse(readFileSync(manifestPath, 'utf8')));
    } catch (error) {
      failures.push(
        `manifest ${manifestPath}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  if (failures.length > 0) {
    console.error(`plan check failed for episode ${id}:`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }

  console.log(`plan ok: ${id} (${plan.shots.length} shots)`);
  console.log(formatPlanTable(plan));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
