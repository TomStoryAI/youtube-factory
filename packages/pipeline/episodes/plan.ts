import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import { episodePaths, resolveEpisodeFolder } from './paths';
import { parseScene, type SceneSpec } from './scenes';
import type { MotionType } from './schema';

export interface PlanSfx {
  cue: string;
  at: string | number;
  gainDb?: number;
}

export type PlanShotSource = 'capture' | 'scene';

export interface PlanShot {
  id: string;
  beat: string;
  scriptLine: string;
  keywords: string[];
  source?: PlanShotSource;
  prompt: string;
  refs: string[];
  scene?: SceneSpec;
  motion: MotionType;
  sfx?: PlanSfx[];
  durationHint?: number;
}

export interface EpisodePlan {
  id: string;
  title: string;
  slug: string;
  sourceScript: string;
  script: string;
  targetDuration: number;
  imageOptions: number;
  styleSuffix: string;
  refs: Record<string, string[]>;
  shots: PlanShot[];
  audio: { vo?: string; music?: string; musicGainDb?: number; sfxDir: string };
}

const ALL_MOTIONS = [
  'zoomIn',
  'zoomOut',
  'panLeft',
  'panRight',
  'panUp',
  'panDown',
  'static',
] as const;

const sfxSchema = z.object({
  cue: z.string().min(1),
  at: z.union([z.string().min(1), z.number().nonnegative()]),
  gainDb: z.number().optional(),
});

const planShotSchema = z.object({
  id: z.string().min(1),
  beat: z.string().min(1),
  scriptLine: z.string().min(1),
  keywords: z.array(z.string().min(1)),
  source: z.enum(['capture', 'scene']).optional(),
  prompt: z.string().min(1).optional(),
  refs: z.array(z.string().min(1)).optional(),
  scene: z.unknown().optional(),
  motion: z.enum(ALL_MOTIONS).optional(),
  sfx: z.array(sfxSchema).optional(),
  durationHint: z.number().positive().optional(),
});

const planSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  slug: z.string().min(1),
  sourceScript: z.string().min(1),
  script: z.string().min(1),
  targetDuration: z.number(),
  imageOptions: z.number().int().min(1).max(4).optional(),
  styleSuffix: z.string().optional(),
  refs: z.record(z.string(), z.array(z.string().min(1))).optional(),
  shots: z.array(planShotSchema).min(1),
  audio: z.object({
    vo: z.string().min(1).optional(),
    music: z.string().min(1).optional(),
    musicGainDb: z.number().optional(),
    sfxDir: z.string().min(1),
  }),
});

/**
 * Validates a creative plan against a channel's format config. Prompt-based
 * formats require `prompt`/`refs`/`motion` and the style suffix in every
 * prompt; scene-enabled formats require `source` (`capture` or `scene`) and a
 * valid scene spec for scene shots.
 */
export function parsePlan(
  input: unknown,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): EpisodePlan {
  const result = planSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`invalid plan: ${result.error.message}`);
  }
  const raw = result.data;
  const { targetDuration, planShots, allowedMotions, promptBased, scenes } = config.format;

  if (!raw.audio.vo && !config.format.silent) {
    throw new Error('invalid plan: audio.vo is required, only silent formats have no voice');
  }

  const range = `${targetDuration.min}–${targetDuration.max} seconds`;
  if (raw.targetDuration < targetDuration.min || raw.targetDuration > targetDuration.max) {
    throw new Error(`invalid plan: targetDuration must be ${range}`);
  }
  const shotRange = `${planShots.min}–${planShots.max} shots`;
  if (raw.shots.length < planShots.min || raw.shots.length > planShots.max) {
    throw new Error(`invalid plan: plan needs ${shotRange}`);
  }

  const ids = new Set<string>();
  const shots: PlanShot[] = raw.shots.map((shot) => {
    if (ids.has(shot.id)) {
      throw new Error(`shot ids must be unique; duplicate ${shot.id}`);
    }
    ids.add(shot.id);

    if (scenes) {
      const source = shot.source;
      if (source === 'scene') {
        if (shot.scene === undefined) {
          throw new Error(`shot ${shot.id}: scene source needs a scene spec`);
        }
        return {
          id: shot.id,
          beat: shot.beat,
          scriptLine: shot.scriptLine,
          keywords: shot.keywords,
          source,
          prompt: '',
          refs: [],
          scene: parseScene(shot.scene),
          motion: shot.motion ?? 'zoomIn',
          ...(shot.sfx ? { sfx: shot.sfx } : {}),
          ...(shot.durationHint !== undefined ? { durationHint: shot.durationHint } : {}),
        };
      }
      if (source !== 'capture') {
        throw new Error(`shot ${shot.id}: source must be "capture" or "scene"`);
      }
      if (shot.scene !== undefined) {
        throw new Error(`shot ${shot.id}: capture shot must not have a scene`);
      }
      return {
        id: shot.id,
        beat: shot.beat,
        scriptLine: shot.scriptLine,
        keywords: shot.keywords,
        source,
        prompt: '',
        refs: [],
        motion: shot.motion ?? 'zoomIn',
        ...(shot.sfx ? { sfx: shot.sfx } : {}),
        ...(shot.durationHint !== undefined ? { durationHint: shot.durationHint } : {}),
      };
    }

    if (!promptBased) {
      throw new Error('pipeline config must enable promptBased or scenes');
    }
    if (shot.prompt === undefined || shot.refs === undefined || shot.motion === undefined) {
      throw new Error(`shot ${shot.id} needs prompt, refs and motion`);
    }
    return {
      id: shot.id,
      beat: shot.beat,
      scriptLine: shot.scriptLine,
      keywords: shot.keywords,
      source: 'capture',
      prompt: shot.prompt,
      refs: shot.refs,
      motion: shot.motion,
      ...(shot.sfx ? { sfx: shot.sfx } : {}),
      ...(shot.durationHint !== undefined ? { durationHint: shot.durationHint } : {}),
    };
  });

  for (const shot of shots) {
    if (!allowedMotions.includes(shot.motion)) {
      throw new Error(`shot ${shot.id} motion "${shot.motion}" is not allowed in this format`);
    }
  }

  const styleSuffix = raw.styleSuffix ?? '';
  if (promptBased) {
    if (!styleSuffix) throw new Error('invalid plan: styleSuffix is required');
    for (const shot of shots) {
      if (!shot.prompt.includes(styleSuffix)) {
        throw new Error(`shot ${shot.id} prompt is missing the style suffix`);
      }
    }
  }

  const plan: EpisodePlan = {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    sourceScript: raw.sourceScript,
    script: raw.script,
    targetDuration: raw.targetDuration,
    imageOptions: raw.imageOptions ?? config.format.defaultImageOptions,
    styleSuffix,
    refs: raw.refs ?? {},
    shots,
    audio: raw.audio,
  };
  return plan;
}

