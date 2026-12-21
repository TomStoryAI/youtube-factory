import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { stagedPath } from '../episodes/paths';
import type { Episode } from '../episodes/schema';

/** Logical `public/...` manifest paths map to working files at the repo root. */
function workingPath(publicPath: string): string {
  return publicPath.startsWith('public/') ? publicPath.slice('public/'.length) : publicPath;
}

/**
 * Copies the working asset to the physical staging folder (`build/public/...`)
 * and returns the logical `public/...` path the manifest keeps.
 */
function ensureAsset(publicPath: string, label: string, root = '.'): string {
  const source = join(root, workingPath(publicPath));
  if (!existsSync(source)) {
    throw new Error(`missing asset ${label}: ${workingPath(publicPath)}`);
  }
  const dest = join(root, stagedPath(publicPath));
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(source, dest);
  return publicPath;
}

/**
 * Validates that every asset in the manifest exists, copies the working files
 * into build/public/ for Remotion, and returns the logical public paths.
 * Scene shots have no working file and are skipped; a missing capture throws
 * with the shot id.
 */
export function prepareAssets(episode: Episode, root = '.'): string[] {
  const prepared: string[] = [];

  for (const shot of episode.shots) {
    if (shot.image === undefined) continue;
    prepared.push(ensureAsset(shot.image, `for shot ${shot.id}`, root));
  }

  prepared.push(ensureAsset(episode.vo, 'voice-over', root));

  if (episode.music) {
    prepared.push(ensureAsset(episode.music.file, 'music bed', root));
  }

  for (const shot of episode.shots) {
    for (const sfx of shot.sfx ?? []) {
      prepared.push(ensureAsset(sfx.file, `sfx for shot ${shot.id}`, root));
    }
  }

  if (episode.captionsFile) {
    prepared.push(ensureAsset(`public/${episode.captionsFile}`, 'captions', root));
  }

  return prepared;
}

/**
 * Production renders need real captions; an empty placeholder must not ship a
 * captioned-by-design video with no captions.
 */
export function assertProductionCaptions(captionsFile: string | undefined): void {
  if (!captionsFile) {
    throw new Error(
      'captions are missing from the manifest - run npm run episode:captions -- <id>',
    );
  }
  if (!existsSync(captionsFile)) {
    throw new Error(
      `captions file ${captionsFile} is missing - run npm run episode:captions -- <id>`,
    );
  }
  const pages = JSON.parse(readFileSync(captionsFile, 'utf8'));
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error(
      `captions in ${captionsFile} are empty - run npm run episode:captions -- <id> before rendering`,
    );
  }
}
