import { existsSync, readFileSync } from 'node:fs';
import { assertEpisodeOwnership } from '../episodes/ownership';
import { episodePaths } from '../episodes/paths';
import { checkPlanFiles, formatPlanTable, loadPlan, parsePlan } from '../episodes/plan';
import { parseEpisode } from '../episodes/schema';
import { syncPromptsFromSheet } from '../images/prompt-source';

const id = process.argv[2];

if (!id) {
  console.error('usage: npm run episode:check -- <id>');
  process.exit(1);
}

try {
  const loaded = loadPlan(id);
  const paths = episodePaths(id, loaded.slug);
  const synced = syncPromptsFromSheet(loaded, paths);
  const plan = synced.changed.length > 0 ? parsePlan(synced.plan) : loaded;
  if (synced.changed.length > 0) {
    console.log(`synced prompts.md -> ${paths.plan}: ${synced.changed.join(' ')}`);
  }
  const failures = checkPlanFiles(plan);
  const manifestPath = paths.manifest;

  if (existsSync(manifestPath)) {
    try {
      const manifest = parseEpisode(JSON.parse(readFileSync(manifestPath, 'utf8')));
      assertEpisodeOwnership(id, manifest, paths, manifestPath);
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
