import type React from 'react';
import type { Motion } from '../episodes/schema';

const DEFAULT_ZOOM = 0.08;
const DEFAULT_PAN_PERCENT = 4;

function progress(frame: number, durationInFrames: number): number {
  if (durationInFrames <= 1) return 0;
  return Math.min(1, Math.max(0, frame / (durationInFrames - 1)));
}

/**
 * Maps a shot's motion plan to a CSS transform for the current frame.
 * Motion is always subtle: 8% zoom or 4% pan at full intensity.
 */
export function motionStyle(
  frame: number,
  _fps: number,
  durationInFrames: number,
  motion: Motion,
): React.CSSProperties {
  const p = progress(frame, durationInFrames);
  const intensity = motion.intensity ?? 1;
  const zoom = DEFAULT_ZOOM * intensity;
  const pan = DEFAULT_PAN_PERCENT * intensity;
  // Panning a cover-fitted image exposes the frame edge unless the image is
  // scaled up by twice the pan distance (pan 4% -> scale 1.08).
  const overscan = 1 + (2 * pan) / 100;

  switch (motion.type) {
    case 'zoomIn':
      return { transform: `scale(${1 + zoom * p})` };
    case 'zoomOut':
      return { transform: `scale(${1 + zoom * (1 - p)})` };
    case 'panRight':
      return { transform: `scale(${overscan}) translateX(${-pan * p}%)` };
    case 'panLeft':
      return { transform: `scale(${overscan}) translateX(${pan * p}%)` };
    case 'panUp':
      return { transform: `scale(${overscan}) translateY(${-pan * p}%)` };
    case 'panDown':
      return { transform: `scale(${overscan}) translateY(${pan * p}%)` };
    // Loop-back frames must match the opening frame of a zoomIn shot exactly.
    case 'static':
      return { transform: 'scale(1)' };
  }
}
