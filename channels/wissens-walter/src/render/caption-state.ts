import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';

export interface CaptionState {
  page: CaptionPage;
  /** Index of the token being spoken, or -1 before the first token. */
  activeIndex: number;
}

/**
 * The caption page and spoken word for a frame. Frame 0 is always clean so
 * the closing loop-back frame matches the opening frame pixel for pixel.
 */
export function captionState(
  pages: CaptionPage[],
  frame: number,
  fps: number,
): CaptionState | null {
  if (frame === 0) return null;
  const timeMs = (frame / fps) * 1000;
  const page = pages.find((candidate) => timeMs >= candidate.startMs && timeMs < candidate.endMs);
  if (!page) return null;
  const tokens = page.tokens ?? [];
  let activeIndex = -1;
  for (let i = 0; i < tokens.length; i++) {
    if (timeMs >= tokens[i].startMs) activeIndex = i;
  }
  return { page, activeIndex };
}
