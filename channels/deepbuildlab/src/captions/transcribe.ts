import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  downloadWhisperModel,
  installWhisperCpp,
  transcribe,
} from '@remotion/install-whisper-cpp';
import { toWhisperWav } from '../cli/whisper-input';
import { loadPlan } from '../episodes/plan';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';
import { alignWords, splitScript } from './align';
import { groupWords, type CaptionPage } from './group';
import { readSpokenScript } from './spoken-script';
import { tokensToWords, type RawToken } from './words';

const WHISPER_VERSION = '1.5.5';
const WHISPER_FOLDER = '.cache/whisper';

export interface TranscribeDeps {
  prepare(): Promise<void>;
  toWav(input: string, output: string): Promise<string>;
  transcribe(wavPath: string, language: string): Promise<RawToken[]>;
}

export interface TranscribeEpisodeOptions {
  episodeId: string;
  voPath: string;
  scriptPath?: string;
  outPath: string;
  force?: boolean;
  /** Whisper language; Deep Build Lab is English, so the default is 'en'. */
  language?: string;
  deps?: TranscribeDeps;
}

/** Canonical spoken script for an episode, or undefined when none exists. */
export function resolveScriptPath(id: string, explicit?: string, root = '.'): string | undefined {
  if (explicit) return explicit;

  try {
    const plan = loadPlan(id, root);
    const planned = join(root, plan.script);
    if (existsSync(planned)) return planned;
  } catch {
    // No valid plan yet; fall through to the template path.
  }

  try {
    const paths = episodePaths(id, resolveEpisodeSlug(id, root));
    const spoken = join(root, paths.spokenScript);
    return existsSync(spoken) ? spoken : undefined;
  } catch {
    return undefined;
  }
}

const defaultDeps: TranscribeDeps = {
  async prepare() {
    await installWhisperCpp({
      to: WHISPER_FOLDER,
      version: WHISPER_VERSION,
      printOutput: false,
    });
    await downloadWhisperModel({
      model: 'small',
      folder: WHISPER_FOLDER,
      printOutput: false,
    });
    mkdirSync(WHISPER_FOLDER, { recursive: true });
  },

  toWav: (input, output) => toWhisperWav(input, output),

  async transcribe(wavPath, language) {
    const result = await transcribe({
      // The package runs the binary with cwd=whisperPath, so paths must be absolute.
      inputPath: resolve(wavPath),
      whisperPath: resolve(WHISPER_FOLDER),
      whisperCppVersion: WHISPER_VERSION,
      model: 'small',
      modelFolder: resolve(WHISPER_FOLDER),
      language: language as Parameters<typeof transcribe>[0]['language'],
      tokenLevelTimestamps: true,
      printOutput: false,
    });
    return result.transcription.flatMap((item) => item.tokens as RawToken[]);
  },
};

/**
 * Transcribes the VO and, when a script is available, replaces Whisper's
 * mishearings with the script's text while keeping Whisper's timing.
 */
export async function transcribeEpisode(
  opts: TranscribeEpisodeOptions,
): Promise<{ words: number; pages: number; captions: CaptionPage[] }> {
  const deps = opts.deps ?? defaultDeps;
  const language = opts.language ?? 'en';

  if (!opts.force && existsSync(opts.outPath)) {
    throw new Error(`${opts.outPath} exists - pass --force to regenerate it`);
  }

  await deps.prepare();
  const wav = await deps.toWav(opts.voPath, join(WHISPER_FOLDER, `vo-${opts.episodeId}.wav`));
  const heard = tokensToWords(await deps.transcribe(wav, language));
  const words = opts.scriptPath
    ? alignWords(
        splitScript(readSpokenScript(opts.scriptPath)),
        heard,
        heard.at(-1)?.endMs ?? 0,
      )
    : heard;

  const captions = groupWords(words, { maxGapMs: 150 });
  mkdirSync(dirname(opts.outPath), { recursive: true });
  writeFileSync(opts.outPath, JSON.stringify(captions, null, 2));

  return { words: words.length, pages: captions.length, captions };
}
