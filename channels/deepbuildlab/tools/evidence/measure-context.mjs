#!/usr/bin/env node
/**
 * Evidence tool: measures how much input context a fat CLAUDE.md costs per
 * request compared with a short repo map + on-demand wiki pages.
 *
 * Two sandboxes are created in os.tmpdir() (never in the repo):
 *   thin: short CLAUDE.md map + wiki/index.md + 3 real wiki pages on disk
 *   fat:  same map + the full text of those 3 wiki pages inlined into CLAUDE.md
 * Both run the same one-turn CLI prompt with the same model; the difference
 * in usage.input_tokens is the per-request cost of the extra CLAUDE.md text.
 *
 * Usage: node tools/evidence/measure-context.mjs --out <context-cost.json> [--prompt "..."]
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const WIKI_PAGES = [
  'wiki/hooks.md',
  'channels/pumper-papst/docs/wiki/factory/marketing-100k.md',
  'wiki/context-und-token-sparen.md',
];
export const DEFAULT_PROMPT = 'Reply with the single word OK.';
const CAVEAT = 'Same prompt, same CLI/model; delta = cost of extra CLAUDE.md text per request.';

/** Reads the last JSON line carrying `usage.input_tokens`; warning lines are ignored. */
export function parseClaudeJson(stdout) {
  const lines = String(stdout)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  for (let i = lines.length - 1; i >= 0; i--) {
    let parsed;
    try {
      parsed = JSON.parse(lines[i]);
    } catch {
      continue;
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.usage &&
      typeof parsed.usage.input_tokens === 'number'
    ) {
      const models =
        parsed.modelUsage && typeof parsed.modelUsage === 'object'
          ? Object.keys(parsed.modelUsage)
          : [];
      return {
        inputTokens: parsed.usage.input_tokens,
        outputTokens: Number(parsed.usage.output_tokens ?? 0),
        costUsd: Number(parsed.total_cost_usd ?? parsed.cost_usd ?? 0),
        model:
          typeof parsed.model === 'string' && parsed.model
            ? parsed.model
            : (models[0] ?? 'unknown'),
        durationMs: Number(parsed.duration_ms ?? parsed.durationMs ?? 0),
      };
    }
  }
  throw new Error(
    `no JSON line with usage.input_tokens in claude output:\n${String(stdout).slice(-1000)}`,
  );
}

/** Builds the persisted measurement report and the token delta. */
export function summarize({ thin, fat, measuredAt, model = 'unknown', prompt = DEFAULT_PROMPT }) {
  return {
    measuredAt: measuredAt ?? new Date().toISOString(),
    model,
    prompt,
    thin: {
      inputTokens: thin.inputTokens,
      claudeMdBytes: thin.claudeMdBytes,
      wikiPages: thin.wikiPages,
    },
    fat: {
      inputTokens: fat.inputTokens,
      claudeMdBytes: fat.claudeMdBytes,
    },
    deltaInputTokens: fat.inputTokens - thin.inputTokens,
    caveat: CAVEAT,
  };
}

/** Writes the thin and fat sandboxes and returns the CLAUDE.md sizes. */
export function writeSandboxes({
  thinDir,
  fatDir,
  repoRoot = resolve(import.meta.dirname, '../../../..'),
  pages = WIKI_PAGES,
}) {
  const indexPath = join(repoRoot, 'wiki', 'index.md');
  if (!existsSync(indexPath)) throw new Error(`missing wiki index: ${indexPath}`);
  const indexText = readFileSync(indexPath, 'utf8');
  const pageTexts = pages.map((page) => {
    const path = join(repoRoot, page);
    if (!existsSync(path)) throw new Error(`missing wiki page: ${path}`);
    return { page: basename(page), text: readFileSync(path, 'utf8') };
  });

  const map = [
    '# Repo map',
    '',
    '- Start at `wiki/index.md`.',
    '- Read only the page you need, then follow its links.',
    '- Record what you learn in the wiki, not in this file.',
    '',
  ].join('\n');

  const fat = [
    map,
    '## Inlined wiki pages (what a fat CLAUDE.md would carry on every request)',
    '',
    ...pageTexts.map(({ page, text }) => `### wiki/${page}\n\n${text}\n`),
  ].join('\n');

  for (const dir of [thinDir, fatDir]) {
    mkdirSync(join(dir, 'wiki'), { recursive: true });
    writeFileSync(join(dir, 'wiki', 'index.md'), indexText);
    for (const { page, text } of pageTexts) writeFileSync(join(dir, 'wiki', page), text);
  }
  writeFileSync(join(thinDir, 'CLAUDE.md'), map);
  writeFileSync(join(fatDir, 'CLAUDE.md'), fat);

  return {
    thinClaudeMdBytes: Buffer.byteLength(map, 'utf8'),
    fatClaudeMdBytes: Buffer.byteLength(fat, 'utf8'),
    wikiPages: pages.length,
  };
}

