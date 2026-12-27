import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { type AnimationConfig, DEFAULT_ANIMATION, loadAnimation } from './animation/config';
import type { EpisodePlan } from './episodes/plan';
import type { MotionType } from './episodes/schema';

export interface ScaffoldInput {
  id: string;
  title: string;
  slug: string;
  styleSuffix: string;
}

export interface ScaffoldTemplates {
  script: string;
  spokenScript: string;
}

/**
 * Channel branding and copy that lives in `channels/<slug>/pipeline.config.ts`.
 * The shared pipeline never hardcodes channel names, hashtags or templates.
 */
export interface BrandConfig {
  name: string;
  language: string;
  episodeLabel: string;
  scaffold(input: ScaffoldInput): ScaffoldTemplates;
  uploadSheet(plan: EpisodePlan): string;
}

/** Format limits and feature flags for one channel pipeline. */
export interface FormatConfig {
  /** Hard cap enforced by the episode schema and QA. */
  maxEpisodeSec: number;
  targetDuration: { min: number; max: number };
  planShots: { min: number; max: number };
  allowedMotions: MotionType[];
  /** Closing loop-back segment in seconds; 0 disables it. */
  loopBackSeconds: number;
  /** Typed Remotion scene shots as shot source. */
  scenes: boolean;
  /** Prompt/ref/styleSuffix-based plans. */
  promptBased: boolean;
  /** Films without a voice: no voice file and no captions, shots follow their duration hints. */
  silent?: boolean;
  defaultTargetDuration: number;
  defaultImageOptions: number;
  defaultMusicGainDb: number;
  whisperLanguage: string;
  stripDotsInSlug: boolean;
  /** Run the frame-0 vs last-frame loop-seam QA after build. */
  loopSeamQa: boolean;
  /** episode:check syncs edits from prompts.md back into plan.json. */
  syncPromptsFromSheet: boolean;
  /** episode:prompts generates an editable prompts sheet vs a shot sheet. */
  promptsMode: 'sheet' | 'shot-sheet';
  /** Read the style suffix from content/bible/look.md during scaffold. */
  styleSuffixFromLook: boolean;
  renderEntry: string;
  compositionId: string;
}

export interface PipelineConfig {
  slug: string;
  format: FormatConfig;
  brand: BrandConfig;
  /** From `animation.json`; loadPipelineConfig fills it in, never write it into the config file. */
  animation?: AnimationConfig;
}

/** Engine, frame rate and poses of a channel. */
export function animationOf(config: PipelineConfig): AnimationConfig {
  return config.animation ?? DEFAULT_ANIMATION;
}

/** Identity helper for type-checked channel configs. */
export function definePipelineConfig(config: PipelineConfig): PipelineConfig {
  return config;
}

const ALL_MOTIONS: MotionType[] = [
  'zoomIn',
  'zoomOut',
  'panLeft',
  'panRight',
  'panUp',
  'panDown',
  'static',
];

/** Neutral defaults matching the 55 s looped format; channels override via config. */
export const DEFAULT_PIPELINE_CONFIG: PipelineConfig = {
  slug: 'default',
  format: {
    maxEpisodeSec: 55,
    targetDuration: { min: 25, max: 55 },
    planShots: { min: 8, max: 26 },
    allowedMotions: ALL_MOTIONS,
    loopBackSeconds: 0.8,
    scenes: false,
    promptBased: true,
    defaultTargetDuration: 40,
    defaultImageOptions: 1,
    defaultMusicGainDb: -40,
    whisperLanguage: 'de',
    stripDotsInSlug: false,
    loopSeamQa: false,
    syncPromptsFromSheet: true,
    promptsMode: 'sheet',
    styleSuffixFromLook: true,
    renderEntry: 'src/render/index.ts',
    compositionId: 'Episode',
  },
  brand: {
    name: 'Channel',
    language: 'de',
    episodeLabel: 'Folge',
    scaffold: ({ id, title, styleSuffix }) => ({
      script: `# ${title}\n\n**Folge ${id}** · 9:16 · ${styleSuffix}\n`,
      spokenScript: `# ${title} — Sprechtext\n`,
    }),
    uploadSheet: (plan) => `# ${plan.title} — Upload Sheet\n`,
  },
};

/**
 * Loads `pipeline.config.ts` and `animation.json` from the channel folder (the process cwd when a
 * channel script runs). CLIs call this before reading channel data.
 */
export async function loadPipelineConfig(root = process.cwd()): Promise<PipelineConfig> {
  const file = resolve(root, 'pipeline.config.ts');
  const mod = (await import(pathToFileURL(file).href)) as {
    default?: PipelineConfig;
    config?: PipelineConfig;
  };
  const config = mod.default ?? mod.config;
  if (!config?.format || !config.brand) {
    throw new Error(`${file} must export a PipelineConfig (definePipelineConfig)`);
  }
  return { ...config, animation: loadAnimation(root) };
}
