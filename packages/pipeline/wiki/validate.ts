import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';

export type TrustTier = 'human-reviewed' | 'machine-confirmed' | 'unverified';

export interface ConceptInfo {
  id: string;
  file: string;
  type: string;
  status: string;
  trust: TrustTier;
}

export interface WikiReport {
  violations: string[];
  warnings: string[];
  concepts: ConceptInfo[];
}

export interface ValidateWikiOptions {
  /** When set, every `repo:` source resource must exist below this root. */
  repoRoot?: string;
}

const TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/;
const SCHEME_RE = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const KNOWN_STATUS = new Set(['draft', 'stable', 'deprecated']);

function isTimestamp(value: unknown): boolean {
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  if (typeof value !== 'string') return false;
  return TIMESTAMP_RE.test(value) && !Number.isNaN(Date.parse(value));
}

function timestampString(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' && isTimestamp(value)) return value;
  return undefined;
}

function splitFrontmatter(content: string): { front: string | null; body: string } {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return { front: null, body: normalized };
  const end = normalized.indexOf('\n---', 4);
  if (end === -1) return { front: null, body: normalized };
  const lineEnd = normalized.indexOf('\n', end + 4);
  const front = normalized.slice(4, end);
  const body = lineEnd === -1 ? '' : normalized.slice(lineEnd + 1);
  return { front, body };
}

