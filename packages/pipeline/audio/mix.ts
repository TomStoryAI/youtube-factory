import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Sfx } from '../episodes/schema';

const execFileAsync = promisify(execFile);

export interface MixInputs {
  video: string;
  /** Missing in films without a voice; then nothing ducks the music. */
  vo?: string;
  music?: string;
  musicGainDb?: number;
  sfx: Sfx[];
  out: string;
  /** Episode length in seconds. Bounds the audio so -shortest cannot cut the video. */
  duration?: number;
}

export interface Loudness {
  input_i: number;
  input_tp: number;
  input_lra: number;
  input_thresh: number;
}

const MUSIC_GAIN_DB = -12;

function dbToVolume(db: number): string {
  return (10 ** (db / 20)).toFixed(3);
}

function loudnormTarget(measured?: Loudness): string {
  if (!measured) {
    return 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json';
  }
  return [
    'loudnorm=I=-14:TP=-1.5:LRA=11',
    `measured_I=${measured.input_i}`,
    `measured_TP=${measured.input_tp}`,
    `measured_LRA=${measured.input_lra}`,
    `measured_thresh=${measured.input_thresh}`,
    'offset=0',
  ].join(':');
}

function buildFilterGraph(inputs: MixInputs, measured?: Loudness): string {
  const parts: string[] = [];
  const mixInputs: string[] = [];
  if (!inputs.vo && !inputs.music && inputs.sfx.length === 0) {
    throw new Error('nothing to mix: no voice, music or sounds');
  }
  let nextInput = inputs.vo ? 2 : 1;
  // Pad short streams and trim long ones to the episode length; otherwise the
  // sidechain bed and amix end at the VO, and -shortest cuts the video tail.
  const bound =
    inputs.duration === undefined
      ? ''
      : `,apad=whole_dur=${inputs.duration},atrim=0:${inputs.duration}`;

  if (inputs.music && !inputs.vo) {
    parts.push(`[1:a]volume=${dbToVolume(inputs.musicGainDb ?? MUSIC_GAIN_DB)}${bound}[music]`);
    mixInputs.push('[music]');
    nextInput += 1;
  } else if (inputs.music) {
    // The VO feeds both the sidechain key and the mix, so it must be split.
    parts.push(`[1:a]volume=1${bound},asplit=2[vo][voKey]`);
    mixInputs.push('[vo]');
    parts.push(
      `[${nextInput}:a]volume=${dbToVolume(inputs.musicGainDb ?? MUSIC_GAIN_DB)}${bound}[musicraw]`,
    );
    parts.push(
      '[musicraw][voKey]sidechaincompress=threshold=0.05:ratio=6:attack=5:release=300[musicduck]',
    );
    mixInputs.push('[musicduck]');
    nextInput += 1;
  } else if (inputs.vo) {
    parts.push(`[1:a]volume=1${bound}[vo]`);
    mixInputs.push('[vo]');
  }

  inputs.sfx.forEach((sfx, index) => {
    const delayMs = Math.round(sfx.at * 1000);
    parts.push(
      `[${nextInput + index}:a]adelay=${delayMs}|${delayMs},volume=${dbToVolume(
        sfx.gainDb ?? 0,
      )}[sfx${index}]`,
    );
    mixInputs.push(`[sfx${index}]`);
  });

  parts.push(
    `${mixInputs.join('')}amix=inputs=${mixInputs.length}:normalize=0:duration=longest[premix]`,
  );
  parts.push('[premix]alimiter=limit=0.8:level=0[limited]');
  parts.push(`[limited]${loudnormTarget(measured)}[loudnormed]`);
  // loudnorm can overshoot its true-peak target on peaked material (and AAC
  // adds intersample overshoot); a final sample-peak limiter with headroom
  // keeps the delivered true peak safely below -1 dBTP.
  parts.push('[loudnormed]alimiter=limit=0.65:level=0[aout]');
  return parts.join(';');
}

function buildArgs(inputs: MixInputs, output: string[], measured?: Loudness): string[] {
  return [
    '-hide_banner',
    '-y',
    '-i',
    inputs.video,
    ...(inputs.vo ? ['-i', inputs.vo] : []),
    ...(inputs.music ? ['-i', inputs.music] : []),
    ...inputs.sfx.flatMap((sfx) => ['-i', sfx.file]),
    '-filter_complex',
    buildFilterGraph(inputs, measured),
    ...output,
  ];
}

/** Full ffmpeg args for the final (second) pass. */
export function buildMixArgs(inputs: MixInputs, measured?: Loudness): string[] {
  return buildArgs(
    inputs,
    [
      '-map',
      '0:v:0',
      '-map',
      '[aout]',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-b:a',
      '192k',
      ...(inputs.duration === undefined ? ['-shortest'] : ['-t', String(inputs.duration)]),
      inputs.out,
    ],
    measured,
  );
}

function buildMeasureArgs(inputs: MixInputs): string[] {
  return buildArgs(inputs, ['-map', '[aout]', '-f', 'null', '-']);
}

function parseLoudnormAll(stderr: string): Loudness {
  const match = /\{[^{}]*"input_i"[^{}]*\}/.exec(stderr);
  if (!match) {
    throw new Error(`could not find loudnorm JSON in ffmpeg output:\n${stderr.slice(-2000)}`);
  }
  const json = JSON.parse(match[0]) as Record<string, string>;
  return {
    input_i: Number(json.input_i),
    input_tp: Number(json.input_tp),
    input_lra: Number(json.input_lra),
    input_thresh: Number(json.input_thresh),
  };
}

/** Public parser: the two values the QA spec cares about. */
export function parseLoudnorm(stderr: string): { input_i: number; input_tp: number } {
  const { input_i, input_tp } = parseLoudnormAll(stderr);
  return { input_i, input_tp };
}

/**
 * Two-pass mix: measure with loudnorm, then encode with the measured values.
 * Video is stream-copied; audio becomes AAC 48 kHz.
 */
export async function mixAudio(inputs: MixInputs): Promise<void> {
  if (inputs.vo && inputs.duration !== undefined) {
    const voDuration = await probeDuration(inputs.vo);
    if (voDuration > inputs.duration + 0.05) {
      throw new Error(
        `voice-over is ${voDuration.toFixed(2)}s, longer than the ${inputs.duration}s episode`,
      );
    }
  }

  const first = await execFileAsync('ffmpeg', buildMeasureArgs(inputs), {
    maxBuffer: 64 * 1024 * 1024,
  });
  const measured = parseLoudnormAll(first.stderr);

  await execFileAsync('ffmpeg', buildMixArgs(inputs, measured), {
    maxBuffer: 64 * 1024 * 1024,
  });
}

async function probeDuration(file: string): Promise<number> {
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
}
