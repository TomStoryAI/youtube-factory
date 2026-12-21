import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { mixAudio } from './mix';

const dir = mkdtempSync(join(tmpdir(), 'mix-int-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function ff(args: string[]): void {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
}

describe('mixAudio integration', () => {
  it('keeps the full video length when the VO is shorter', async () => {
    ff([
      '-f',
      'lavfi',
      '-i',
      'testsrc=size=320x568:rate=30:duration=6',
      '-pix_fmt',
      'yuv420p',
      join(dir, 'video.mp4'),
    ]);
    ff(['-f', 'lavfi', '-i', 'sine=frequency=220:duration=4', join(dir, 'vo.wav')]);
    ff(['-f', 'lavfi', '-i', 'sine=frequency=110:duration=10', join(dir, 'music.wav')]);
    ff(['-f', 'lavfi', '-i', 'sine=frequency=880:duration=0.3', join(dir, 'sfx.wav')]);

    const out = join(dir, 'mixed.mp4');
    await mixAudio({
      video: join(dir, 'video.mp4'),
      vo: join(dir, 'vo.wav'),
      music: join(dir, 'music.wav'),
      sfx: [{ file: join(dir, 'sfx.wav'), at: 5.5, gainDb: -6 }],
      out,
      duration: 6,
    });

    const probe = JSON.parse(
      execFileSync('ffprobe', [
        '-v',
        'error',
        '-print_format',
        'json',
        '-show_format',
        out,
      ]).toString(),
    ) as { format: { duration: string } };

    expect(Number(probe.format.duration)).toBeGreaterThan(5.9);
    expect(Number(probe.format.duration)).toBeLessThan(6.1);
  }, 60_000);
});
