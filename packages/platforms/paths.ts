import { existsSync, readFileSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';

function at(root: string, ...parts: string[]): string {
  return posix.join(root.replace(/\\/g, '/'), ...parts);
}
export function instagramTokenFile(root = ''): string {
  return at(root, '.secrets', 'instagram-token.txt');
}
export function youtubeOwnTokenFile(root = ''): string {
  return at(root, '.secrets', 'youtube-oauth.json');
}
export function commentsVoiceFile(root = ''): string {
  return at(root, 'content', 'comments', 'voice.md');
}

/**
 * Resolves the monorepo root (the directory whose package.json declares
 * `workspaces`) by walking up from `startDir`. `YOUTUBE_FACTORY_ROOT`
 * overrides the lookup (useful in tests and scripts run from elsewhere).
 * Falls back to `startDir` when no workspace root is found above it.
 */
export function repoRoot(
  startDir: string = import.meta.dirname,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const override = env.YOUTUBE_FACTORY_ROOT?.trim();
  if (override) return resolve(override);

  let dir = resolve(startDir);
  while (true) {
    const pkgFile = resolve(dir, 'package.json');
    if (existsSync(pkgFile)) {
      try {
        const parsed = JSON.parse(readFileSync(pkgFile, 'utf8')) as { workspaces?: unknown };
        if (parsed.workspaces) return dir;
      } catch {
        // unreadable package.json: keep walking up
      }
    }
    const parent = dirname(dir);
    if (parent === dir) return resolve(startDir);
    dir = parent;
  }
}
