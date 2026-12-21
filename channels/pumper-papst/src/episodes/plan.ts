import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { resolveEpisodeFolder } from './paths';
import type { MotionType } from './schema';

export interface PlanSfx {
  cue: string;
  at: string | number;
  gainDb?: number;
}

export interface PlanShot {
  id: string;
  beat: string;
  scriptLine: string;
  keywords: string[];
  prompt: string;
  refs: string[];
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
  audio: { vo: string; music?: string; musicGainDb?: number; sfxDir: string };
}

const MOTIONS = [
  'zoomIn',
  'zoomOut',
  'panLeft',
  'panRight',
  'panUp',
  'panDown',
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
  prompt: z.string().min(1),
  refs: z.array(z.string().min(1)),
  motion: z.enum(MOTIONS),
  sfx: z.array(sfxSchema).optional(),
  durationHint: z.number().positive().optional(),
});

const planSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  slug: z.string().min(1),
  sourceScript: z.string().min(1),
  script: z.string().min(1),
  targetDuration: z
    .number()
    .min(55, { message: 'targetDuration must be 55–180 seconds' })
    .max(180, { message: 'targetDuration must be 55–180 seconds' }),
  imageOptions: z.number().int().min(1).max(4),
  styleSuffix: z.string().min(1),
  refs: z.record(z.string(), z.array(z.string().min(1))),
  shots: z
    .array(planShotSchema)
    .min(14, { message: 'plan needs 14–26 shots' })
    .max(26, { message: 'plan needs 14–26 shots' }),
  audio: z.object({
    vo: z.string().min(1),
    music: z.string().min(1).optional(),
    musicGainDb: z.number().optional(),
    sfxDir: z.string().min(1),
  }),
});

/**
 * Validates a creative plan. The plan is the source of truth for an episode:
 * shot count, motion, style suffix and the target runtime are checked here,
 * so the image/timeline/build steps can trust it.
 */
export function parsePlan(input: unknown): EpisodePlan {
  const result = planSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`invalid plan: ${result.error.message}`);
  }

  const plan = result.data as EpisodePlan;
  const ids = new Set<string>();
  for (const shot of plan.shots) {
    if (ids.has(shot.id)) {
      throw new Error(`shot ids must be unique; duplicate ${shot.id}`);
    }
    ids.add(shot.id);
  }

  for (const shot of plan.shots) {
    if (!shot.prompt.includes(plan.styleSuffix)) {
      throw new Error(`shot ${shot.id} prompt is missing the style suffix`);
    }
  }

  return plan;
}

/**
 * Checks the files the plan points at. Returns every failure instead of
 * throwing so the CLI can show all missing assets at once.
 */
export function checkPlanFiles(
  plan: EpisodePlan,
  root = '.',
  options: { requireMedia?: boolean } = {},
): string[] {
  const failures: string[] = [];
  const exists = (path: string) => existsSync(join(root, path));

  if (!exists(plan.sourceScript)) failures.push(`missing source script: ${plan.sourceScript}`);
  if (!exists(plan.script)) failures.push(`missing spoken script: ${plan.script}`);
  if (options.requireMedia) {
    if (!exists(plan.audio.vo)) failures.push(`missing raw VO: ${plan.audio.vo}`);
    if (plan.audio.music && !exists(plan.audio.music)) {
      failures.push(`missing music bed: ${plan.audio.music}`);
    }
  }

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

  return failures;
}

/** One compact row per shot for the human gate. */
export function formatPlanTable(plan: EpisodePlan): string {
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
export function loadPlan(id: string, root = '.'): EpisodePlan {
  const folder = resolveEpisodeFolder(id, root);
  const path = join(root, 'episodes', folder, 'work', 'plan.json');
  if (!existsSync(path)) {
    throw new Error(`missing ${path} - run npm run episode:new -- ${id} "<Titel>" first`);
  }
  const plan = parsePlan(JSON.parse(readFileSync(path, 'utf8')));
  if (plan.id !== id) {
    throw new Error(`plan id ${plan.id} does not match episode ${id}`);
  }
  return plan;
}
