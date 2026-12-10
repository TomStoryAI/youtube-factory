import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Episode } from '../episodes/schema';

/** `public/shots/...` references the working folder `shots/...`. */
function workingPath(publicPath: string): string {
  return publicPath.startsWith('public/') ? publicPath.slice('public/'.length) : publicPath;
}

function ensureAsset(publicPath: string, label: string): string {
  const source = workingPath(publicPath);
  if (existsSync(source)) {
    mkdirSync(dirname(publicPath), { recursive: true });
    copyFileSync(source, publicPath);
    return publicPath;
  }
  if (existsSync(publicPath)) {
    return publicPath;
  }
  throw new Error(`missing asset ${label}: ${source}`);
}

/**
 * Validates that every asset in the manifest exists, copies the working folders
 * into public/ for Remotion, and returns the public paths.
 * Throws with the shot id when a picked image is missing.
 */
export function prepareAssets(episode: Episode): string[] {
  const prepared: string[] = [];

  for (const shot of episode.shots) {
    prepared.push(ensureAsset(shot.image, `for shot ${shot.id}`));
  }

  prepared.push(ensureAsset(episode.vo, 'voice-over'));

  if (episode.music) {
    prepared.push(ensureAsset(episode.music.file, 'music bed'));
  }

  for (const shot of episode.shots) {
    for (const sfx of shot.sfx ?? []) {
      prepared.push(ensureAsset(sfx.file, `sfx for shot ${shot.id}`));
    }
  }

  if (episode.captionsFile) {
    prepared.push(ensureAsset(`public/${episode.captionsFile}`, 'captions'));
  }

  return prepared;
}

const isDirectRun = process.argv[1]?.replace(/\\/g, '/').endsWith('/src/cli/prepare-assets.ts');

if (isDirectRun) {
  const manifest = process.argv[2] ?? 'episodes/001/episode.json';
  import('node:fs').then(async ({ readFileSync }) => {
    const { parseEpisode } = await import('../episodes/schema');
    const episode = parseEpisode(JSON.parse(readFileSync(manifest, 'utf8')));
    const copied = prepareAssets(episode);
    console.log(`prepared ${copied.length} assets for episode ${episode.id}`);
  });
}
