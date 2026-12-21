import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { episodePaths, slugify, type EpisodePaths } from './paths';
import type { EpisodePlan } from './plan';
import { buildUploadSheet } from '../upload/sheet';

const posixPath = (path: string) => path.replace(/\\/g, '/');

export interface ScaffoldOptions {
  id: string;
  title: string;
  root?: string;
  force?: boolean;
  music?: string;
}

export interface ScaffoldResult {
  paths: EpisodePaths;
  created: string[];
}

interface MusicBed {
  /** Library path relative to the project root. */
  source: string;
  basename: string;
}

function chooseMusicBed(root: string, explicit?: string): MusicBed | undefined {
  const libraryDir = join(root, 'content', 'library', 'audio', 'music');

  if (explicit) {
    const direct = join(root, explicit);
    if (existsSync(direct)) {
      return { source: explicit.replace(/\\/g, '/'), basename: basename(explicit) };
    }
    const inLibrary = join(libraryDir, explicit);
    if (existsSync(inLibrary)) {
      return {
        source: posixPath(`content/library/audio/music/${explicit}`),
        basename: basename(explicit),
      };
    }
    throw new Error(`music bed not found: ${explicit}`);
  }

  if (!existsSync(libraryDir)) return undefined;
  const available = readdirSync(libraryDir).filter((name) => name.toLowerCase().endsWith('.mp3'));
  if (available.length === 0) return undefined;

  const usage = new Map<string, number>();
  const episodesDir = join(root, 'episodes');
  if (existsSync(episodesDir)) {
    for (const entry of readdirSync(episodesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const musicDir = join(episodesDir, entry.name, 'work', 'audio', 'music');
      if (!existsSync(musicDir)) continue;
      for (const file of readdirSync(musicDir)) {
        if (!file.toLowerCase().endsWith('.mp3')) continue;
        usage.set(file, (usage.get(file) ?? 0) + 1);
      }
    }
  }

  const chosen = [...available].sort((a, b) => {
    const used = (usage.get(a) ?? 0) - (usage.get(b) ?? 0);
    return used !== 0 ? used : a.localeCompare(b);
  })[0];

  return { source: posixPath(`content/library/audio/music/${chosen}`), basename: chosen };
}

/**
 * Creates an episode's directories, English templates, the 30 s plan shell
 * and audio-library copies. Existing files are never overwritten or deleted,
 * even with force.
 */
export function scaffoldEpisode(opts: ScaffoldOptions): ScaffoldResult {
  const { id, title } = opts;
  const root = opts.root ?? '.';

  if (!/^\d{3}$/.test(id)) throw new Error('episode id must be three digits');
  if (!title.trim()) throw new Error('title is required');

  const episodesDir = join(root, 'episodes');
  const existingFolder =
    existsSync(episodesDir) &&
    readdirSync(episodesDir, { withFileTypes: true }).some(
      (entry) =>
        entry.isDirectory() && (entry.name === id || entry.name.startsWith(`${id}-`)),
    );

  if (!opts.force && existingFolder) {
    throw new Error(`episode ${id} exists - pass --force to create only missing files`);
  }

  const slug = slugify(title);
  const paths = episodePaths(id, slug);
  const created: string[] = [];

  const ensureDir = (rel: string) => {
    const full = join(root, rel);
    if (!existsSync(full)) {
      mkdirSync(full, { recursive: true });
      created.push(rel);
    }
  };

  const writeIfMissing = (rel: string, content: string) => {
    const full = join(root, rel);
    if (existsSync(full)) return;
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
    created.push(rel);
  };

  const copyIfMissing = (fromRel: string, toRel: string) => {
    const to = join(root, toRel);
    if (existsSync(to)) return;
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(root, fromRel), to);
    created.push(toRel);
  };

  for (const dir of [
    paths.dir,
    paths.workDir,
    paths.voDir,
    paths.musicDir,
    paths.sfxDir,
    paths.shotsDir,
    paths.rawShots,
    paths.pickedShots,
    paths.stillsDir,
    'build/out',
  ]) {
    ensureDir(dir);
  }

  const bed = chooseMusicBed(root, opts.music);

  const script = `# ${title}

**Episode ${id}** · 9:16 · 25–40 s · English · Deep Build Lab · burned-in captions

## Title

1. ${title}

## Script

### 0:00–0:03 — Hook (<= 8 words, on-screen text = spoken line)

**Visual:**
**On screen:**
**VO:**
**Sound:**

## Notes

- Look: \`content/bible/look.md\` — Pine & Paper; scene kinds: hook, statement, terminal, bars, file-tree, loop
- Hybrid rule: >= 50% real evidence (real runs, logs, code, redacted captures); no invented numbers
- Format: 25–40 s (target 30), 8–18 plan shots, 0.8 s loop-back, frame 0 caption-free
- Evidence lives in \`work/evidence/\`; numbers in the script must point at it
`;

  const spokenScript = `# ${title} — Spoken Script

<!-- One line per spoken sentence. No stage directions, no speaker labels. This is what goes into ElevenLabs and what the captions align to. -->
`;

  const planShell: EpisodePlan = {
    id,
    title,
    slug,
    sourceScript: paths.script,
    script: paths.spokenScript,
    targetDuration: 30,
    shots: [],
    audio: {
      vo: paths.rawVo,
      ...(bed ? { music: `${paths.musicDir}/${bed.basename}` } : {}),
      musicGainDb: -18,
      sfxDir: paths.sfxDir,
    },
  };

  writeIfMissing(paths.script, script);
  writeIfMissing(paths.spokenScript, spokenScript);
  writeIfMissing(paths.plan, `${JSON.stringify(planShell, null, 2)}\n`);
  writeIfMissing(paths.upload, buildUploadSheet(planShell));

  const librarySfx = join(root, 'content', 'library', 'audio', 'sfx');
  if (existsSync(librarySfx)) {
    for (const name of readdirSync(librarySfx)) {
      if (!name.toLowerCase().endsWith('.mp3') && name !== 'SOURCES.md') continue;
      copyIfMissing(`content/library/audio/sfx/${name}`, `${paths.sfxDir}/${name}`);
    }
  }

  if (bed) {
    copyIfMissing(bed.source, `${paths.musicDir}/${bed.basename}`);
  }

  return { paths, created };
}
