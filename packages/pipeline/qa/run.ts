import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import { checkProbe, type ExpectedSpec, parseLoudness } from './check';

const execFileAsync = promisify(execFile);

export const QA_SPEC: ExpectedSpec = {
  width: 1080,
  height: 1920,
  fps: 30,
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

  return checkProbe(probe, {
    ...QA_SPEC,
    maxDurationSec: config.format.maxEpisodeSec,
    expectedDurationSec,
  });
}
