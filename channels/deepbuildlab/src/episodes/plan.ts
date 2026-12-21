import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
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
  source: PlanShotSource;
  scene?: SceneSpec;
  motion?: MotionType;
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
  shots: PlanShot[];
  audio: { vo: string; music?: string; musicGainDb?: number; sfxDir: string };
}

const MOTIONS = ['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'panUp', 'panDown'] as const;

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
  source: z.enum(['capture', 'scene']),
  scene: z.unknown().optional(),
  motion: z.enum(MOTIONS).optional(),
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
    .min(25, { message: 'targetDuration must be 25–40 seconds' })
    .max(40, { message: 'targetDuration must be 25–40 seconds' }),
  shots: z
    .array(planShotSchema)
    .min(8, { message: 'plan needs 8–18 shots' })
    .max(18, { message: 'plan needs 8–18 shots' }),
  audio: z.object({
    vo: z.string().min(1),
    music: z.string().min(1).optional(),
    musicGainDb: z.number().optional(),
    sfxDir: z.string().min(1),
  }),
});

/**
 * Validates a creative plan. Each shot is either a real capture (`source:
 * capture`, needs a redacted PNG under work/shots/picked/<id>.png) or a typed
 * Remotion scene (`source: scene`, needs a valid scene spec). Capture shots
 * default to a gentle `zoomIn`; the 25–40 s window and 8–18 shots are hard
 * limits of the Deep Build Lab format.
 */
export function parsePlan(input: unknown): EpisodePlan {
  const result = planSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`invalid plan: ${result.error.message}`);
  }

  const plan = result.data as unknown as EpisodePlan;
  const ids = new Set<string>();
  for (const shot of plan.shots) {
    if (ids.has(shot.id)) {
      throw new Error(`shot ids must be unique; duplicate ${shot.id}`);
    }
    ids.add(shot.id);
  }

  const shots: PlanShot[] = plan.shots.map((shot) => {
    const normalized: PlanShot = { ...shot, motion: shot.motion ?? 'zoomIn' };
    if (shot.source === 'scene') {
      if (shot.scene === undefined) {
        throw new Error(`shot ${shot.id}: scene source needs a scene spec`);
      }
      normalized.scene = parseScene(shot.scene);
    } else {
      if (shot.scene !== undefined) {
        throw new Error(`shot ${shot.id}: capture shot must not have a scene`);
      }
      delete normalized.scene;
    }
    return normalized;
  });

  return { ...plan, shots };
}

/**
 * Checks the files the plan points at. Returns every failure instead of
 * throwing so the CLI can show all missing assets at once. Capture PNGs and
 * media are only required with `requireMedia` so G1 can review the plan before
 * assets exist.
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
    const paths = episodePaths(plan.id, plan.slug);
    for (const shot of plan.shots) {
      if (shot.source !== 'capture') continue;
      const capture = `${paths.pickedShots}/${shot.id}.png`;
      if (!exists(capture)) failures.push(`missing capture for shot ${shot.id}: ${capture}`);
    }
  }

  return failures;
}

/** One compact row per shot for the human gate. */
export function formatPlanTable(plan: EpisodePlan): string {
  const header = 'shot  beat          source   kind        hint    sfx';
  const rows = plan.shots.map((shot) =>
    [
      shot.id.padEnd(4),
      shot.beat.slice(0, 12).padEnd(12),
      shot.source.padEnd(8),
      (shot.scene?.kind ?? 'capture').padEnd(10),
      `${shot.durationHint ?? '-'}`.padEnd(6),
      String(shot.sfx?.length ?? 0),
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
