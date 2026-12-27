import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { animationOf, DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import { checkProbe, type ExpectedSpec, parseLoudness } from './check';
import { checkMotion } from './motion';

const execFileAsync = promisify(execFile);

export const QA_SPEC: ExpectedSpec = {
  width: 1080,
  height: 1920,
  fps: 60,
  codec: 'h264',
  audioCodec: 'aac',
  sampleRate: 48000,
  maxDurationSec: 55,
  targetLufs: -14,
  toleranceLufs: 1,
};

/** Measures a finished file against the delivery spec. */
export async function qaFile(
  file: string,
  expectedDurationSec?: number,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): Promise<{ ok: boolean; failures: string[] }> {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_streams',
    '-show_format',
    file,
  ]);

  const measurement = await execFileAsync('ffmpeg', [
    '-hide_banner',
    '-i',
    file,
    '-af',
    'loudnorm=print_format=json',
    '-f',
    'null',
    '-',
  ]).catch((error: { stderr?: string }) => ({ stderr: error.stderr ?? '' }));

  const probe = {
    ...JSON.parse(stdout),
    loudness: parseLoudness(measurement.stderr ?? ''),
  };

  const { fps, poses } = animationOf(config);
  const result = checkProbe(probe, {
    ...QA_SPEC,
    fps,
    maxDurationSec: config.format.maxEpisodeSec,
    expectedDurationSec,
  });
  // Fewer poses than frames are a decision of the channel, repeated pictures are not.
  const motion = poses === fps ? await checkMotion(file, fps) : { failures: [] };
  const failures = [...result.failures, ...motion.failures];
  return { ok: failures.length === 0, failures };
}
