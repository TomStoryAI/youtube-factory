import { readFileSync } from 'node:fs';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';
import { qaFile } from '../qa/run';

async function main() {
  const episode = process.argv[2] ?? '001';

  let defaultFile: string | undefined;
  try {
    defaultFile = episodePaths(episode, resolveEpisodeSlug(episode)).final;
  } catch {
    defaultFile = undefined;
  }
  const file = process.argv[3] ?? defaultFile;

  if (!file) {
    console.error('usage: npm run qa -- <episode> <file>');
    process.exit(1);
  }

  let expectedDurationSec: number | undefined;
  try {
    const manifest = JSON.parse(
      readFileSync(`episodes/${episode}/episode.json`, 'utf8'),
    ) as { shots: { end: number }[] };
    expectedDurationSec = manifest.shots[manifest.shots.length - 1].end;
  } catch {
    // No manifest (e.g. an ad-hoc file): keep the 60 s cap only.
  }

  const result = await qaFile(file, expectedDurationSec);
  if (result.ok) {
    console.log(`QA ok: ${file}`);
    return;
  }

  console.error(`QA failed for ${file}:`);
  for (const failure of result.failures) console.error(`  - ${failure}`);
  process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
