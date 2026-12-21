import { existsSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';

export interface EpisodePaths {
  id: string;
  slug: string;
  /** Episode folder: `episodes/<id>-<slug>` (or `episodes/<id>` when slug is empty). */
  dir: string;
  /** Machine-owned subtree inside the episode folder. */
  workDir: string;
  /** Human-owned files at the episode root. */
  script: string;
  spokenScript: string;
  prompts: string;
  upload: string;
  final: string;
  /** Machine files under work/. */
  plan: string;
  manifest: string;
  previewManifest: string;
  captions: string;
  shortlist: string;
  shotsDir: string;
  rawShots: string;
  stillsDir: string;
  pickedShots: string;
  contact: string;
  audioDir: string;
  voDir: string;
  rawVo: string;
  vo: string;
  musicDir: string;
  sfxDir: string;
  /** Derived intermediates live under build/. */
  outVisual: string;
}

/**
 * Turns a title into a stable filename slug: lowercased, umlauts
 * transliterated, every other non-alphanumeric run collapsed to one hyphen.
 * With `stripDots` dots are removed first ("CLAUDE.md" → "claudemd").
 */
export function slugify(title: string, stripDots = false): string {
  let out = title
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');
  if (stripDots) out = out.replace(/\./g, '');
  return out.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Every per-episode path, always with forward slashes. */
export function episodePaths(id: string, slug: string, root = ''): EpisodePaths {
  const base = root.replace(/\\/g, '/');
  const at = (...parts: string[]) => posix.join(base, ...parts);
  const folder = slug ? `${id}-${slug}` : id;
  const dir = at('episodes', folder);
  const work = posix.join(dir, 'work');
  const audio = posix.join(work, 'audio');
  const voDir = posix.join(audio, 'vo');
  const shots = posix.join(work, 'shots');

  return {
    id,
    slug,
    dir,
    workDir: work,
    script: posix.join(dir, 'script.md'),
    spokenScript: posix.join(dir, 'spoken.md'),
    prompts: posix.join(dir, 'prompts.md'),
    upload: posix.join(dir, 'upload.md'),
    final: posix.join(dir, 'final.mp4'),
    plan: posix.join(work, 'plan.json'),
    manifest: posix.join(work, 'episode.json'),
    previewManifest: posix.join(work, 'preview.json'),
    captions: posix.join(work, 'captions.json'),
    shortlist: posix.join(work, 'shortlist.json'),
    shotsDir: shots,
    rawShots: posix.join(shots, 'raw'),
    stillsDir: posix.join(shots, 'stills'),
    pickedShots: posix.join(shots, 'picked'),
    contact: posix.join(shots, 'contact.html'),
    audioDir: audio,
    voDir,
    rawVo: posix.join(voDir, 'raw.mp3'),
    vo: posix.join(voDir, 'vo.mp3'),
    musicDir: posix.join(audio, 'music'),
    sfxDir: posix.join(audio, 'sfx'),
    outVisual: at('build', 'out', `${id}-visual.mp4`),
  };
}

/**
 * Maps a logical manifest asset path (`public/...`) to its physical staging
 * location under `build/public/`. Remotion serves that folder as its public
 * dir; ffmpeg uses the physical path.
 */
export function stagedPath(publicPath: string): string {
  const normalized = publicPath.replace(/\\/g, '/');
  return normalized.startsWith('public/') ? `build/${normalized}` : normalized;
}

/** Finds the single episode folder matching `<id>` or `<id>-<slug>`. */
export function resolveEpisodeFolder(id: string, root = ''): string {
  const base = root.replace(/\\/g, '/');
  const episodesDir = posix.join(base, 'episodes');
  if (!existsSync(episodesDir)) {
    throw new Error(`episode ${id}: no episodes/ folder`);
  }
  const matches = readdirSync(episodesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && (entry.name === id || entry.name.startsWith(`${id}-`)))
    .map((entry) => entry.name)
    .sort();

  if (matches.length === 0) throw new Error(`episode ${id}: no folder in episodes/`);
  if (matches.length > 1) {
    throw new Error(`episode ${id}: multiple folders match (${matches.join(', ')})`);
  }
  return matches[0];
}

/** The slug encoded in the episode folder name (`<id>-<slug>`). */
export function resolveEpisodeSlug(id: string, root = ''): string {
  const folder = resolveEpisodeFolder(id, root);
  return folder === id ? '' : folder.slice(id.length + 1);
}
