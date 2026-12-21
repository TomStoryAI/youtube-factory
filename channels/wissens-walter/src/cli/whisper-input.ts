import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * whisper.cpp only accepts 16 kHz mono WAV. Converts any input (mp3 from
 * ElevenLabs, etc.) to that format and returns the WAV path.
 */
export async function toWhisperWav(inputPath: string, outputPath: string): Promise<string> {
  await execFileAsync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    inputPath,
    '-ar',
    '16000',
    '-ac',
    '1',
    '-c:a',
    'pcm_s16le',
    outputPath,
  ]);
  return outputPath;
}
