export interface ExpectedSpec {
  width: number;
  height: number;
  fps: number;
  codec: string;
  audioCodec: string;
  sampleRate: number;
  maxDurationSec: number;
  /** Expected episode length from the manifest; a short render fails. */
  expectedDurationSec?: number;
  targetLufs: number;
  toleranceLufs: number;
}

interface StreamLike {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  sample_rate?: string;
}

interface ProbeLike {
  streams?: StreamLike[];
  format?: { duration?: string };
  loudness?: { input_i?: number; input_tp?: number };
}

function frameRate(rate: string | undefined): number {
  if (!rate) return NaN;
  const [numerator, denominator] = rate.split('/').map(Number);
  return denominator ? numerator / denominator : numerator;
}

/**
 * Checks an ffprobe JSON (optionally merged with a loudness measurement) against
 * the delivery spec. Returns every failure, named by the rule it breaks.
 */
export function checkProbe(
  probe: unknown,
  spec: ExpectedSpec,
): { ok: boolean; failures: string[] } {
  const data = probe as ProbeLike;
  const failures: string[] = [];
  const streams = data.streams ?? [];
  const video = streams.find((stream) => stream.codec_type === 'video');
  const audio = streams.find((stream) => stream.codec_type === 'audio');

  if (!video) {
    failures.push('missing video stream');
  } else {
    if (video.width !== spec.width || video.height !== spec.height) {
      failures.push(
        `resolution ${video.width}x${video.height}, expected ${spec.width}x${spec.height}`,
      );
    }
    const fps = frameRate(video.r_frame_rate);
    if (!Number.isFinite(fps) || Math.abs(fps - spec.fps) > 0.01) {
      failures.push(`fps ${video.r_frame_rate ?? 'unknown'}, expected ${spec.fps}`);
    }
    if (video.codec_name !== spec.codec) {
      failures.push(`codec ${video.codec_name ?? 'unknown'}, expected ${spec.codec}`);
    }
  }

  if (!audio) {
    failures.push('missing audio stream');
  } else {
    if (audio.codec_name !== spec.audioCodec) {
      failures.push(`audio codec ${audio.codec_name ?? 'unknown'}, expected ${spec.audioCodec}`);
    }
    if (Number(audio.sample_rate) !== spec.sampleRate) {
      failures.push(`sample rate ${audio.sample_rate ?? 'unknown'}, expected ${spec.sampleRate}`);
    }
  }

  const duration = Number(data.format?.duration);
  if (!Number.isFinite(duration) || duration > spec.maxDurationSec) {
    failures.push(`duration ${data.format?.duration ?? 'unknown'}s, max ${spec.maxDurationSec}s`);
  } else if (
    spec.expectedDurationSec !== undefined &&
    Math.abs(duration - spec.expectedDurationSec) > 0.5
  ) {
    failures.push(
      `duration ${duration.toFixed(1)}s, expected ${spec.expectedDurationSec}s +/- 0.5`,
    );
  }

  const loudness = data.loudness;
  if (!loudness || !Number.isFinite(loudness.input_i)) {
    failures.push('loudness not measured');
  } else {
    if (Math.abs(loudness.input_i! - spec.targetLufs) > spec.toleranceLufs) {
      failures.push(
        `loudness ${loudness.input_i} LUFS, expected ${spec.targetLufs} +/- ${spec.toleranceLufs}`,
      );
    }
    if (!Number.isFinite(loudness.input_tp) || loudness.input_tp! > -1) {
      failures.push(`loudness true peak ${loudness.input_tp} dBTP, max -1`);
    }
  }

  return { ok: failures.length === 0, failures };
}

/** Reads the loudnorm measurement block from ffmpeg stderr. */
export function parseLoudness(stderr: string): { input_i: number; input_tp: number } {
  const match = /\{[^{}]*"input_i"[^{}]*\}/.exec(stderr);
  if (!match) {
    throw new Error(`could not find loudnorm JSON in ffmpeg output:\n${stderr.slice(-2000)}`);
  }
  const json = JSON.parse(match[0]) as Record<string, string>;
  return { input_i: Number(json.input_i), input_tp: Number(json.input_tp) };
}
