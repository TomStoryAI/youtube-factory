/** Scenes count in thirtieths of a second, see render/scene-time. */
const SCENE_FPS = 30;

/**
 * Stands in for render/scene-time inside a GSAP film, so that figures of the channel that were
 * drawn for Remotion (they ask for the current frame) can appear in it without a second drawing.
 */
let frame = 0;

/** Moment of the next drawing in seconds; may be negative, e.g. to run into the start of the film. */
export function setClock(seconds: number): void {
  frame = seconds * SCENE_FPS;
}

export const useCurrentFrame = (): number => frame;

/** For scenes that also ask for the frame rate, e.g. for a spring. */
export const useVideoConfig = () => ({ fps: SCENE_FPS, width: 1080, height: 1920 });
