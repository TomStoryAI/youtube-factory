import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { EpisodePaths } from '../episodes/paths';
import type { EpisodePlan } from '../episodes/plan';
import { applyPromptSheet, renderPromptSheet } from './prompts';

/**
 * Prompts.md is the editable source of shot prompt text. When it exists, its
 * prompt paragraphs are synced back into plan.json before a stage uses the
 * plan. Only changed plans are rewritten.
 */
export function syncPromptsFromSheet(
  plan: EpisodePlan,
  paths: EpisodePaths,
  root = '.',
): { plan: EpisodePlan; changed: string[] } {
  const sheetPath = join(root, paths.prompts);
  if (!existsSync(sheetPath)) return { plan, changed: [] };

  const result = applyPromptSheet(plan, readFileSync(sheetPath, 'utf8'));
  if (result.changed.length > 0) {
    writeFileSync(join(root, paths.plan), `${JSON.stringify(result.plan, null, 2)}\n`);
  }
  return result;
}

/**
 * Refreshes sheet metadata from the plan while keeping edited prompt text:
 * first syncs the existing sheet into the plan, then rewrites the sheet.
 */
export function refreshPromptSheet(
  plan: EpisodePlan,
  paths: EpisodePaths,
  options?: number,
  root = '.',
): { plan: EpisodePlan; changed: string[] } {
  const synced = syncPromptsFromSheet(plan, paths, root);
  const sheetPath = join(root, paths.prompts);
  mkdirSync(dirname(sheetPath), { recursive: true });
  writeFileSync(sheetPath, renderPromptSheet(synced.plan, paths, options));
  return synced;
}

/** Creates prompts.md from the plan when it does not exist yet. */
export function ensurePromptSheet(
  plan: EpisodePlan,
  paths: EpisodePaths,
  options?: number,
  root = '.',
): { plan: EpisodePlan; created: boolean; changed: string[] } {
  if (existsSync(join(root, paths.prompts))) {
    const synced = syncPromptsFromSheet(plan, paths, root);
    return { ...synced, created: false };
  }
  const sheetPath = join(root, paths.prompts);
  mkdirSync(dirname(sheetPath), { recursive: true });
  writeFileSync(sheetPath, renderPromptSheet(plan, paths, options));
  return { plan, created: true, changed: [] };
}
