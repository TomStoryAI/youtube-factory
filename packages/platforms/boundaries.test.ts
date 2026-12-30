import { readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = resolve(import.meta.dirname, '../..');
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.mjs', '.js']);
const IMPORT_RE = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g;
const CHANNEL_NAME_RE =
  /(pumper[\s._-]?papst|wissens[\s._-]?walter|deep[\s._-]?build[\s._-]?lab|pysio)/i;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'build'].includes(entry.name) || entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && SOURCE_EXTENSIONS.has(extname(entry.name))) out.push(full);
  }
  return out.sort();
}

function isTestFile(file: string): boolean {
  return /\.test\.[cm]?[jt]sx?$/.test(file);
}

function importsOf(source: string): string[] {
  return [...source.matchAll(IMPORT_RE)].map((match) => match[1]);
}

describe('package boundaries', () => {
  it('pipeline imports neither platforms nor channels', () => {
    const violations: string[] = [];
    for (const file of walk(join(repoRoot, 'packages', 'pipeline'))) {
      const source = readFileSync(file, 'utf8');
      for (const specifier of importsOf(source)) {
        if (
          specifier === '@youtube-factory/platforms' ||
          specifier.startsWith('@youtube-factory/platforms/')
        ) {
          violations.push(`${relative(repoRoot, file)} imports ${specifier}`);
          continue;
        }
        if (!specifier.startsWith('.')) continue;
        const rel = relative(repoRoot, resolve(dirname(file), specifier)).replace(/\\/g, '/');
        if (
          rel === 'packages/platforms' ||
          rel.startsWith('packages/platforms/') ||
          rel === 'channels' ||
          rel.startsWith('channels/')
        ) {
          violations.push(`${relative(repoRoot, file)} imports ${specifier}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('platforms imports neither channels nor the dashboard', () => {
    const violations: string[] = [];
    for (const file of walk(join(repoRoot, 'packages', 'platforms'))) {
      const source = readFileSync(file, 'utf8');
      for (const specifier of importsOf(source)) {
        if (
          specifier === '@youtube-factory/dashboard' ||
          specifier.startsWith('@youtube-factory/dashboard/')
        ) {
          violations.push(`${relative(repoRoot, file)} imports ${specifier}`);
          continue;
        }
        if (!specifier.startsWith('.')) continue;
        const rel = relative(repoRoot, resolve(dirname(file), specifier)).replace(/\\/g, '/');
        if (
          rel === 'channels' ||
          rel.startsWith('channels/') ||
          rel === 'apps/dashboard' ||
          rel.startsWith('apps/dashboard/')
        ) {
          violations.push(`${relative(repoRoot, file)} imports ${specifier}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('channel TypeScript imports shared packages by package name, not ../../packages/', () => {
    const violations: string[] = [];
    for (const file of walk(join(repoRoot, 'channels'))) {
      if (!/\.(ts|tsx|mts)$/.test(file)) continue;
      const source = readFileSync(file, 'utf8');
      for (const specifier of importsOf(source)) {
        if (specifier.startsWith('.') && /(^|\/)packages\//.test(specifier)) {
          violations.push(`${relative(repoRoot, file)} imports ${specifier}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('shared non-test code contains no real channel names', () => {
    const violations: string[] = [];
    for (const file of walk(join(repoRoot, 'packages'))) {
      if (isTestFile(file)) continue;
      const lines = readFileSync(file, 'utf8').split(/\r?\n/);
      lines.forEach((line, index) => {
        const match = line.match(CHANNEL_NAME_RE);
        if (match) violations.push(`${relative(repoRoot, file)}:${index + 1} mentions ${match[1]}`);
      });
    }
    expect(violations).toEqual([]);
  });
});