/** Runs one headless CLI turn in a sandbox and returns stdout. */
export async function defaultRun(sandboxDir, prompt) {
  const cli = process.env.CLAUDE_CLI || 'claude';
  const { stdout } = await execFileAsync(
    cli,
    ['-p', prompt, '--output-format', 'json', '--max-turns', '1'],
    { cwd: sandboxDir, timeout: 120000, maxBuffer: 16 * 1024 * 1024, windowsHide: true },
  );
  return stdout;
}

/**
 * Runs the measurement. `run`, `now` and `repoRoot` are injectable so the
 * tool can be tested without spawning the CLI. Returns the persisted report.
 */
export async function runMeasure({
  thinDir,
  fatDir,
  outFile,
  prompt = DEFAULT_PROMPT,
  run = defaultRun,
  repoRoot = resolve(import.meta.dirname, '../../../..'),
  now = () => new Date().toISOString(),
}) {
  let tempRoot;
  if (!thinDir || !fatDir) {
    tempRoot = mkdtempSync(join(tmpdir(), 'deepbuildlab-evidence-'));
    thinDir = thinDir ?? join(tempRoot, 'thin');
    fatDir = fatDir ?? join(tempRoot, 'fat');
  }
  try {
    const sizes = writeSandboxes({ thinDir, fatDir, repoRoot });
    const thinResult = parseClaudeJson(await run(thinDir, prompt));
    const fatResult = parseClaudeJson(await run(fatDir, prompt));
    if (!(fatResult.inputTokens > thinResult.inputTokens)) {
      throw new Error(
        `expected fat input_tokens > thin input_tokens, got ${fatResult.inputTokens} vs ${thinResult.inputTokens}`,
      );
    }
    const report = summarize({
      thin: {
        inputTokens: thinResult.inputTokens,
        claudeMdBytes: sizes.thinClaudeMdBytes,
        wikiPages: sizes.wikiPages,
      },
      fat: { inputTokens: fatResult.inputTokens, claudeMdBytes: sizes.fatClaudeMdBytes },
      measuredAt: now(),
      model: fatResult.model !== 'unknown' ? fatResult.model : thinResult.model,
      prompt,
    });
    if (outFile) {
      mkdirSync(dirname(outFile), { recursive: true });
      writeFileSync(outFile, `${JSON.stringify(report, null, 2)}\n`);
    }
    return report;
  } finally {
    if (tempRoot) rmSync(tempRoot, { recursive: true, force: true });
  }
}

const isDirectRun =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename);

if (isDirectRun) {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf('--out');
  const promptIndex = args.indexOf('--prompt');
  const outFile = outIndex >= 0 ? args[outIndex + 1] : undefined;
  const prompt = promptIndex >= 0 ? args[promptIndex + 1] : DEFAULT_PROMPT;
  if (outIndex >= 0 && !outFile) {
    console.error('--out needs a file path');
    process.exit(1);
  }
  try {
    const report = await runMeasure({ outFile, prompt });
    console.log('evidence: context cost');
    console.log(
      `thin input_tokens: ${report.thin.inputTokens} (CLAUDE.md ${report.thin.claudeMdBytes} bytes, ${report.thin.wikiPages} wiki pages)`,
    );
    console.log(
      `fat input_tokens:  ${report.fat.inputTokens} (CLAUDE.md ${report.fat.claudeMdBytes} bytes)`,
    );
    console.log(`delta:             ${report.deltaInputTokens} tokens per request`);
    if (outFile) console.log(`wrote ${outFile}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