function parseFrontmatter(
  front: string,
  rel: string,
  violations: string[],
): Record<string, unknown> | null {
  try {
    const parsed = parseYaml(front);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      violations.push(`${rel}: frontmatter must be a YAML mapping`);
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    violations.push(`${rel}: invalid YAML frontmatter: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function walkMarkdown(dir: string, base = ''): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(dir, base), { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const rel = base ? posix.join(base, entry.name) : entry.name;
    if (entry.isDirectory()) {
      out.push(...walkMarkdown(dir, rel));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      out.push(rel);
    }
  }
  return out.sort();
}

function checkPathField(
  value: unknown,
  rel: string,
  field: string,
  violations: string[],
): void {
  if (typeof value !== 'string' || value.trim() === '') return;
  if (SCHEME_RE.test(value)) return;
  let normalized: string;
  if (value.startsWith('/')) {
    normalized = posix.normalize(value.slice(1));
  } else {
    normalized = posix.normalize(posix.join(posix.dirname(rel), value));
  }
  if (normalized === '..' || normalized.startsWith('../')) {
    violations.push(`${rel}: ${field} path escapes the bundle root: ${value}`);
  }
}

function asList(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

/**
 * Files git tracks or would track, plus their folders. Lists these instead of the
 * ignored files, which include all of node_modules. Null outside a git repository.
 */
function gitVisiblePaths(repoRoot: string): Set<string> | null {
  const result = spawnSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { cwd: repoRoot, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
  );
  if (result.error && (result.error as NodeJS.ErrnoException).code !== 'ENOENT') throw result.error;
  if (result.status !== 0) return null;
  const paths = new Set<string>();
  for (const file of result.stdout.split('\0').filter(Boolean)) {
    let path = file;
    while (path !== '.' && !paths.has(path)) {
      paths.add(path);
      path = posix.dirname(path);
    }
  }
  return paths;
}

/** OKF v0.3 trust tier from `generated.at` and `verified` events. */
export function deriveTrust(
  generatedAt: string | undefined,
  verified: Array<{ by: string; at: string }>,
): TrustTier {
  const genMs = generatedAt ? Date.parse(generatedAt) : undefined;
  const current = verified.filter((event) => genMs === undefined || Date.parse(event.at) >= genMs);
  if (current.some((event) => event.by.startsWith('human:'))) return 'human-reviewed';
  if (current.length > 0) return 'machine-confirmed';
  return 'unverified';
}

export function validateWiki(dir: string, options: ValidateWikiOptions = {}): WikiReport {
  const violations: string[] = [];
  const warnings: string[] = [];
  const concepts: ConceptInfo[] = [];
  const files = walkMarkdown(dir);
  const visiblePaths = options.repoRoot ? gitVisiblePaths(options.repoRoot) : null;

  if (!files.includes('index.md')) {
    violations.push('index.md: missing bundle-root index.md');
  }

  for (const rel of files) {
    const full = join(dir, rel);
    if (!statSync(full).isFile()) continue;
    const content = readFileSync(full, 'utf8');
    const { front, body } = splitFrontmatter(content);
    const base = posix.basename(rel);

    if (base === 'index.md') {
      if (rel === 'index.md') {
        if (front === null) {
          violations.push('index.md: missing frontmatter with okf_version');
          continue;
        }
        const fm = parseFrontmatter(front, rel, violations);
        if (!fm) continue;
        if (fm.okf_version !== '0.3') {
          violations.push(`index.md: okf_version must be "0.3" (got ${JSON.stringify(fm.okf_version)})`);
        }
      } else if (front !== null) {
        violations.push(`${rel}: subfolder index.md must not have frontmatter`);
      }
      continue;
    }

    if (base === 'log.md') {
      if (front !== null) {
        violations.push(`${rel}: log.md must not have frontmatter`);
      }
      let previous = '';
      for (const line of body.split('\n')) {
        if (!line.startsWith('## ')) continue;
        const heading = line.slice(3).trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(heading)) {
          violations.push(`${rel}: log.md heading is not an ISO date: ${heading}`);
          continue;
        }
        if (previous && heading > previous) {
          violations.push(`${rel}: log.md dates must be newest first (${heading} after ${previous})`);
        }
        previous = heading;
      }
      continue;
    }

    if (front === null) {
      violations.push(`${rel}: missing frontmatter`);
      continue;
    }
    const fm = parseFrontmatter(front, rel, violations);
    if (!fm) continue;

    const type = fm.type;
    if (typeof type !== 'string' || type.trim() === '') {
      violations.push(`${rel}: missing required frontmatter field "type"`);
      continue;
    }

    let status = 'stable';
    if (fm.status !== undefined && fm.status !== null && fm.status !== '') {
      if (typeof fm.status !== 'string' || !KNOWN_STATUS.has(fm.status)) {
        warnings.push(`${rel}: unknown status ${JSON.stringify(fm.status)} (not stable)`);
        status = String(fm.status);
      } else {
        status = fm.status;
      }
    }

    if (fm.stale_after !== undefined && fm.stale_after !== null && fm.stale_after !== '') {
      if (!isTimestamp(fm.stale_after)) {
        violations.push(`${rel}: malformed stale_after ${JSON.stringify(fm.stale_after)}`);
      }
    }

    let generatedAt: string | undefined;
    if (fm.generated !== undefined && fm.generated !== null) {
      if (typeof fm.generated !== 'object' || Array.isArray(fm.generated)) {
        violations.push(`${rel}: generated must be a mapping with "by"`);
      } else {
        const gen = fm.generated as Record<string, unknown>;
        if (typeof gen.by !== 'string' || gen.by.trim() === '') {
          violations.push(`${rel}: generated.by is required`);
        }
        if (gen.at !== undefined && gen.at !== null) {
          if (isTimestamp(gen.at)) generatedAt = timestampString(gen.at);
          else violations.push(`${rel}: malformed generated.at ${JSON.stringify(gen.at)}`);
        }
      }
    }

    const verified: Array<{ by: string; at: string }> = [];
    if (fm.verified !== undefined && fm.verified !== null) {
      for (const entry of asList(fm.verified)) {
        if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
          warnings.push(`${rel}: ignoring incomplete verified entry`);
          continue;
        }
        const ev = entry as Record<string, unknown>;
        if (typeof ev.by !== 'string' || !ev.by || ev.at === undefined || ev.at === null) {
          warnings.push(`${rel}: ignoring incomplete verified entry`);
          continue;
        }
        if (!isTimestamp(ev.at)) {
          violations.push(`${rel}: malformed verified.at ${JSON.stringify(ev.at)}`);
          continue;
        }
        verified.push({ by: ev.by, at: timestampString(ev.at)! });
      }
    }

    if (fm.sources !== undefined && fm.sources !== null) {
      for (const entry of asList(fm.sources)) {
        if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
          warnings.push(`${rel}: ignoring incomplete sources entry`);
          continue;
        }
        const source = entry as Record<string, unknown>;
        if (typeof source.resource !== 'string' || source.resource.trim() === '') {
          warnings.push(`${rel}: sources entry missing resource`);
          continue;
        }
        checkPathField(source.resource, rel, 'sources[].resource', violations);
        if (options.repoRoot && source.resource.startsWith('repo:')) {
          const repoPath = source.resource
            .slice('repo:'.length)
            .trim()
            .replace(/\\/g, '/')
            .replace(/^\.\//, '');
          const normalized = posix.normalize(repoPath).replace(/\/+$/, '');
          const ignored = visiblePaths !== null && !visiblePaths.has(normalized);
          if (!repoPath || !existsSync(resolve(options.repoRoot, repoPath)) || ignored) {
            violations.push(
              `${rel}: repo source does not exist: ${source.resource} (missing or gitignored)`,
            );
          }
        }
      }
    }
    checkPathField(fm.resource, rel, 'resource', violations);
    checkPathField(fm.superseded_by, rel, 'superseded_by', violations);

    concepts.push({
      id: rel.replace(/\.md$/, ''),
      file: rel,
      type,
      status,
      trust: deriveTrust(generatedAt, verified),
    });
  }

  return { violations, warnings, concepts: concepts.sort((a, b) => a.id.localeCompare(b.id)) };
}
