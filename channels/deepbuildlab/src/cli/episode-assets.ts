import { loadPipelineConfig } from '@youtube-factory/pipeline/config';
import { episodePaths } from '@youtube-factory/pipeline/episodes/paths';
import { loadPlan } from '@youtube-factory/pipeline/episodes/plan';
import { missingCaptures } from '@youtube-factory/pipeline/episodes/shot-sheet';

const id = process.argv.slice(2).find((arg) => !arg.startsWith('--'));

if (!id) {
  console.error('usage: npm run episode:assets -- <id>');
  process.exit(1);
}

const config = await loadPipelineConfig();

try {
  const plan = loadPlan(id, '.', config);
  const paths = episodePaths(id, plan.slug);
  const missing = missingCaptures(plan, paths);
  if (missing.length > 0) {
    console.error(`missing ${missing.length} capture(s) for episode ${id}:`);
    for (const file of missing) console.error(`  - ${file}`);
    process.exit(1);
  }
  const captureCount = plan.shots.filter((shot) => shot.source === 'capture').length;
  console.log(`captures ok: ${captureCount}`);
  if (captureCount === 0) console.log('no capture shots planned (scene-only plan)');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
