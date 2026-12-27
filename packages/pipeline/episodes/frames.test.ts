import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { framesRenderArgs } from './build';

let dir: string;
const picture = (n: number) => writeFileSync(join(dir, `f_${String(n).padStart(4, '0')}.jpg`), '');
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'frames-'));
  for (let n = 0; n < 30; n++) picture(n);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('framesRenderArgs', () => {
  it('reads the picture sequence at the frame rate of the channel', () => {
    const args = framesRenderArgs(dir, 0.5, 60, 'out.mp4');
    expect(args[args.indexOf('-framerate') + 1]).toBe('60');
    expect(args).toContain(join(dir, 'f_%04d.jpg'));
    expect(args.at(-1)).toBe('out.mp4');
  });
  it('gives both ends of the loop the same fixed quality', () => {
    const args = framesRenderArgs(dir, 0.5, 60, 'out.mp4');
    expect(args[args.indexOf('-x264-params') + 1]).toBe('zones=0,2,q=6/27,29,q=6');
  });
  it('refuses a film with a missing picture', () => {
    rmSync(join(dir, 'f_0012.jpg'));
    expect(() => framesRenderArgs(dir, 0.5, 60, 'out.mp4')).toThrow(/f_0012/);
  });
  it('refuses left-over pictures of a longer version', () => {
    picture(30);
    expect(() => framesRenderArgs(dir, 0.5, 60, 'out.mp4')).toThrow(/31 pictures, expected 30/);
  });
  it('refuses the pictures of an old 30 fps film', () => {
    expect(() => framesRenderArgs(dir, 1, 60, 'out.mp4')).toThrow(/30 of 60 pictures missing/);
  });
});
