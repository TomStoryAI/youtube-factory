import { loadPipelineConfig } from '../config';
import { scaffoldEpisode } from '../episodes/scaffold';

const config = await loadPipelineConfig();

const args = process.argv.slice(2);
const positional: string[] = [];
let force = false;
let music: string | undefined;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--force') {
    force = true;
  } else if (arg === '--music') {
    music = args[++i];
    if (!music) {
      console.error('--music needs a file name or path');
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
const title = positional.slice(1).join(' ').trim();

if (!id || !title) {
  console.error('usage: npm run episode:new -- <id> "<Titel>" [--force] [--music <file>]');
  process.exit(1);
}

try {
  const { paths, created } = scaffoldEpisode({ id, title, force, music, config });
  console.log(`episode ${id} ready: ${paths.script}`);
  console.log(`created ${created.length} paths:`);
  for (const path of created) console.log(`  ${path}`);
  console.log(`next: fill the script, then npm run episode:check -- ${id}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
