import { existsSync } from 'node:fs';
import { resolveScriptPath, transcribeEpisode } from '../captions/transcribe';
import { loadPipelineConfig } from '../config';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';

const args = process.argv.slice(2);
const positional: string[] = [];
let scriptArg: string | undefined;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--script') {
    scriptArg = args[++i];
    if (!scriptArg) {
      console.error('--script needs a path');
      process.exit(1);
    }
  } else if (arg.startsWith('--')) {
    console.error(`unknown option ${arg}`);
    process.exit(1);
  } else {
    positional.push(arg);
  }
}

const episode = positional[0] ?? '001';

try {
  const paths = episodePaths(episode, resolveEpisodeSlug(episode));
  if (!existsSync(paths.vo)) {
    throw new Error(`missing ${paths.vo} - save the ElevenLabs download there first`);
  }

  const scriptPath = scriptArg ?? resolveScriptPath(episode);
  const config = await loadPipelineConfig();
  const result = await transcribeEpisode({
    episodeId: episode,
    voPath: paths.vo,
    scriptPath,
    outPath: paths.captions,
    force: true,
    language: config.format.whisperLanguage,
  });

  console.log(`wrote ${paths.captions}: ${result.words} words, ${result.pages} caption pages`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
