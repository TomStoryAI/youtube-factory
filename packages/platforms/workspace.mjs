import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * Resolves the monorepo root (the directory whose package.json declares
 * `workspaces`) by walking up from `startDir`. `YOUTUBE_FACTORY_ROOT`
 * overrides the lookup. Falls back to `startDir` when no workspace root is found.
 * @param {string} [startDir]
 * @param {NodeJS.ProcessEnv} [env]
 */
export function repoRoot(startDir = import.meta.dirname, env = process.env) {
  const override = env.YOUTUBE_FACTORY_ROOT?.trim();
  if (override) return resolve(override);

  let dir = resolve(startDir);
  while (true) {
    const pkgFile = join(dir, 'package.json');
    if (existsSync(pkgFile)) {
      try {
        const parsed = JSON.parse(readFileSync(pkgFile, 'utf8'));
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

/** @param {string} root */
export function channelsDir(root) {
  return resolve(root, 'channels');
}

/** @param {string} dir */
function listDirectories(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

/**
 * Lists every channel config under a channels directory: flat
 * `<project>/channel.json` and legacy nested `<project>/channels/<slug>/channel.json`.
 * @param {string} dir
 */
export function listChannelLocations(dir) {
  const locations = [];
  for (const name of listDirectories(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const projectDir = join(dir, name);
    const rootConfig = join(projectDir, 'channel.json');
    if (existsSync(rootConfig)) {
      locations.push({
        slug: name,
        projectRoot: projectDir,
        configDir: projectDir,
        configPath: rootConfig,
      });
      continue;
    }
    const nestedRoot = join(projectDir, 'channels');
    if (!existsSync(nestedRoot)) continue;
    for (const nestedName of listDirectories(nestedRoot)) {
      const configDir = join(nestedRoot, nestedName);
      const configPath = join(configDir, 'channel.json');
      if (existsSync(configPath)) {
        locations.push({
          slug: nestedName,
          projectRoot: projectDir,
          configDir,
          configPath,
        });
      }
    }
  }
  return locations;
}

/** @param {string} dir */
export function listChannelSlugs(dir) {
  return [...new Set(listChannelLocations(dir).map((location) => location.slug))].sort();
}
