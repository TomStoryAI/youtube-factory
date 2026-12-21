import { describe, expect, it } from 'vitest';
import { checkProbe, type ExpectedSpec } from './check';

const spec: ExpectedSpec = {
  width: 1080,
  height: 1920,
  fps: 30,
  codec: 'h264',
  audioCodec: 'aac',
  sampleRate: 48000,
  maxDurationSec: 60,
  targetLufs: -14,
  toleranceLufs: 1,
};

const good = {
  streams: [
    { codec_type: 'video', codec_name: 'h264', width: 1080, height: 1920, r_frame_rate: '30/1' },
    { codec_type: 'audio', codec_name: 'aac', sample_rate: '48000' },
  ],
  format: { duration: '58.0' },
  loudness: { input_i: -14.2, input_tp: -1.3 },
};

describe('checkProbe', () => {
  it('accepts a compliant render', () => {
    expect(checkProbe(good, spec)).toEqual({ ok: true, failures: [] });
  });

  it('fails a wrong resolution', () => {
    const probe = structuredClone(good);
    probe.streams[0].width = 1920;
    probe.streams[0].height = 1080;
    expect(checkProbe(probe, spec).failures.some((f) => /resolution/.test(f))).toBe(true);
  });

  it('fails a 61 second render', () => {
    const probe = structuredClone(good);
    probe.format.duration = '61.0';
    expect(checkProbe(probe, spec).failures.some((f) => /duration/.test(f))).toBe(true);
  });

  it('fails a render shorter than the manifest duration', () => {
    const probe = structuredClone(good);
    probe.format.duration = '55.0';
    const withExpected = { ...spec, expectedDurationSec: 58 };
    expect(checkProbe(probe, withExpected).failures.some((f) => /duration/.test(f))).toBe(true);
  });

  it('fails loudness outside tolerance', () => {
    const probe = structuredClone(good);
    probe.loudness.input_i = -16;
    expect(checkProbe(probe, spec).failures.some((f) => /loudness/.test(f))).toBe(true);
  });

  it('fails a true peak above -1 dBTP', () => {
    const probe = structuredClone(good);
    probe.loudness.input_tp = -0.2;
    expect(checkProbe(probe, spec).failures.some((f) => /loudness/.test(f))).toBe(true);
  });
});
