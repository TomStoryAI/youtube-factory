import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPipelineConfig } from '../config';
import { episodePaths } from '../episodes/paths';
import { loadPlan, parsePlan } from '../episodes/plan';
import {
  buildAgyPrompt,
  defaultBrainRoot,
  generateWithAgy,
  resolveImageProvider,
  runAgy,
} from '../images/agy';
import { ensurePromptSheet } from '../images/prompt-source';
import { expectedImages, verifyImages } from '../images/prompts';

const args = process.argv.slice(2);
const positional: string[] = [];
let force = false;
let options: number | undefined;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--manual') {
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

const provider = resolveImageProvider(args, process.env);

try {
  const config = await loadPipelineConfig();
  const loaded = loadPlan(id, '.', config);
  const paths = episodePaths(id, loaded.slug);
  const promptResult = ensurePromptSheet(loaded, paths, options);
  const plan = parsePlan(promptResult.plan, config);

  if (promptResult.created) {
    console.log(`${paths.prompts} written`);
  } else if (promptResult.changed.length > 0) {
    console.log(`synced ${paths.prompts} -> ${paths.plan}: ${promptResult.changed.join(' ')}`);
  }

  mkdirSync(paths.rawShots, { recursive: true });

  if (provider === 'manual') {
    const result = verifyImages(plan, paths, options);
    console.log(
      result.missing.length === 0
        ? `all ${result.present} options present`
        : `missing: ${result.missing.join(' ')}`,
    );
    process.exit(0);
  }

  const brainRoot = defaultBrainRoot();
  let generated = 0;
  let skipped = 0;

  for (const image of expectedImages(plan, paths, options)) {
    const base = image.path.replace(/\.png$/i, '');
    const existing = ['.png', '.jpg', '.jpeg'].some((extension) =>
      existsSync(`${base}${extension}`),
    );
    if (existing && !force) {
      skipped += 1;
      continue;
    }

    const shot = plan.shots.find((candidate) => candidate.id === image.shotId);
    if (!shot) throw new Error(`no plan shot ${image.shotId}`);

    const refs = shot.refs.flatMap((key) => plan.refs[key] ?? []).map((ref) => resolve(ref));
    const outputPath = resolve(image.path);
    const prompt = buildAgyPrompt(shot, refs, outputPath);
    const label = `${image.shotId}${image.option}`;

    try {
      await generateWithAgy({
        label,
        prompt,
        refs,
        outputPath,
        brainRoot,
        run: runAgy,
        now: () => Date.now(),
      });
      generated += 1;
    } catch (error) {
      console.error(
        `shot ${image.shotId} option ${image.option}: ${error instanceof Error ? error.message : error}`,
      );
      process.exit(1);
    }
  }

  const result = verifyImages(plan, paths, options);
  console.log(`generated ${generated}, skipped ${skipped}`);
  console.log(
    result.missing.length === 0
      ? `all ${result.present} options present`
      : `missing: ${result.missing.join(' ')}`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
