import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import type { EpisodePlan } from '../episodes/plan';

/**
 * The upload sheet is a skeleton, not the creative copy: the channel brand
 * config provides the copy template; Claude fills the details at the upload
 * gate.
 */
export function buildUploadSheet(
  plan: EpisodePlan,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): string {
  return config.brand.uploadSheet(plan);
}
