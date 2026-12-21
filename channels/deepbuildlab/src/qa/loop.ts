import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MIN_SSIM = 0.99;
const MIN_AUDIO_MAX_DB = -50;

/** Extracts the `All:` SSIM value from ffmpeg's ssim filter log line. */
export function parseSsim(stdout: string): number {
  const match = /All:\s*([\d.]+)/.exec(stdout);
  if (!match) throw new Error(`could not find SSIM All: in ffmpeg output:\n${stdout.slice(-1000)}`);
  const value = Number(match[1]);
  if (!Number.isFinite(value)) throw new Error(`invalid SSIM value: ${match[1]}`);
  return value;
}

/** Extracts `max_volume` from ffmpeg's volumedetect stderr. */
export function parseVolumedetect(stderr: string): { maxVolumeDb: number } {
  const match = /max_volume:\s*(-?[\d.]+)\s*dB/.exec(stderr);
  if (!match) {
    throw new Error(`could not find max_volume in ffmpeg output:\n${stderr.slice(-1000)}`);
  }
  const value = Number(match[1]);
  if (!Number.isFinite(value)) throw new Error(`invalid max_volume: ${match[1]}`);
  return { maxVolumeDb: value };
}

function tail(error: unknown): string {
  const candidate = error as { stderr?: string; message?: string };
  return (candidate.stderr || candidate.message || String(error))
    .trim()
    .split(/\r?\n/)
    .slice(-5)
    .join('\n');
}

/**
 * True-loop QA on the finished file: frame 0 and the last frame must match
 * (SSIM >= 0.99) and the last 100 ms of audio must not be silent
 * (max_volume >= -50 dB). Returns every failure instead of throwing.
 */
export async function checkLoopSeam(
  file: string,
  durationSec: number,
  fps = 30,
): Promise<{ ok: boolean; failures: string[] }> {
  const failures: string[] = [];
  const dir = mkdtempSync(join(tmpdir(), 'loop-seam-'));
  try {
    const firstFrame = join(dir, 'frame0.png');
    const lastFrame = join(dir, 'last.png');
    const lastIndex = Math.max(0, Math.round(durationSec * fps) - 1);

    try {
      await execFileAsync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-i',
        file,
        '-vf',
        'select=eq(n\\,0)',
        '-vframes',
        '1',
        firstFrame,
      ]);
      await execFileAsync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-i',
        file,
        '-vf',
        `select=eq(n\\,${lastIndex})`,
        '-vframes',
        '1',
        lastFrame,
      ]);
      const ssimRun = await execFileAsync('ffmpeg', [
        '-hide_banner',
        '-i',
        firstFrame,
        '-i',
        lastFrame,
        '-lavfi',
        'ssim',
        '-f',
        'null',
        '-',
      ]).catch((error: { stderr?: string }) => ({ stderr: error.stderr ?? '' }));
      let ssim: number | undefined;
      try {
        ssim = parseSsim(ssimRun.stderr ?? '');
      } catch (error) {
        failures.push(
          `frame 0 vs frame ${lastIndex}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      if (ssim !== undefined && ssim < MIN_SSIM) {
        failures.push(
          `loop seam SSIM ${ssim.toFixed(4)} is below ${MIN_SSIM} (frame 0 vs frame ${lastIndex})`,
        );
      }
    } catch (error) {
      failures.push(`frame comparison failed: ${tail(error)}`);
    }

    try {
      const audioRun = await execFileAsync('ffmpeg', [
        '-hide_banner',
        '-sseof',
        '-0.1',
        '-i',
        file,
        '-af',
        'volumedetect',
        '-f',
        'null',
        '-',
      ]).catch((error: { stderr?: string }) => ({ stderr: error.stderr ?? '' }));
      const { maxVolumeDb } = parseVolumedetect(audioRun.stderr ?? '');
      if (maxVolumeDb < MIN_AUDIO_MAX_DB) {
        failures.push(
          `audio seam is silent: last 100 ms max_volume ${maxVolumeDb} dB (needs >= ${MIN_AUDIO_MAX_DB} dB)`,
        );
      }
    } catch (error) {
      failures.push(
        `audio seam check failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  return { ok: failures.length === 0, failures };
}
