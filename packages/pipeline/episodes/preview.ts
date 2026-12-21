import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import { episodePaths, type EpisodePaths } from './paths';
import type { EpisodePlan } from './plan';
import { parseEpisode, type Episode } from './schema';
import { buildManifest } from './timeline';

/**
 * Caption-free preview manifest for the G2 contact sheet: shot timings come
 * from durationHint (fallback 1), the loop-back is included, and the schema
 * check enforces the 40 s hard limit.
 */
export function buildPreviewManifest(
  plan: EpisodePlan,
  paths: EpisodePaths = episodePaths(plan.id, plan.slug),
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): Episode {
  const manifest = buildManifest(plan, [], paths, config);
  const { captionsFile: _captions, ...preview } = manifest;
  return parseEpisode(preview, config);
}
