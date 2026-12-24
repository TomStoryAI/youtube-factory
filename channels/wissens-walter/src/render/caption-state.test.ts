import type { CaptionPage } from '@youtube-factory/pipeline/captions/group';
import { expect, it } from 'vitest';
import { captionState } from './caption-state';

const pages = [
  {
    startMs: 0,
    endMs: 700,
    text: 'Kitzel dich',
    tokens: [
      { text: 'Kitzel', startMs: 0, endMs: 350 },
      { text: 'dich', startMs: 350, endMs: 700 },
    ],
  },
] as unknown as CaptionPage[];

it('hides captions on frame 0 so the loop seam stays clean', () => {
  expect(captionState(pages, 0, 30)).toBeNull();
});

it('picks the page and the spoken token of the frame', () => {
  expect(captionState(pages, 5, 30)?.activeIndex).toBe(0);
  expect(captionState(pages, 12, 30)?.activeIndex).toBe(1);
  expect(captionState(pages, 60, 30)).toBeNull();
});
