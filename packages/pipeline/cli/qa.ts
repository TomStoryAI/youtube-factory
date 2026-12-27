import { readFileSync } from 'node:fs';
import { animationOf, loadPipelineConfig } from '../config';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';
import { checkLoopSeam } from '../qa/loop';
import { qaFile } from '../qa/run';

async function main() {
  const config = await loadPipelineConfig();
  const episode = process.argv[2] ?? '001';

  let paths: ReturnType<typeof episodePaths> | undefined;
  try {
    paths = episodePaths(episode, resolveEpisodeSlug(episode));
  } catch {
    paths = undefined;
  }
  const file = process.argv[3] ?? paths?.final;

  if (!file) {
    console.error('usage: npm run qa -- <episode> <file>');
    process.exit(1);
  }

  let expectedDurationSec: number | undefined;
  try {
    if (!paths) throw new Error('no episode');
    const manifest = JSON.parse(readFileSync(paths.manifest, 'utf8')) as {
      shots: { end: number }[];
    };
    expectedDurationSec = manifest.shots[manifest.shots.length - 1].end;
  } catch {
    // No manifest (e.g. an ad-hoc file): keep the 180 s cap only.
  }

  const result = await qaFile(file, expectedDurationSec, config);
  const failures = [...result.failures];
  if (config.format.loopSeamQa && expectedDurationSec !== undefined) {
    const seam = await checkLoopSeam(file, expectedDurationSec, animationOf(config).fps);
    if (!seam.ok) failures.push(...seam.failures);
  }
  if (failures.length === 0) {
    console.log(`QA ok: ${file}`);
    return;
  }

  console.error(`QA failed for ${file}:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
