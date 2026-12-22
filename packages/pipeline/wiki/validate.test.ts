import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tempDir } from '../testing/temp-dir';
import { deriveTrust, validateWiki } from './validate';

function bundle(files: Record<string, string>): string {
  const dir = tempDir('okf-');
  for (const [rel, body] of Object.entries(files)) {
    const p = join(dir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, body);
  }
  return dir;
}
const ROOT = '---\nokf_version: "0.3"\ntitle: Test\n---\n\n# Test\n\n* [Ton](voice/ton.md) - Ton\n';
const TON =
  '---\ntype: Humor Rule\ntitle: Ton\ndescription: Trocken\nstatus: draft\ngenerated:\n  by: claude-code/test\n  at: "2026-12-15T10:00:00Z"\nsources:\n  - id: s1\n    resource: repo:episodes/001-x/spoken.md\n---\n\n# Ton\n\nTrocken.\n';

describe('validateWiki', () => {
  it('accepts a valid bundle and reports concepts', () => {
    const r = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': TON }));
    expect(r.violations).toEqual([]);
    expect(r.concepts).toEqual([
      { id: 'voice/ton', file: 'voice/ton.md', type: 'Humor Rule', status: 'draft', trust: 'unverified' },
    ]);
  });

  it('flags missing type and missing frontmatter', () => {
    const a = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': '---\ntitle: X\n---\nBody' }));
    expect(a.violations.join('\n')).toMatch(/voice\/ton\.md.*type/);
    const b = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': 'plain text' }));
    expect(b.violations.join('\n')).toMatch(/voice\/ton\.md.*frontmatter/);
  });

  it('flags a missing or wrong root okf_version', () => {
    expect(validateWiki(bundle({ 'voice/ton.md': TON })).violations.join('\n')).toMatch(/index\.md/);
    const v2 = validateWiki(bundle({ 'index.md': ROOT.replace('"0.3"', '"0.2"'), 'voice/ton.md': TON }));
    expect(v2.violations.join('\n')).toMatch(/okf_version/);
  });

  it('flags frontmatter on subfolder index.md and on log.md', () => {
    const r = validateWiki(
      bundle({
        'index.md': ROOT,
        'voice/index.md': '---\ntype: X\n---\n',
        'log.md': '---\ntype: X\n---\n',
      }),
    );
    expect(r.violations.join('\n')).toMatch(/voice\/index\.md/);
    expect(r.violations.join('\n')).toMatch(/log\.md/);
  });

  it('validates log.md date headings newest first', () => {
    const ok = validateWiki(
      bundle({
        'index.md': ROOT,
        'log.md': '# Log\n\n## 2026-12-15\n\n**Creation** Erstellt.\n\n## 2026-12-14\n\n**Update** Alt.\n',
      }),
    );
    expect(ok.violations).toEqual([]);
    const bad = validateWiki(
      bundle({ 'index.md': ROOT, 'log.md': '# Log\n\n## 2026-12-14\n\nA\n\n## 2026-12-15\n\nB\n' }),
    );
    expect(bad.violations.join('\n')).toMatch(/log\.md/);
    const notDate = validateWiki(bundle({ 'index.md': ROOT, 'log.md': '# Log\n\n## Creation\n\nB\n' }));
    expect(notDate.violations.join('\n')).toMatch(/log\.md/);
  });

  it('flags malformed stale_after and warns on unknown status', () => {
    const bad = validateWiki(
      bundle({
        'index.md': ROOT,
        'voice/ton.md': TON.replace('status: draft', 'status: wip\nstale_after: "bald"'),
      }),
    );
    expect(bad.violations.join('\n')).toMatch(/stale_after/);
    const warn = validateWiki(
      bundle({ 'index.md': ROOT, 'voice/ton.md': TON.replace('status: draft', 'status: wip') }),
    );
    expect(warn.warnings.join('\n')).toMatch(/status/);
  });

  it('flags in-bundle source paths escaping the bundle root; accepts /-paths and schemes', () => {
    const escape = validateWiki(
      bundle({
        'index.md': ROOT,
        'voice/ton.md': TON.replace('repo:episodes/001-x/spoken.md', '../../secret.md'),
      }),
    );
    expect(escape.violations.join('\n')).toMatch(/secret\.md|escape|outside/);
    const slash = validateWiki(
      bundle({
        'index.md': ROOT,
        'voice/ton.md': TON.replace('repo:episodes/001-x/spoken.md', '/voice/ton.md'),
      }),
    );
    expect(slash.violations).toEqual([]);
  });

  it('accepts a bare verified mapping and derives trust', () => {
    const withVerified = TON.replace(
      'status: draft',
      'status: stable\nverified:\n  by: human:owner\n  at: "2026-12-15T11:00:00Z"',
    );
    const r = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': withVerified }));
    expect(r.violations).toEqual([]);
    expect(r.concepts[0].trust).toBe('human-reviewed');
    expect(deriveTrust('2026-12-15T10:00:00Z', [{ by: 'human:owner', at: '2026-12-15T11:00:00Z' }])).toBe(
      'human-reviewed',
    );
    expect(deriveTrust('2026-12-15T10:00:00Z', [{ by: 'human:owner', at: '2026-12-15T09:00:00Z' }])).toBe(
      'unverified',
    );
    expect(
      deriveTrust('2026-12-15T10:00:00Z', [{ by: 'claude-code/check', at: '2026-12-15T11:00:00Z' }]),
    ).toBe('machine-confirmed');
    expect(deriveTrust(undefined, [{ by: 'human:owner', at: '2026-12-15T09:00:00Z' }])).toBe(
      'human-reviewed',
    );
  });

  it('checks repo: sources exist when a repoRoot is given', () => {
    const repo = tempDir('okf-repo-');
    mkdirSync(join(repo, 'wiki'), { recursive: true });
    writeFileSync(join(repo, 'wiki', 'exists.md'), '# exists');
    const present = validateWiki(
      bundle({
        'index.md': ROOT,
        'voice/ton.md': TON.replace('repo:episodes/001-x/spoken.md', 'repo:wiki/exists.md'),
      }),
      { repoRoot: repo },
    );
    expect(present.violations).toEqual([]);
    const missing = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': TON }), {
      repoRoot: repo,
    });
    expect(missing.violations.join('\n')).toMatch(
      /voice\/ton\.md.*repo.*episodes\/001-x\/spoken\.md/,
    );
  });

  it('reports gitignored repo: sources as missing', () => {
    const repo = tempDir('okf-ignored-');
    execFileSync('git', ['init', '-q'], { cwd: repo });
    writeFileSync(join(repo, '.gitignore'), 'ignored.md\n');
    writeFileSync(join(repo, 'ignored.md'), '# local only');
    const report = validateWiki(
      bundle({
        'index.md': ROOT,
        'voice/ton.md': TON.replace('repo:episodes/001-x/spoken.md', 'repo:ignored.md'),
      }),
      { repoRoot: repo },
    );
    expect(report.violations.join('\n')).toMatch(/voice\/ton\.md.*repo.*ignored\.md.*gitignored/);
  });

  it('accepts repo: folders with some ignored files, but not fully ignored ones', () => {
    const repo = tempDir('okf-folder-');
    execFileSync('git', ['init', '-q'], { cwd: repo });
    writeFileSync(join(repo, '.gitignore'), '*.mp4\n');
    for (const file of ['mixed/work/script.md', 'mixed/final.mp4', 'local/final.mp4']) {
      mkdirSync(dirname(join(repo, file)), { recursive: true });
      writeFileSync(join(repo, file), 'x');
    }
    const check = (source: string) =>
      validateWiki(
        bundle({
          'index.md': ROOT,
          'voice/ton.md': TON.replace('repo:episodes/001-x/spoken.md', source),
        }),
        { repoRoot: repo },
      ).violations;
    expect(check('repo:mixed/')).toEqual([]);
    expect(check('repo:mixed/work')).toEqual([]);
    expect(check('repo:local/').join('\n')).toMatch(/local.*gitignored/);
  });
});
