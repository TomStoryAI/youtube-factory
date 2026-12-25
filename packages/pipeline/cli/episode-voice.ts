import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { normalizeVoice } from '../audio/voice';
import { readSpokenScript } from '../captions/spoken-script';
import { loadPipelineConfig } from '../config';
import { episodePaths } from '../episodes/paths';
import { loadPlan } from '../episodes/plan';

const args = process.argv.slice(2);
const positional: string[] = [];
let force = false;
let maxPauseSec: number | undefined;
let atempo: number | undefined;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--force') {
    force = true;
  } else if (arg === '--max-pause') {
    maxPauseSec = Number(args[++i]);
    if (!Number.isFinite(maxPauseSec) || maxPauseSec < 0) {
      console.error('--max-pause must be a non-negative number of seconds');
      process.exit(1);
    }
  } else if (arg === '--atempo') {
    atempo = Number(args[++i]);
    if (!Number.isFinite(atempo) || atempo <= 0) {
      console.error('--atempo must be a positive number');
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
  console.error('usage: npm run episode:voice -- <id> [--force] [--max-pause 0.2] [--atempo X]');
  process.exit(1);
}

try {
  const config = await loadPipelineConfig();
  const plan = loadPlan(id, '.', config);
  if (!plan.audio.vo) throw new Error(`episode ${id} has no voice (silent format)`);
  const paths = episodePaths(id, plan.slug);
  mkdirSync(dirname(paths.vo), { recursive: true });

  const { before, after } = await normalizeVoice({
    input: plan.audio.vo,
    output: paths.vo,
    targetDurationSec: plan.targetDuration,
    maxPauseSec,
    atempo,
    force,
  });

  const lines = readSpokenScript(paths.spokenScript)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  console.log(
    `raw ${before.toFixed(2)}s -> vo ${after.toFixed(2)}s (target ${plan.targetDuration}s)`,
  );
  console.log(`first: ${lines[0] ?? '(empty spoken script)'}`);
  console.log(`last:  ${lines.at(-1) ?? '(empty spoken script)'}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
