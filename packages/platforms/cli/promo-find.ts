import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadConfig } from '../promo/config';
import { findTargets, type TargetCandidate } from '../promo/find';
import { promoPaths } from '../promo/paths';
import { parseQueue } from '../promo/queue';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';

async function main(): Promise<void> {
  const paths = promoPaths();
  const config = loadConfig();
  const token = await ensureToken(paths.tokenFile);
  const client = createYouTubeClient();

  const exclude = new Set<string>();
  if (existsSync(paths.targets)) {
    try {
      const existing = JSON.parse(readFileSync(paths.targets, 'utf8')) as TargetCandidate[];
      for (const candidate of existing) exclude.add(candidate.videoId);
    } catch {
      // ignore unreadable previous targets; they are regenerated
    }
  }
  if (existsSync(paths.queue)) {
    for (const entry of parseQueue(readFileSync(paths.queue, 'utf8'))) exclude.add(entry.videoId);
  }

  const candidates = await findTargets(client, config, token, new Date(), exclude);
  mkdirSync(dirname(paths.targets), { recursive: true });
  writeFileSync(paths.targets, `${JSON.stringify(candidates, null, 2)}\n`);

  if (candidates.length === 0) {
    console.log('no new targets');
    return;
  }
  console.log(`targets: ${candidates.length} -> ${paths.targets}`);
  for (const candidate of candidates) {
    console.log(
      `${candidate.viewCount}\t${candidate.channelTitle}\t${candidate.title}\t${candidate.url}`,
    );
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
