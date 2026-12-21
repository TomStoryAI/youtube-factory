import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface CommandResult {
  stdout: string;
  stderr: string;
}

export interface VoiceDeps {
  run(args: string[]): Promise<CommandResult>;
  probe(file: string): Promise<number>;
}

export interface NormalizeVoiceOptions {
  input: string;
  output: string;
  targetDurationSec: number;
  maxPauseSec?: number;
  atempo?: number;
  force?: boolean;
}

/** Trims leading silence and shortens every pause to maxPauseSec. */
export function buildVoiceFilter(maxPauseSec = 0.2, atempo?: number): string {
  const pause = `${maxPauseSec}`;
  const filters = [
    'silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB',
    `silenceremove=stop_periods=-1:stop_duration=${pause}:stop_threshold=-40dB:stop_silence=${pause}`,
  ];
  if (atempo !== undefined) filters.push(`atempo=${atempo}`);
  return filters.join(',');
}

const defaultDeps: VoiceDeps = {
  async run(args) {
    const { stdout, stderr } = await execFileAsync('ffmpeg', args, {
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
    });
    return { stdout, stderr };
  },
  async probe(file) {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-print_format',
      'json',
      '-show_format',
      file,
    ]);
    const parsed = JSON.parse(stdout) as { format?: { duration?: string } };
    return Number(parsed.format?.duration);
  },
};

/**
 * Normalizes the raw ElevenLabs download into the episode's voiced track.
 * Keeps the raw file untouched and fails when the result still overruns the
 * target runtime.
 */
export async function normalizeVoice(
  opts: NormalizeVoiceOptions,
  deps: VoiceDeps = defaultDeps,
): Promise<{ before: number; after: number }> {
  if (!opts.force && existsSync(opts.output)) {
    throw new Error(`${opts.output} exists - pass --force to normalize it again`);
  }

  const before = await deps.probe(opts.input);
  const filter = buildVoiceFilter(opts.maxPauseSec ?? 0.2, opts.atempo);

  await deps.run([
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    opts.input,
    '-af',
    filter,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '192k',
    opts.output,
  ]);

  const after = await deps.probe(opts.output);
  if (after > opts.targetDurationSec + 0.05) {
    throw new Error(
      `voice-over is ${after.toFixed(2)}s, longer than the ${opts.targetDurationSec}s target - re-record or pass --atempo ${(after / opts.targetDurationSec).toFixed(2)}`,
    );
  }

  return { before, after };
}
