import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';

export interface EpisodePaths {
  id: string;
  slug: string;
  script: string;
  spokenScript: string;
  rawVo: string;
  vo: string;
  plan: string;
  manifest: string;
  captions: string;
  shortlist: string;
  shotsDir: string;
  rawShots: string;
  pickedShots: string;
  contact: string;
  musicDir: string;
  sfxDir: string;
  outVisual: string;
  renderDir: string;
  final: string;
  upload: string;
}

/**
 * Turns a German episode title into a stable filename slug:
 * lowercased, umlauts transliterated, every other non-alphanumeric run
 * collapsed to one hyphen.
 */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Every per-episode path, always with forward slashes. */
export function episodePaths(id: string, slug: string, root = ''): EpisodePaths {
  const base = root.replace(/\\/g, '/');
  const at = (...parts: string[]) => posix.join(base, ...parts);

  return {
    id,
    slug,
    script: at('scripts', `${id}-${slug}.md`),
    spokenScript: at('audio', id, 'vo', 'script.md'),
    rawVo: at('audio', id, 'vo', 'raw.mp3'),
    vo: at('audio', id, 'vo', 'vo.mp3'),
    plan: at('episodes', id, 'plan.json'),
    manifest: at('episodes', id, 'episode.json'),
    captions: at('episodes', id, 'captions.json'),
    shortlist: at('episodes', id, 'shortlist.json'),
    shotsDir: at('shots', id),
    rawShots: at('shots', id, 'raw'),
    pickedShots: at('shots', id, 'picked'),
    contact: at('shots', id, 'contact.html'),
    musicDir: at('audio', id, 'music'),
    sfxDir: at('audio', id, 'sfx'),
    outVisual: at('out', `${id}-visual.mp4`),
    renderDir: at('renders', id),
    final: at('renders', id, `${slug}_v1.mp4`),
    upload: at('upload', `${id}.md`),
  };
}

/**
 * The slug for an existing episode: the plan's slug when present,
 * otherwise the manifest title, otherwise there is nothing to derive it from.
 */
export function resolveEpisodeSlug(id: string, root = ''): string {
  const base = root.replace(/\\/g, '/');
  const planPath = posix.join(base, 'episodes', id, 'plan.json');

  if (existsSync(planPath)) {
    const plan = JSON.parse(readFileSync(planPath, 'utf8')) as { slug?: unknown };
    if (typeof plan.slug === 'string' && plan.slug.length > 0) return plan.slug;
  }

  const manifestPath = posix.join(base, 'episodes', id, 'episode.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { title?: unknown };
    if (typeof manifest.title === 'string' && manifest.title.length > 0) {
      return slugify(manifest.title);
    }
  }

  throw new Error(`episode ${id}: no plan.json or episode.json to derive a slug`);
}
