import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { checkLoopSeam, parseSsim, parseVolumedetect } from './loop';

const dir = mkdtempSync(join(tmpdir(), 'loop-qa-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function ff(args: string[]): void {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
}

describe('loop seam parsers', () => {
  it('parses ffmpeg ssim and volumedetect output', () => {
    expect(parseSsim('SSIM Y:0.99 U:0.99 V:0.99 All:0.996 (20.9)')).toBeCloseTo(0.996, 3);
    expect(
      parseVolumedetect('[Parsed_volumedetect_0] max_volume: -12.3 dB').maxVolumeDb,
    ).toBeCloseTo(-12.3, 1);
  });
});

describe('checkLoopSeam', () => {
  it('passes a clip whose first and last frames match and last 100 ms are audible', async () => {
    const file = join(dir, 'match.mp4');
    ff([
      '-f',
      'lavfi',
      '-i',
      'color=c=red:s=64x64:r=30:d=1',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:duration=1',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-shortest',
      file,
    ]);
    const result = await checkLoopSeam(file, 1);
    expect(result).toEqual({ ok: true, failures: [] });
  }, 60_000);

  it('fails when the first and last frames differ', async () => {
    const file = join(dir, 'mismatch.mp4');
    ff([
      '-f',
      'lavfi',
      '-i',
      'color=c=red:s=64x64:r=30:d=0.5',
      '-f',
      'lavfi',
      '-i',
      'color=c=blue:s=64x64:r=30:d=0.5',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:duration=1',
      '-filter_complex',
      '[0:v][1:v]concat=n=2:v=1[v]',
      '-map',
      '[v]',
      '-map',
      '2:a',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      file,
    ]);
    const result = await checkLoopSeam(file, 1);
    expect(result.ok).toBe(false);
    expect(result.failures.join('\n')).toMatch(/ssim|frame/i);
  }, 60_000);

  it('fails when the last 100 ms are silent', async () => {
    const file = join(dir, 'silent-end.mp4');
    ff([
      '-f',
      'lavfi',
      '-i',
      'color=c=red:s=64x64:r=30:d=1',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:duration=0.7',
      '-af',
      'apad=whole_dur=1',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-t',
      '1',
      file,
    ]);
    const result = await checkLoopSeam(file, 1);
    expect(result.ok).toBe(false);
    expect(result.failures.join('\n')).toMatch(/silent|audio/i);
  }, 60_000);
});
