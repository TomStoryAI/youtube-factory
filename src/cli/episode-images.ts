import { mkdirSync, writeFileSync } from 'node:fs';
import { loadPlan } from '../episodes/plan';
import { episodePaths } from '../episodes/paths';
import { renderPromptSheet, verifyImages } from '../images/prompts';

const args = process.argv.slice(2);
const positional: string[] = [];
let manual = false;
let force = false;
let options: number | undefined;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--manual') {
    manual = true;
  } else if (arg === '--force') {
    force = true;
  } else if (arg === '--options') {
    const value = Number(args[++i]);
    if (!Number.isInteger(value) || value < 1 || value > 4) {
      console.error('--options must be an integer from 1 to 4');
      process.exit(1);
    }
    options = value;
  } else if (arg.startsWith('--')) {
    console.error(`unknown option ${arg}`);
    process.exit(1);
  } else {
    positional.push(arg);
  }
}

const id = positional[0];
if (!id) {
  console.error('usage: npm run episode:images -- <id> [--manual] [--force] [--options N]');
  process.exit(1);
}

try {
  const plan = loadPlan(id);
  const paths = episodePaths(id, plan.slug);
  mkdirSync(paths.rawShots, { recursive: true });

  const promptsPath = `${paths.shotsDir}/prompts.md`;
  writeFileSync(promptsPath, renderPromptSheet(plan, paths, options));
  console.log(`${promptsPath} written`);

  if (manual || process.env.FACTORY_IMAGE_PROVIDER === 'manual') {
    const result = verifyImages(plan, paths, options);
    console.log(
      result.missing.length === 0
        ? `all ${result.present} options present`
        : `missing: ${result.missing.join(' ')}`,
    );
    process.exit(0);
  }

  console.error(
    'auto image mode needs the Antigravity adapter; rerun with --manual to generate prompts instead',
  );
  process.exit(1);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
