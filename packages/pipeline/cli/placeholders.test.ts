import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, describe, expect, it } from 'vitest';
import { makePlaceholderImage } from './placeholders';

let dir: string;

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('makePlaceholderImage', () => {
  it('writes a 1080x1920 png', async () => {
    dir = mkdtempSync(join(tmpdir(), 'placeholder-'));
    const out = join(dir, '15.png');

    await makePlaceholderImage(15, 1080, 1920, out);

    const meta = await sharp(out).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(1080);
    expect(meta.height).toBe(1920);
  }, 20_000);
});
