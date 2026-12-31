import { describe, expect, it } from 'vitest';
import { copyArgs, copyBitrate, MAX_BYTES, mediaId, needsCopy } from './fit.mjs';

describe('a copy that Instagram keeps in 1080p', () => {
  it('leaves files below the limit alone', () => {
    expect(needsCopy(44_000_000)).toBe(false);
    expect(needsCopy(53_074_835)).toBe(true);
  });

  it('chooses a bitrate that stays below the limit with room to spare', () => {
    for (const seconds of [15, 31, 39.3, 60, 90]) {
      const bytes = ((copyBitrate(seconds) + 192_000) * seconds) / 8;
      expect(bytes).toBeLessThan(MAX_BYTES * 0.96);
    }
  });

  it('never asks for more than 16 Mbit/s', () => {
    expect(copyBitrate(10)).toBe(16_000_000);
  });

  it('keeps the size and the sound and writes ordinary video colours', () => {
    const args = copyArgs('in.mp4', 'out.mp4', 31);
    expect(args.join(' ')).toContain('-c:a copy');
    expect(args.join(' ')).toContain('out_range=tv');
    expect(args).toContain('yuv420p');
    expect(args.at(-1)).toBe('out.mp4');
  });

  it('turns the code of a Reel link into the media id', () => {
    expect(mediaId('Dhk18pbPrP9')).toBe('4063610027909231613');
  });
});
