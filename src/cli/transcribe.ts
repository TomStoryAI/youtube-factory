import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import {
  downloadWhisperModel,
  installWhisperCpp,
  transcribe,
} from '@remotion/install-whisper-cpp';
import { groupWords, type Word } from '../captions/group';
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
  const wav = await toWhisperWav(vo, `${WHISPER_FOLDER}/vo-${episode}.wav`);

  const result = await transcribe({
    inputPath: wav,
    whisperPath: WHISPER_FOLDER,
    whisperCppVersion: WHISPER_VERSION,
    model: 'small',
    modelFolder: WHISPER_FOLDER,
    language: 'de',
    tokenLevelTimestamps: true,
    printOutput: false,
  });

  const words: Word[] = result.transcription.flatMap((item) =>
    item.tokens
      .map((token) => ({
        text: token.text.trim(),
        startMs: token.offsets.from,
        endMs: token.offsets.to,
      }))
      .filter((word) => word.text.length > 0 && word.endMs > word.startMs),
  );

  const pages = groupWords(words);
  mkdirSync(`episodes/${episode}`, { recursive: true });
  const out = `episodes/${episode}/captions.json`;
  writeFileSync(out, JSON.stringify(pages, null, 2));

  console.log(`wrote ${out}: ${words.length} words, ${pages.length} caption pages`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
