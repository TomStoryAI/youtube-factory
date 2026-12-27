import { z } from 'zod';
import type { CaptionPage } from '../captions/group';
import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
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
  /** Capture/image shots; scene shots have `scene` instead. */
  image?: string;
  /** Typed Remotion scene. */
  scene?: SceneSpec;
  /** Closing loop-back segment re-showing the opening shot. */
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
  /** 60 in new episodes; older manifests say 30. The build always uses the rate of the channel. */
  fps: 30 | 60;
  /** Missing only in silent formats. */
  vo?: string;
  music?: { file: string; gainDb: number };
  shots: Shot[];
  captionsFile?: string;
}

/** What episode:build hands to the Remotion renderer of a channel. */
export interface RenderEpisode extends Omit<Episode, 'fps'> {
  fps: number;
  captions?: CaptionPage[];
  /** Folder in the public folder with the finished pictures of a blender or three film; replaces the shots. */
  film?: string;
  /** New poses per second when the channel wants fewer than frames. */
  poses?: number;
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
  fps: z.union([z.literal(30), z.literal(60)]),
  vo: z.string().min(1).optional(),
  music: z.object({ file: z.string().min(1), gainDb: z.number() }).optional(),
  shots: z.array(shotSchema).min(1),
  captionsFile: z.string().optional(),
});

/**
 * Validates an episode manifest against a channel's format config: contiguous
 * shots from zero, duration cap, allowed motions, staged paths, overlays
 * inside their shot window, and (for scene-enabled channels) exactly one
 * source per shot with scene validation and the loop-back frozen-frame rule.
 */
export function parseEpisode(
  input: unknown,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): Episode {
  const result = episodeSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`invalid episode: ${result.error.message}`);
  }

  const episode = result.data as unknown as Episode;
  const shots = episode.shots;
  if (!episode.vo && !config.format.silent) {
    throw new Error('invalid episode: the voice-over (vo) is missing');
  }
  const { maxEpisodeSec, allowedMotions, scenes } = config.format;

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
  if (last.end > maxEpisodeSec) {
    throw new Error(`episode must not exceed ${maxEpisodeSec} seconds, last shot ends at ${last.end}`);
  }

  for (const shot of shots) {
    if (!allowedMotions.includes(shot.motion.type)) {
      throw new Error(`shot ${shot.id} motion "${shot.motion.type}" is not allowed in this format`);
    }
    if (scenes) {
      const hasImage = shot.image !== undefined;
      const hasScene = shot.scene !== undefined;
      if (hasImage === hasScene) {
        throw new Error(`shot ${shot.id} needs exactly one of image or scene`);
      }
      if (hasScene) {
        const scene = parseScene(shot.scene);
        shot.scene = scene;
        if (shot.loopBack && scene.frozenFrame !== 0) {
          throw new Error(
            `loop-back scene shot ${shot.id} needs scene.frozenFrame === 0 so the last frame matches frame 0`,
          );
        }
      }
      if (hasImage && !shot.image!.startsWith('public/')) {
        throw new Error(`shot ${shot.id} image must be under public/, got ${shot.image}`);
      }
    } else {
      if (shot.scene !== undefined) {
        throw new Error(`shot ${shot.id} scene is not supported in this format`);
      }
      if (shot.image === undefined || !shot.image.startsWith('public/')) {
        throw new Error(`shot ${shot.id} image must be under public/, got ${shot.image}`);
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
