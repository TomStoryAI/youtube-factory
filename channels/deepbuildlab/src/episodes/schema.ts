import { z } from 'zod';
import { parseScene, type SceneSpec } from './scenes';

export type MotionType =
  | 'zoomIn'
  | 'zoomOut'
  | 'panLeft'
  | 'panRight'
  | 'panUp'
  | 'panDown'
  | 'static';

export interface Motion {
  type: MotionType;
  intensity?: number;
}

export interface Overlay {
  text: string;
  start: number;
  end: number;
  style: 'hook' | 'title' | 'label' | 'cta';
}

export interface Sfx {
  file: string;
  at: number;
  gainDb?: number;
}

export interface Shot {
  id: string;
  start: number;
  end: number;
  image?: string;
  scene?: SceneSpec;
  loopBack?: boolean;
  motion: Motion;
  overlays?: Overlay[];
  sfx?: Sfx[];
}

export interface Episode {
  id: string;
  title: string;
  width: 1080;
  height: 1920;
  fps: 30;
  vo: string;
  music?: { file: string; gainDb: number };
  shots: Shot[];
  captionsFile?: string;
}

const motionSchema = z.object({
  type: z.enum(['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'panUp', 'panDown', 'static']),
  intensity: z.number().positive().optional(),
});

const overlaySchema = z.object({
  text: z.string().min(1),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  style: z.enum(['hook', 'title', 'label', 'cta']),
});

const sfxSchema = z.object({
  file: z.string().min(1),
  at: z.number().nonnegative(),
  gainDb: z.number().optional(),
});

const shotSchema = z.object({
  id: z.string().min(1),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  image: z.string().min(1).optional(),
  scene: z.unknown().optional(),
  loopBack: z.boolean().optional(),
  motion: motionSchema,
  overlays: z.array(overlaySchema).optional(),
  sfx: z.array(sfxSchema).optional(),
});

const episodeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  width: z.literal(1080),
  height: z.literal(1920),
  fps: z.literal(30),
  vo: z.string().min(1),
  music: z.object({ file: z.string().min(1), gainDb: z.number() }).optional(),
  shots: z.array(shotSchema).min(1),
  captionsFile: z.string().optional(),
});

/**
 * Validates an episode manifest. Enforces the production constraints the
 * renderer relies on: contiguous shots from zero, a 40 s hard cap, exactly one
 * source per shot (a real capture image or a typed Remotion scene), capture
 * images inside the staged public namespace, a frozen first scene frame in
 * the loop-back, and overlays inside their shot window.
 */
export function parseEpisode(input: unknown): Episode {
  const result = episodeSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`invalid episode: ${result.error.message}`);
  }

  const episode = result.data as unknown as Episode;
  const shots = episode.shots;

  if (shots[0].start !== 0) {
    throw new Error(`episode must start at 0, shot ${shots[0].id} starts at ${shots[0].start}`);
  }

  for (let i = 1; i < shots.length; i++) {
    const prev = shots[i - 1];
    const shot = shots[i];
    if (shot.start !== prev.end) {
      throw new Error(
        `gap or overlap between shot ${prev.id} (ends ${prev.end}) and shot ${shot.id} (starts ${shot.start})`,
      );
    }
  }

  const last = shots[shots.length - 1];
  if (last.end > 40) {
    throw new Error(`episode must not exceed 40 seconds, last shot ends at ${last.end}`);
  }

  for (const shot of shots) {
    const hasImage = shot.image !== undefined;
    const hasScene = shot.scene !== undefined;
    if (hasImage === hasScene) {
      throw new Error(`shot ${shot.id} needs exactly one of image or scene`);
    }
    if (hasImage && !shot.image!.startsWith('public/')) {
      throw new Error(`shot ${shot.id} image must be under public/, got ${shot.image}`);
    }
    let scene: SceneSpec | undefined;
    if (hasScene) {
      scene = parseScene(shot.scene);
      shot.scene = scene;
      if (shot.loopBack && scene.frozenFrame !== 0) {
        throw new Error(
          `loop-back scene shot ${shot.id} needs scene.frozenFrame === 0 so the last frame matches frame 0`,
        );
      }
    }
    if (shot.end <= shot.start) {
      throw new Error(`shot ${shot.id} ends before it starts`);
    }
    for (const overlay of shot.overlays ?? []) {
      if (overlay.start < shot.start || overlay.end > shot.end || overlay.end <= overlay.start) {
        throw new Error(`overlay "${overlay.text}" outside shot ${shot.id} window`);
      }
    }
  }

  return episode;
}
