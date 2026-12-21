import { existsSync } from 'node:fs';
import { resolveScriptPath, transcribeEpisode } from '../captions/transcribe';
import { loadPipelineConfig } from '../config';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';

const args = process.argv.slice(2);
const positional: string[] = [];
let force = false;
let scriptArg: string | undefined;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--force') {
    force = true;
  } else if (arg === '--script') {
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

const id = positional[0];
if (!id) {
  console.error('usage: npm run episode:captions -- <id> [--script <path>] [--force]');
  process.exit(1);
}

const config = await loadPipelineConfig();

try {
  const slug = resolveEpisodeSlug(id);
  const paths = episodePaths(id, slug);
  if (!existsSync(paths.vo)) {
    throw new Error(`missing ${paths.vo} - run npm run episode:voice -- ${id} first`);
  }

  const scriptPath = scriptArg ?? resolveScriptPath(id);
  const result = await transcribeEpisode({
    episodeId: id,
    voPath: paths.vo,
    scriptPath,
    outPath: paths.captions,
    force,
    language: config.format.whisperLanguage,
  });

  console.log(`wrote ${paths.captions}: ${result.words} words, ${result.pages} caption pages`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
