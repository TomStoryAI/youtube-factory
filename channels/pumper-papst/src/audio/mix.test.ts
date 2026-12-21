import { describe, expect, it } from 'vitest';
import { buildMixArgs, type MixInputs, parseLoudnorm } from './mix';

const inputs: MixInputs = {
  video: 'out/001-visual.mp4',
  vo: 'public/audio/001/vo/vo.mp3',
  music: 'public/audio/001/music/organ.mp3',
  sfx: [{ file: 'public/audio/001/sfx/slap.mp3', at: 12.8, gainDb: -6 }],
  out: 'renders/001/final.mp4',
};

describe('buildMixArgs', () => {
  it('builds a filter graph with ducking, a mix, and loudness normalization', () => {
    const graph = buildMixArgs(inputs).join(' ');
    expect(graph).toContain('sidechaincompress');
    expect(graph).toContain('amix');
    expect(graph).toContain('loudnorm=I=-14');
  });

  it('keeps the video stream and outputs AAC 48 kHz', () => {
    const args = buildMixArgs(inputs);
    expect(args).toEqual(expect.arrayContaining(['-c:v', 'copy', '-c:a', 'aac', '-ar', '48000']));
  });

  it('bounds the audio to the episode duration instead of the VO length', () => {
    const args = buildMixArgs({ ...inputs, duration: 58 });
    const graph = args.join(' ');
    expect(graph).toContain('apad=whole_dur=58');
    expect(graph).toContain('amix=inputs=3:normalize=0:duration=longest');
    expect(args).toEqual(expect.arrayContaining(['-t', '58']));
    expect(args).not.toContain('-shortest');
  });

  it('honors the music gain from the manifest', () => {
    const graph = buildMixArgs({ ...inputs, musicGainDb: -26 }).join(' ');
    expect(graph).toContain('volume=0.050');
  });

  it('limits the premix before loudness normalization so -14 LUFS is reachable', () => {
    const graph = buildMixArgs(inputs).join(' ');
    expect(graph).toContain('alimiter=limit=0.8:level=0');
    expect(graph.indexOf('alimiter')).toBeLessThan(graph.indexOf('loudnorm=I=-14'));
  });
});

describe('parseLoudnorm', () => {
  it('reads the measured values from ffmpeg stderr', () => {
    const stderr = `frame=1
{ "input_i" : "-14.02", "input_tp" : "-1.20", "input_lra" : "7.10", "input_thresh" : "-24.05" }`;
    expect(parseLoudnorm(stderr)).toEqual({ input_i: -14.02, input_tp: -1.2 });
  });
});
