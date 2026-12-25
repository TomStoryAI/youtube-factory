import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { CaptionPage } from '../captions/group';
import { loadPipelineConfig } from '../config';
import { episodePaths } from '../episodes/paths';
import { checkPlanFiles, loadPlan } from '../episodes/plan';
import { parseEpisode } from '../episodes/schema';
import { buildManifest } from '../episodes/timeline';

const args = process.argv.slice(2);
const id = args.find((arg) => !arg.startsWith('--'));
const force = args.includes('--force');

if (!id) {
  console.error('usage: npm run episode:timeline -- <id> [--force]');
  process.exit(1);
}

const config = await loadPipelineConfig();

try {
  const plan = loadPlan(id, '.', config);
  const failures = checkPlanFiles(plan, '.', { requireMedia: true, config });
  if (failures.length > 0) {
    console.error(`plan check failed for episode ${id}:`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }

  const paths = episodePaths(id, plan.slug);
  if (existsSync(paths.manifest) && !force) {
    throw new Error(`${paths.manifest} exists - pass --force to regenerate it`);
  }
  if (!config.format.silent && !existsSync(paths.captions)) {
    throw new Error(`missing ${paths.captions} - run npm run episode:captions -- ${id} first`);
  }

  const captions = config.format.silent
    ? []
    : (JSON.parse(readFileSync(paths.captions, 'utf8')) as CaptionPage[]);
  const manifest = buildManifest(plan, captions, paths, config);
  parseEpisode(manifest, config);

  mkdirSync(dirname(paths.manifest), { recursive: true });
  writeFileSync(paths.manifest, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(`wrote ${paths.manifest}`);
  console.log('shot  start  end    motion   sfx');
  for (const shot of manifest.shots) {
    console.log(
      `${shot.id}    ${shot.start.toFixed(2)}   ${shot.end.toFixed(2)}  ${shot.motion.type}  ${(shot.sfx ?? []).length}`,
    );
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
