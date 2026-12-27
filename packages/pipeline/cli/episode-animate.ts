import { spawnSync } from 'node:child_process';
import { engineFor, engineOf, loadAnimation, missingFiles } from '../animation/config';
import { loadPipelineConfig } from '../config';
import { resolveEpisodeFolder } from '../episodes/paths';

/** Makes the pictures of an episode with the engine of the channel; everything after the id goes to the engine. */
async function main(): Promise<number> {
  const [id, ...args] = process.argv.slice(2);
  if (!id || !/^\d{3}$/.test(id)) {
    console.error(
      'usage: npm run episode:animate -- <id> [what the engine offers, e.g. stills 0,1.5]',
    );
    return 1;
  }
  const { slug } = await loadPipelineConfig();
  const engine = engineFor(loadAnimation(), id);
  const { command } = engineOf(engine);
  if (!command) {
    console.log(`${engine}: nothing to do here, npm run episode:build -- ${id} draws the scenes`);
    return 0;
  }
  const missing = missingFiles('.', engine, id);
  if (missing.length > 0) throw new Error(`${engine} needs ${missing.join(', ')}`);

  const [program, ...rest] = command({
    slug,
    id,
    folder: `episodes/${resolveEpisodeFolder(id)}`,
    args,
  });
  console.log(`${engine}: ${[program, ...rest].join(' ')}`);
  const done = spawnSync(program === 'node' ? process.execPath : program, rest, {
    stdio: 'inherit',
  });
  if (done.error) {
    const { code } = done.error as NodeJS.ErrnoException;
    throw code === 'ENOENT'
      ? new Error(`${program} is not installed on this computer`)
      : done.error;
  }
  return done.status ?? 1;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
