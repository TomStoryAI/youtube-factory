import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_PIPELINE_CONFIG, type PipelineConfig } from '../config';
import { episodePaths } from './paths';

export interface EpisodeSummary {
  id: string;
  slug: string;
  dir: string;
  title: string;
  next: string;
}

function readJson(path: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

function hasFiles(dir: string): boolean {
  if (!existsSync(dir)) return false;
  return readdirSync(dir).some((name) => !name.endsWith('.md'));
}

/** Next human-visible action for an episode, matching the factory gates. */
export function nextAction(
  id: string,
  paths: ReturnType<typeof episodePaths>,
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): string {
  if (!existsSync(paths.script)) return 'Stage 1 — write script.md';
  if (existsSync(paths.final)) return 'G4/G5 — review final.mp4, finish upload.md';
  const plan = readJson(paths.plan);
  const shots = (Array.isArray(plan?.shots) ? plan.shots : []) as Array<Record<string, unknown>>;
  if (shots.length === 0) return 'G1 — review script, write plan shots';
  if (!existsSync(paths.prompts)) {
    return `Stage 2 — npm run episode:prompts -- ${id}`;
  }
  if (config.format.scenes) {
    const missingCapture = shots.some(
      (shot) =>
        shot.source === 'capture' && !existsSync(`${paths.pickedShots}/${String(shot.id)}.png`),
    );
    if (missingCapture) return 'G2 — add redacted captures, review contact';
  } else if (!hasFiles(paths.pickedShots)) {
    return 'G2 — review prompts.md, generate + pick images';
  }
  if (!config.format.silent && !existsSync(paths.vo)) {
    return `G3 — generate + approve voice (npm run episode:voice -- ${id})`;
  }
  if (!config.format.silent && !existsSync(paths.captions)) return 'captions';
  if (!existsSync(paths.manifest)) return `timeline: npm run episode:timeline -- ${id}`;
  if (!existsSync(paths.final)) return `build: npm run episode:build -- ${id}`;
  return 'G4/G5 — review final.mp4, finish upload.md';
}

/** Lists every real episode folder (`<id>` or `<id>-<slug>`), sorted by id. */
export function collectEpisodes(
  root = '.',
  config: PipelineConfig = DEFAULT_PIPELINE_CONFIG,
): EpisodeSummary[] {
  const episodesDir = join(root, 'episodes');
  if (!existsSync(episodesDir)) return [];

  return readdirSync(episodesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d{3}(-|$)/.test(entry.name))
    .map((entry) => {
      const folder = entry.name;
      const id = folder.slice(0, 3);
      const slug = folder.length > 3 ? folder.slice(4) : '';
      const paths = episodePaths(id, slug, root);
      const plan = readJson(paths.plan);
      const manifest = readJson(paths.manifest);
      const title =
        (typeof plan?.title === 'string' && plan.title) ||
        (typeof manifest?.title === 'string' && manifest.title) ||
        slug ||
        id;
      return { id, slug, dir: paths.dir, title, next: nextAction(id, paths, config) };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
