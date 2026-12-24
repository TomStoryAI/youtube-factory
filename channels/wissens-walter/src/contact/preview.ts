import { existsSync, readFileSync } from 'node:fs';
import type { PipelineConfig } from '@youtube-factory/pipeline/config';
import type { EpisodePaths } from '@youtube-factory/pipeline/episodes/paths';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';
import { buildPreviewManifest } from '@youtube-factory/pipeline/episodes/preview';
import { type Episode, parseEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { buildManifest } from '@youtube-factory/pipeline/episodes/timeline';

export interface PreviewChoice {
  manifest: Episode;
  /** True when the preview follows the real caption-anchored cut and shows the caption plate. */
  withCaptions: boolean;
}

/**
 * The animated G2 preview: when word-timed `work/captions.json` exists (voice
 * already approved), the preview uses the real caption-anchored timeline and
 * shows the bottom caption plate; otherwise it falls back to the caption-free
 * durationHint preview, like Deep Build Lab.
 */
export function previewManifestFor(
  plan: EpisodePlan,
  paths: EpisodePaths,
  config: PipelineConfig,
): PreviewChoice {
  if (existsSync(paths.captions)) {
    const captions = JSON.parse(readFileSync(paths.captions, 'utf8'));
    if (Array.isArray(captions) && captions.length > 0) {
      const manifest = parseEpisode(buildManifest(plan, captions, paths, config), config);
      return { manifest, withCaptions: true };
    }
  }
  return { manifest: buildPreviewManifest(plan, paths, config), withCaptions: false };
}
