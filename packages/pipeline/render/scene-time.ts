import { useVideoConfig as useRealConfig, useCurrentFrame as useRealFrame } from 'remotion';
import type { Shot } from '../episodes/schema';

/**
 * All scenes count in thirtieths of a second. At 60 fps they get the moments in between as
 * fractions (12, 12.5, 13 ...), so the same drawing code moves smoothly at every frame rate.
 * Scenes import the two hooks from here instead of from 'remotion'; only <Sequence> and
 * picture files work with real frames.
 */
export const SCENE_FPS = 30;

/** Time inside the current sequence in thirtieths of a second. */
export function useCurrentFrame(): number {
  const { fps } = useRealConfig();
  return (useRealFrame() * SCENE_FPS) / fps;
}

export function useVideoConfig(): ReturnType<typeof useRealConfig> {
  const config = useRealConfig();
  return {
    ...config,
    fps: SCENE_FPS,
    durationInFrames: (config.durationInFrames * SCENE_FPS) / config.fps,
  };
}

/** Keeps a drawing for a while when a channel wants fewer poses per second than frames. */
export function hold(frame: number, poses = Number.POSITIVE_INFINITY): number {
  const step = SCENE_FPS / poses;
  return step <= 0.5 ? frame : Math.floor(frame / step + 1e-6) * step;
}

export interface ShotTimes {
  /** Real frames for <Sequence>. */
  from: number;
  durationInFrames: number;
  /** The same in scene time, for everything that is drawn. */
  sceneFrom: number;
  sceneLength: number;
}

/**
 * Both ends are rounded on the film's own time line. Rounding start and length separately left
 * an empty picture between some shots.
 */
export function shotTimes(shot: Pick<Shot, 'start' | 'end'>, fps: number): ShotTimes {
  const from = Math.round(shot.start * fps);
  const durationInFrames = Math.round(shot.end * fps) - from;
  return {
    from,
    durationInFrames,
    sceneFrom: (from * SCENE_FPS) / fps,
    sceneLength: (durationInFrames * SCENE_FPS) / fps,
  };
}
