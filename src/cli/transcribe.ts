import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  downloadWhisperModel,
  installWhisperCpp,
  transcribe,
} from '@remotion/install-whisper-cpp';
import { groupWords } from '../captions/group';
import { tokensToWords, type RawToken } from '../captions/words';
import { toWhisperWav } from './whisper-input';

const WHISPER_VERSION = '1.5.5';
const WHISPER_FOLDER = '.whisper';

async function main() {
  const episode = process.argv[2] ?? '001';
  const workingVo = `audio/${episode}/vo/vo.mp3`;
  const publicVo = `public/audio/${episode}/vo/vo.mp3`;
  const vo = existsSync(workingVo) ? workingVo : publicVo;

  if (!existsSync(vo)) {
    console.error(`missing ${workingVo} - save the ElevenLabs download there first`);
    process.exit(1);
  }

  await installWhisperCpp({ to: WHISPER_FOLDER, version: WHISPER_VERSION, printOutput: false });
  await downloadWhisperModel({ model: 'small', folder: WHISPER_FOLDER, printOutput: false });

  mkdirSync(WHISPER_FOLDER, { recursive: true });
  const wav = await toWhisperWav(vo, resolve(WHISPER_FOLDER, `vo-${episode}.wav`));

  const result = await transcribe({
    // The package runs the binary with cwd=whisperPath, so paths must be absolute.
    inputPath: resolve(wav),
    whisperPath: resolve(WHISPER_FOLDER),
    whisperCppVersion: WHISPER_VERSION,
    model: 'small',
    modelFolder: resolve(WHISPER_FOLDER),
    language: 'de',
    tokenLevelTimestamps: true,
    printOutput: false,
  });

  const words = tokensToWords(
    result.transcription.flatMap((item) => item.tokens as RawToken[]),
  );

  const pages = groupWords(words, { maxGapMs: 150 });
  mkdirSync(`episodes/${episode}`, { recursive: true });
  const out = `episodes/${episode}/captions.json`;
  writeFileSync(out, JSON.stringify(pages, null, 2));

  console.log(`wrote ${out}: ${words.length} words, ${pages.length} caption pages`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
