import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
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
 * Throws with the shot id when a picked image is missing.
 */
export function prepareAssets(episode: Episode, root = '.'): string[] {
  const prepared: string[] = [];

  for (const shot of episode.shots) {
    if (shot.image !== undefined) {
      prepared.push(ensureAsset(shot.image, `for shot ${shot.id}`, root));
    }
  }

  if (episode.vo) prepared.push(ensureAsset(episode.vo, 'voice-over', root));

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

/** The same check for a whole episode; silent formats have no captions. */
export function assertCaptions(
  episode: Episode,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): void {
  if (!config.format.silent) assertProductionCaptions(episode.captionsFile);
}

const isDirectRun = process.argv[1]
  ?.replace(/\\/g, '/')
  .endsWith('/packages/pipeline/cli/prepare-assets.ts');

if (isDirectRun) {
  const manifest = process.argv[2] ?? 'episodes/001-die-arche-des-bizeps/work/episode.json';
  import('node:fs').then(async ({ readFileSync: read }) => {
    const { parseEpisode } = await import('../episodes/schema');
    const episode = parseEpisode(JSON.parse(read(manifest, 'utf8')));
    assertProductionCaptions(episode.captionsFile);
    const copied = prepareAssets(episode);
    console.log(`prepared ${copied.length} assets for episode ${episode.id}`);
  });
}
