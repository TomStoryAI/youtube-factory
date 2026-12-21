import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadPipelineConfig } from '../config';
import { episodePaths } from '../episodes/paths';
import { loadPlan, parsePlan } from '../episodes/plan';
import { renderShotSheet } from '../episodes/shot-sheet';
import { ensurePromptSheet, refreshPromptSheet } from '../images/prompt-source';

const args = process.argv.slice(2);
const positional: string[] = [];
let force = false;
let options: number | undefined;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--force') {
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
  console.error('usage: npm run episode:prompts -- <id> [--force] [--options N]');
  process.exit(1);
}

const config = await loadPipelineConfig();

try {
  const loaded = loadPlan(id, '.', config);
  const paths = episodePaths(id, loaded.slug);
  if (config.format.promptsMode === 'shot-sheet') {
    mkdirSync(dirname(paths.prompts), { recursive: true });
    writeFileSync(paths.prompts, renderShotSheet(loaded));
    console.log(`wrote ${paths.prompts} (${loaded.shots.length} shots)`);
    console.log('review the shot sheet and scene JSON; captures must be redacted before G2');
    process.exit(0);
  }

  if (force) {
    const result = refreshPromptSheet(loaded, paths, options);
    parsePlan(result.plan, config);
    console.log(`refreshed ${paths.prompts} (${result.plan.shots.length} shots)`);
    if (result.changed.length > 0) {
      console.log(`synced prompt edits into ${paths.plan}: ${result.changed.join(' ')}`);
    }
  } else {
    const result = ensurePromptSheet(loaded, paths, options);
    parsePlan(result.plan, config);
    if (result.created) {
      console.log(`wrote ${paths.prompts} (${loaded.shots.length} shots)`);
    } else if (result.changed.length > 0) {
      console.log(`synced ${paths.prompts} -> ${paths.plan}: ${result.changed.join(' ')}`);
    } else {
      console.log(`${paths.prompts} in sync with ${paths.plan} (${loaded.shots.length} shots)`);
    }
  }
  console.log('edit the prompt paragraphs in prompts.md; stages sync them into plan.json');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
