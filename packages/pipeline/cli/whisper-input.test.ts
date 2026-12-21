import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { toWhisperWav } from './whisper-input';

const dir = mkdtempSync(join(tmpdir(), 'whisper-input-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('toWhisperWav', () => {
  it('converts an mp3 to a 16 kHz mono wav', async () => {
    const mp3 = join(dir, 'vo.mp3');
    execFileSync('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=220:duration=1',
      '-c:a',
      'libmp3lame',
      mp3,
    ]);

    const wav = join(dir, 'vo.wav');
    await toWhisperWav(mp3, wav);

    const probe = JSON.parse(
      execFileSync('ffprobe', [
        '-v',
        'error',
        '-print_format',
        'json',
        '-show_streams',
        wav,
      ]).toString(),
    ) as { streams: { codec_type: string; sample_rate: string; channels: number }[] };

    const audio = probe.streams.find((stream) => stream.codec_type === 'audio')!;
    expect(audio.sample_rate).toBe('16000');
    expect(audio.channels).toBe(1);
  }, 60_000);
});