/**
 * Checks the files the plan points at. Returns every failure instead of
 * throwing so the CLI can show all missing assets at once. Capture PNGs are
 * only required with `requireMedia` so G1 can review the plan before assets
 * exist; prompt/ref checks apply to prompt-based formats.
 */
export function checkPlanFiles(
  plan: EpisodePlan,
  root = '.',
  options: { requireMedia?: boolean; config?: PipelineConfig } = {},
): string[] {
  const config = options.config ?? DEFAULT_PIPELINE_CONFIG;
  const failures: string[] = [];
  const exists = (path: string) => existsSync(join(root, path));

  if (!exists(plan.sourceScript)) failures.push(`missing source script: ${plan.sourceScript}`);
  if (!exists(plan.script)) failures.push(`missing spoken script: ${plan.script}`);

  if (options.requireMedia) {
    if (plan.audio.vo && !exists(plan.audio.vo)) failures.push(`missing raw VO: ${plan.audio.vo}`);
    if (plan.audio.music && !exists(plan.audio.music)) {
      failures.push(`missing music bed: ${plan.audio.music}`);
    }
    if (config.format.scenes) {
      const paths = episodePaths(plan.id, plan.slug);
      for (const shot of plan.shots) {
        if (shot.source !== 'capture') continue;
        const capture = `${paths.pickedShots}/${shot.id}.png`;
        if (!exists(capture)) failures.push(`missing capture for shot ${shot.id}: ${capture}`);
      }
    }
  }

  if (config.format.promptBased) {
    for (const [key, files] of Object.entries(plan.refs)) {
      for (const file of files) {
        if (!exists(file)) failures.push(`missing ref file for ${key}: ${file}`);
      }
    }
    for (const shot of plan.shots) {
      for (const ref of shot.refs) {
        if (!(ref in plan.refs)) {
          failures.push(`shot ${shot.id} references unknown ref key "${ref}"`);
        }
      }
    }
  }

  return failures;
}

/** One compact row per shot for the human gate. */
export function formatPlanTable(
  plan: EpisodePlan,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): string {
  if (config.format.scenes) {
    const header = 'shot  beat          source   kind        hint    sfx';
    const rows = plan.shots.map((shot) =>
      [
        shot.id.padEnd(4),
        shot.beat.slice(0, 12).padEnd(12),
        (shot.source ?? 'capture').padEnd(8),
        (shot.scene?.kind ?? 'capture').padEnd(10),
        `${shot.durationHint ?? '-'}`.padEnd(6),
        String(shot.sfx?.length ?? 0),
      ].join('  '),
    );
    return [header, ...rows].join('\n');
  }
  const header = 'shot  beat          hint    refs  options';
  const rows = plan.shots.map((shot) =>
    [
      shot.id,
      shot.beat.slice(0, 12).padEnd(12),
      `${shot.durationHint ?? '-'}`.padEnd(6),
      String(shot.refs.length).padEnd(4),
      String(plan.imageOptions),
    ].join('  '),
  );
  return [header, ...rows].join('\n');
}

/** Reads and validates episodes/<id>-<slug>/work/plan.json. */
export function loadPlan(
  id: string,
  root = '.',
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): EpisodePlan {
  const folder = resolveEpisodeFolder(id, root);
  const path = join(root, 'episodes', folder, 'work', 'plan.json');
  if (!existsSync(path)) {
    throw new Error(`missing ${path} - run npm run episode:new -- ${id} "<Titel>" first`);
  }
  const plan = parsePlan(JSON.parse(readFileSync(path, 'utf8')), config);
  if (plan.id !== id) {
    throw new Error(`plan id ${plan.id} does not match episode ${id}`);
  }
  return plan;
}
