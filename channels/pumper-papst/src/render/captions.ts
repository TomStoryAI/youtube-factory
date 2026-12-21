import type { CaptionPage } from '../captions/group';

/**
 * Safe zones from the design spec: critical text stays out of the bottom 25%,
 * the top 10%, and the right 12% of the frame.
 */
export const SAFE = {
  maxHeightPercent: 75,
  maxWidthPercent: 88,
  minTopPercent: 10,
};

/** Returns the caption page covering this frame, or null. */
export function activeCaption(
  pages: CaptionPage[],
  frame: number,
  fps: number,
): CaptionPage | null {
  const timeMs = (frame / fps) * 1000;
  return pages.find((page) => timeMs >= page.startMs && timeMs < page.endMs) ?? null;
}
