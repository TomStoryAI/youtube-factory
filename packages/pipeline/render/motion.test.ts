import { describe, expect, it } from 'vitest';
import type { CaptionPage } from '../captions/group';
import { activeCaption } from './captions';
import { motionStyle } from './motion';

describe('motionStyle', () => {
  it('zoomIn starts at scale 1 and ends near scale 1.08', () => {
    const start = motionStyle(0, 30, 90, { type: 'zoomIn' });
    const end = motionStyle(89, 30, 90, { type: 'zoomIn' });

    expect(String(start.transform)).toMatch(/scale\(1(\.0+)?\)/);
    const endScale = Number(/scale\(([\d.]+)\)/.exec(String(end.transform))![1]);
    expect(endScale).toBeGreaterThan(1.07);
    expect(endScale).toBeLessThan(1.09);
  });

  it('panRight translates the image', () => {
    const start = motionStyle(0, 30, 90, { type: 'panRight' });
    const end = motionStyle(89, 30, 90, { type: 'panRight' });

    expect(String(start.transform)).toContain('translateX(0%)');
    const match = /translateX\((-?[\d.]+)%\)/.exec(String(end.transform))!;
    expect(Number(match[1])).toBeLessThan(0);
  });

  it('static matches the opening frame of zoomIn so the loop seam is identical', () => {
    const opening = motionStyle(0, 30, 90, { type: 'zoomIn' });
    const loopFrame = motionStyle(23, 30, 24, { type: 'static' });

    expect(loopFrame.transform).toBe(opening.transform);
    expect(loopFrame.transform).toBe('scale(1)');
  });

  it('pans overscan so the frame edge is never exposed', () => {
    for (const type of ['panLeft', 'panRight', 'panUp', 'panDown'] as const) {
      const end = motionStyle(89, 30, 90, { type });
      expect(String(end.transform)).toMatch(/scale\(1\.08\)/);
    }
  });
});

describe('activeCaption', () => {
  const pages: CaptionPage[] = [
    { text: 'a b', startMs: 0, endMs: 500, tokens: [] },
    { text: 'c', startMs: 500, endMs: 1000, tokens: [] },
  ];

  it('returns the page covering the frame', () => {
    expect(activeCaption(pages, 5, 30)?.text).toBe('a b');
    expect(activeCaption(pages, 15, 30)?.text).toBe('c');
    expect(activeCaption(pages, 20, 30)?.text).toBe('c');
  });

  it('returns null outside every page', () => {
    expect(activeCaption(pages, 45, 30)).toBeNull();
  });
});
