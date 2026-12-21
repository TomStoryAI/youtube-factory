import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { promisify } from 'node:util';
import type { PlanShot } from '../episodes/plan';

const execFileAsync = promisify(execFile);

/** The spike may replace this with the verified Antigravity invocation. */
export const AGY_ARGS = ['-p'];

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

export interface AgyRunResult {
  stdout: string;
  stderr: string;
}

export interface GenerateWithAgyOptions {
  label: string;
  prompt: string;
  refs: string[];
  outputPath: string;
  brainRoot: string;
  timeoutMs?: number;
  run: (args: string[], timeoutMs: number) => Promise<AgyRunResult>;
  now: () => number;
}

export function resolveImageProvider(
  argv: string[],
  env: NodeJS.ProcessEnv,
): 'manual' | 'agy' {
  if (argv.includes('--manual') || env.FACTORY_IMAGE_PROVIDER === 'manual') return 'manual';
  return 'agy';
}

export function defaultBrainRoot(env: NodeJS.ProcessEnv = process.env): string {
  return env.FACTORY_AGY_BRAIN ?? join(homedir(), '.gemini', 'antigravity', 'brain');
}

/** The full prompt sent to agy, including the exact save path and refs. */
export function buildAgyPrompt(
  shot: PlanShot,
  refs: string[],
  outputPath: string,
): string {
  const referenceLine =
    refs.length > 0
      ? `Use the attached reference images exactly for identity and style: ${refs.join(', ')}.`
      : 'No reference images.';

  return `${shot.prompt}

Vertical 9:16 composition. ${referenceLine} No text, no watermark, no lettering of any kind inside the image.
Save the final image to this exact absolute path: ${outputPath}`;
}

/** Newest image under root whose mtime is at or after sinceMs. */
export function findNewestImage(root: string, sinceMs: number): string | undefined {
  let newest: { path: string; mtime: number } | undefined;

  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase())) continue;
      const mtime = statSync(full).mtimeMs;
      if (mtime < sinceMs) continue;
      if (!newest || mtime > newest.mtime) newest = { path: full, mtime };
    }
  };

  walk(root);
  return newest?.path;
}

function tail(text: string): string {
  const lines = text.trim().split(/\r?\n/);
  return lines.slice(-20).join('\n') || '(no output)';
}

/** Default runner: non-interactive `agy -p <prompt>` with a timeout. */
export async function runAgy(args: string[], timeoutMs: number): Promise<AgyRunResult> {
  const { stdout, stderr } = await execFileAsync('agy', args, {
    timeout: timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
  return { stdout, stderr };
}

/**
 * Runs the Antigravity adapter for one option. If agy does not write the
 * requested file, copies the newest image from its brain folder; otherwise
 * fails loudly with the option label and the output tail.
 */
export async function generateWithAgy(opts: GenerateWithAgyOptions): Promise<void> {
  const timeoutMs = opts.timeoutMs ?? 180_000;
  const since = opts.now();

  let result: AgyRunResult;
  try {
    result = await opts.run([...AGY_ARGS, opts.prompt], timeoutMs);
  } catch (error) {
    throw new Error(
      `shot ${opts.label}: agy failed: ${tail(error instanceof Error ? error.message : String(error))}`,
    );
  }

  if (existsSync(opts.outputPath)) return;

  const newest = findNewestImage(opts.brainRoot, since);
  if (newest) {
    mkdirSync(dirname(opts.outputPath), { recursive: true });
    copyFileSync(newest, opts.outputPath);
    return;
  }

  throw new Error(
    `shot ${opts.label}: agy produced no image; output tail:\n${tail(
      result.stderr || result.stdout,
    )}`,
  );
}
