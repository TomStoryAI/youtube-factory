import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Episode } from '../episodes/schema';

/** `public/shots/...` references the working folder `shots/...`. */
function workingPath(publicPath: string): string {
  return publicPath.startsWith('public/') ? publicPath.slice('public/'.length) : publicPath;
}

function ensureAsset(publicPath: string, label: string, allowPublicOnly = false): string {
  const source = workingPath(publicPath);
  if (existsSync(source)) {
    mkdirSync(dirname(publicPath), { recursive: true });
    copyFileSync(source, publicPath);
    return publicPath;
  }
  // Shot images must come from the working folder; a stale public copy could
  // mask a deleted pick. Audio/captions may be saved directly into public/.
  if (allowPublicOnly && existsSync(publicPath)) {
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

  prepared.push(ensureAsset(episode.vo, 'voice-over', true));

  if (episode.music) {
    prepared.push(ensureAsset(episode.music.file, 'music bed', true));
  }

  for (const shot of episode.shots) {
    for (const sfx of shot.sfx ?? []) {
      prepared.push(ensureAsset(sfx.file, `sfx for shot ${shot.id}`, true));
    }
  }

  if (episode.captionsFile) {
    prepared.push(ensureAsset(`public/${episode.captionsFile}`, 'captions', true));
  }

  return prepared;
}

/**
 * Production renders need real captions; an empty placeholder must not ship a
 * captioned-by-design video with no captions.
 */
export function assertProductionCaptions(captionsFile: string | undefined): void {
  if (!captionsFile) {
    throw new Error('captions are missing from the manifest - run npm run transcribe -- <episode>');
  }
  if (!existsSync(captionsFile)) {
    throw new Error(
      `captions file ${captionsFile} is missing - run npm run transcribe -- <episode>`,
    );
  }
  const pages = JSON.parse(readFileSync(captionsFile, 'utf8'));
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error(
      `captions in ${captionsFile} are empty - run npm run transcribe -- <episode> before rendering`,
    );
  }
}

const isDirectRun = process.argv[1]?.replace(/\\/g, '/').endsWith('/src/cli/prepare-assets.ts');

if (isDirectRun) {
  const manifest = process.argv[2] ?? 'episodes/001/episode.json';
  import('node:fs').then(async ({ readFileSync: read }) => {
    const { parseEpisode } = await import('../episodes/schema');
    const episode = parseEpisode(JSON.parse(read(manifest, 'utf8')));
    assertProductionCaptions(episode.captionsFile);
    const copied = prepareAssets(episode);
    console.log(`prepared ${copied.length} assets for episode ${episode.id}`);
  });
}
