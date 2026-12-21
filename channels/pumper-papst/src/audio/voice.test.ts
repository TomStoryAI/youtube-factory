import { describe, expect, it } from 'vitest';
import { buildVoiceFilter, normalizeVoice } from './voice';

it('trims leading silence and tightens every pause', () => {
  const filter = buildVoiceFilter(0.2);
  expect(filter).toContain('start_periods=1');
  expect(filter).toContain('stop_duration=0.2');
  expect(filter).toContain('stop_silence=0.2');
});

it('fails a VO that is still too long and suggests atempo', async () => {
  const probes = [70, 70];
  await expect(
    normalizeVoice(
      { input: 'raw.mp3', output: 'vo.mp3', targetDurationSec: 58, force: true },
      { run: async () => ({ stdout: '', stderr: '' }), probe: async () => probes.shift()! },
    ),
  ).rejects.toThrow(/70\.00.*--atempo 1\.21/);
});

it('returns before and after durations', async () => {
  const probes = [62, 57.4];
  const result = await normalizeVoice(
    { input: 'raw.mp3', output: 'vo.mp3', targetDurationSec: 58, force: true },
    { run: async () => ({ stdout: '', stderr: '' }), probe: async () => probes.shift()! },
  );
  expect(result).toEqual({ before: 62, after: 57.4 });
});
