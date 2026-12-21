# Pumper Papst Promo Comments & OKF Wiki Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an OKF v0.3 humor wiki under `docs/wiki/` plus a human-approved YouTube comment workflow (find → draft → approve → post → learn) so Pumper Papst can promote itself with in-voice comments.

**Architecture:** An agent-driven Claude Code skill (`.claude/skills/pumper-papst-promo/SKILL.md`) orchestrates AI steps (wiki building, drafting, learning); deterministic TypeScript CLIs under `src/cli/promo-*.ts` backed by `src/promo/*` modules handle config, OKF validation, queue parsing, guardrails, OAuth, YouTube API access, posting, and stats. State lives in `content/promo/` (`config.json`, `queue.md`, `targets.json`, `history.jsonl`); credentials in gitignored `.secrets/`; knowledge in the OKF bundle `docs/wiki/`.

**Tech Stack:** TypeScript (ESM, strict), tsx, vitest, zod 4, `yaml` (new dependency), Node 22+ built-in `fetch` / `node:http`, YouTube Data API v3 (OAuth `youtube.force-ssl`).

**Spec:** `docs/superpowers/specs/2026-12-15-pumper-papst-promo-design.md`

## Global Constraints

- Windows 11; all repo paths forward-slash (`posix.join`), relative to repo root when passed to CLIs.
- Existing tests must stay green: `npm test` (27 files / 86 tests at plan time); `npx tsc --noEmit` must stay clean.
- The repo has an uncommitted in-flight restructure. Touch ONLY the files listed in each task. Never stage or commit unrelated files.
- Module layout: domain code in `src/promo/`, CLI entry points in `src/cli/promo-*.ts`, tests colocated `src/promo/*.test.ts`. CLI scripts are registered in `package.json` as `"promo:<verb>": "tsx src/cli/promo-<verb>.ts"`.
- `package.json` is `"type": "module"`, tsconfig `strict: true`, `allowSyntheticDefaultImports: true`. Import zod as `import { z } from 'zod'` (v4). Node builtins as `node:fs`, `node:path`, `node:http`, `node:os`.
- OKF v0.3 rules: bundle root `docs/wiki/index.md` frontmatter `okf_version: "0.3"`; `type` is the only required concept frontmatter key; `index.md`/`log.md` are reserved at every level (no frontmatter in subfolder `index.md` or any `log.md`); links and path fields use bundle-relative `/…` or scheme URLs; path fields never escape the bundle root; timestamps RFC 3339 with UTC offset; actors `claude-code/<model>`, `human:<id>`, `process:<id>`; trust tiers derived only from `verified` events with `at >= generated.at` (`human:` → `human-reviewed`, non-human → `machine-confirmed`, none current → `unverified`); unknown `status` is not stable; unparseable `stale_after` is never fresh.
- German comment/wiki content; English frontmatter keys and `type` names: `Humor Rule`, `Running Gag`, `Character`, `Episode`, `Comment Rule`, `Decision Log`.
- Guardrails are fixed in v1: every comment human-approved; max 3 posted comments per UTC day; ≥ 20 minutes between posts; at most 1 comment posted per `promo:post` run; no URLs; no banned phrases; ≤ 200 characters; no exact or near-duplicate (Jaccard token similarity ≥ 0.7) of a posted comment.
- Credentials are never logged or committed: `.secrets/youtube-oauth.json`, `.secrets/youtube-client.json` are gitignored.
- End git commit messages with the attribution line required by the session harness (`Co-Authored-By: Claude Code <noreply@anthropic.com>`).

## Review Focus

1. `content/promo/queue.md` hand-edited by a human with a typo, missing field, invalid verdict, or bad URL → `parseQueue` must throw an error naming the entry id, never silently skip or post the wrong text (Task 4).
2. Re-running `promo:post` after a post or rejection → already `posted`/`recorded` entries must never post again or duplicate history records (Task 9).
3. Several approved entries in one queue batch → only the first posts; the rest stay `pending` and are reported as deferred, so comments never burst (Task 9).
4. OAuth refresh token revoked/expired or refresh call fails → `ensureToken` throws a clear auth error and nothing is posted unauthenticated (Task 7).
5. Target video has comments disabled → `getTopComments` reports `{ disabled: true, comments: [] }` instead of crashing the drafting step (Task 6).

---

### Task 1: Promo paths and config

**Files:**
- Create: `src/promo/paths.ts`, `src/promo/paths.test.ts`
- Create: `src/promo/config.ts`, `src/promo/config.test.ts`
- Create: `content/promo/config.json`
- Modify: `.gitignore` (append `.secrets/`)

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `promoPaths(root = ''): PromoPaths` with fields `dir, config, queue, targets, history, secretsDir, clientFile, tokenFile, wikiDir` (`dir: content/promo`, `config: content/promo/config.json`, `queue: content/promo/queue.md`, `targets: content/promo/targets.json`, `history: content/promo/history.jsonl`, `secretsDir: .secrets`, `clientFile: .secrets/youtube-client.json`, `tokenFile: .secrets/youtube-oauth.json`, `wikiDir: docs/wiki`; all posix-joined with optional root prefix).
  - `promoConfigSchema`, `type PromoConfig`, `parseConfig(data: unknown): PromoConfig`, `loadConfig(path?: string): PromoConfig` (default path `promoPaths().config`; on invalid schema throw `Error` with zod issues joined).
  - `PromoConfig` fields: `humanId: string`, `ownChannelId: string`, `queries: string[]` (non-empty), `lookbackDays: number`, `minViews: number`, `blocklistChannels: string[]`, `blocklistVideos: string[]`, `maxCommentsPerDay: number`, `minMinutesBetweenPosts: number`, `requireApproval: boolean`, `bannedPhrases: string[]`, `maxLength: number`. All integer counts non-negative except `lookbackDays`/`maxLength` positive.

- [ ] **Step 1: Write failing path and config tests** in `src/promo/paths.test.ts` and `src/promo/config.test.ts`:

```ts
// src/promo/paths.test.ts
import { expect, it } from 'vitest';
import { promoPaths } from './paths';

it('returns promo paths at repo root', () => {
  expect(promoPaths()).toEqual({
    dir: 'content/promo', config: 'content/promo/config.json',
    queue: 'content/promo/queue.md', targets: 'content/promo/targets.json',
    history: 'content/promo/history.jsonl', secretsDir: '.secrets',
    clientFile: '.secrets/youtube-client.json', tokenFile: '.secrets/youtube-oauth.json',
    wikiDir: 'docs/wiki',
  });
});

it('prefixes an explicit root', () => {
  expect(promoPaths('E:/repo').queue).toBe('E:/repo/content/promo/queue.md');
});
```

```ts
// src/promo/config.test.ts
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseConfig } from './config';
import { promoPaths } from './paths';

const base = {
  humanId: 'owner', ownChannelId: 'UCDYuYD2jEMrWHX7BQssVc0w',
  queries: ['gym humor deutsch'], lookbackDays: 14, minViews: 1000,
  blocklistChannels: [], blocklistVideos: [], maxCommentsPerDay: 3,
  minMinutesBetweenPosts: 20, requireApproval: true,
  bannedPhrases: ['mein kanal'], maxLength: 200,
};

it('parses a valid config', () => {
  expect(parseConfig(base).maxCommentsPerDay).toBe(3);
});

it('rejects an empty queries list and negative caps', () => {
  expect(() => parseConfig({ ...base, queries: [] })).toThrow(/queries/);
  expect(() => parseConfig({ ...base, maxCommentsPerDay: -1 })).toThrow();
});

it('content/promo/config.json is valid and keeps guardrail defaults', () => {
  const cfg = parseConfig(JSON.parse(readFileSync(promoPaths().config, 'utf8')));
  expect(cfg.requireApproval).toBe(true);
  expect(cfg.maxCommentsPerDay).toBe(3);
  expect(cfg.minMinutesBetweenPosts).toBe(20);
  expect(cfg.maxLength).toBe(200);
  expect(cfg.ownChannelId).toBe('UCDYuYD2jEMrWHX7BQssVc0w');
});
```

- [ ] **Step 2: Run tests to verify they fail** — `npx vitest run src/promo/paths.test.ts src/promo/config.test.ts` → FAIL (module not found).

- [ ] **Step 3: Implement `src/promo/paths.ts`, `src/promo/config.ts`, `content/promo/config.json`, and append `.secrets/` to `.gitignore`.**

`content/promo/config.json`:

```json
{
  "humanId": "owner",
  "ownChannelId": "UCDYuYD2jEMrWHX7BQssVc0w",
  "queries": ["gym humor deutsch", "bodybuilding humor", "gymtok deutsch", "fitness meme deutsch", "bibel parody", "kreatin meme"],
  "lookbackDays": 14,
  "minViews": 1000,
  "blocklistChannels": [],
  "blocklistVideos": [],
  "maxCommentsPerDay": 3,
  "minMinutesBetweenPosts": 20,
  "requireApproval": true,
  "bannedPhrases": ["mein kanal", "meinen kanal", "abonnier", "pumper papst", "predigt 0", "schau vorbei"],
  "maxLength": 200
}
```

- [ ] **Step 4: Run tests and typecheck** — `npx vitest run src/promo/paths.test.ts src/promo/config.test.ts && npx tsc --noEmit` → PASS, no type errors.

- [ ] **Step 5: Commit** — `git add src/promo/paths.ts src/promo/paths.test.ts src/promo/config.ts src/promo/config.test.ts content/promo/config.json .gitignore && git commit -m "feat(promo): paths and config"`.

---

### Task 2: OKF v0.3 wiki validator + CLI

**Files:**
- Create: `src/promo/wiki.ts`, `src/promo/wiki.test.ts`
- Create: `src/cli/promo-wiki-check.ts`
- Modify: `package.json` (add `"promo:wiki-check": "tsx src/cli/promo-wiki-check.ts"` and dependency `yaml` via `npm install yaml`)

**Interfaces:**
- Consumes: `promoPaths()` from Task 1.
- Produces:
  - `type TrustTier = 'human-reviewed' | 'machine-confirmed' | 'unverified'`
  - `interface ConceptInfo { id: string; file: string; type: string; status: string; trust: TrustTier }`
  - `interface WikiReport { violations: string[]; warnings: string[]; concepts: ConceptInfo[] }`
  - `validateWiki(dir: string, now?: Date): WikiReport` — `concepts` is sorted by `id` (`id` = path relative to `dir`, forward slashes, `.md` stripped).
  - `deriveTrust(generatedAt: string | undefined, verified: Array<{ by: string; at: string }>): TrustTier`

**Validation rules (each violation is a string containing the relative file path):**
- Root `index.md` must exist and have YAML frontmatter mapping with string `okf_version === "0.3"`.
- Reserved `index.md`: non-root ones must have no frontmatter block (file not starting with `---`); root one may.
- Reserved `log.md` (any level): must have no frontmatter; every `## ` heading must be `## YYYY-MM-DD`; date headings must be non-increasing (newest first). Empty log is allowed.
- Every other non-dot `.md` file is a concept: must start with a `---` frontmatter block parsing (via `yaml`) to a mapping with non-empty string `type`. Missing/empty `type` or missing frontmatter → violation.
- Frontmatter `generated` (if present) must be a mapping with non-empty string `by` and optional valid timestamp `at`; if `at` is present and invalid → violation.
- `verified` (if present): list or bare mapping of `{ by: string, at: timestamp }`; incomplete entries → warning; invalid `at` → violation.
- `stale_after` present and not a valid timestamp → violation.
- `status` unknown (not `draft|stable|deprecated`) → warning.
- Path-valued fields `resource`, `sources[].resource` (list or bare mapping), `superseded_by`: values with a URI scheme (`/^[A-Za-z][A-Za-z0-9+.-]*:/`, e.g. `repo:episodes/...`) are accepted as-is; `/…` resolves from bundle root; other paths resolve relative to the file's folder; if an in-bundle path escapes the bundle root (normalized starts with `..`) → violation.
- Timestamps: `/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2}))?$/` and `!Number.isNaN(Date.parse(v))`. yaml may yield a `Date`; treat as valid timestamp string from `toISOString()`.
- Trust: keep `verified` entries whose `at >= generated.at` (all entries if no `generated.at`); any `by.startsWith('human:')` → `human-reviewed`; else any → `machine-confirmed`; else `unverified`.
- Skip dot-prefixed files/directories and non-`.md` files.

- [ ] **Step 1: Write failing tests** in `src/promo/wiki.test.ts`:

```ts
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deriveTrust, validateWiki } from './wiki';

function bundle(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'okf-'));
  for (const [rel, body] of Object.entries(files)) {
    const p = join(dir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, body);
  }
  return dir;
}
const ROOT = '---\nokf_version: "0.3"\ntitle: Test\n---\n\n# Test\n\n* [Ton](voice/ton.md) - Ton\n';
const TON = '---\ntype: Humor Rule\ntitle: Ton\ndescription: Trocken\nstatus: draft\ngenerated:\n  by: claude-code/test\n  at: "2026-12-15T10:00:00Z"\nsources:\n  - id: s1\n    resource: repo:episodes/001-x/spoken.md\n---\n\n# Ton\n\nTrocken.\n';

describe('validateWiki', () => {
  it('accepts a valid bundle and reports concepts', () => {
    const r = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': TON }));
    expect(r.violations).toEqual([]);
    expect(r.concepts).toEqual([{ id: 'voice/ton', file: 'voice/ton.md', type: 'Humor Rule', status: 'draft', trust: 'unverified' }]);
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
    const r = validateWiki(bundle({ 'index.md': ROOT, 'voice/index.md': '---\ntype: X\n---\n', 'log.md': '---\ntype: X\n---\n' }));
    expect(r.violations.join('\n')).toMatch(/voice\/index\.md/);
    expect(r.violations.join('\n')).toMatch(/log\.md/);
  });

  it('validates log.md date headings newest first', () => {
    const ok = validateWiki(bundle({ 'index.md': ROOT, 'log.md': '# Log\n\n## 2026-12-15\n\n**Creation** Erstellt.\n\n## 2026-12-14\n\n**Update** Alt.\n' }));
    expect(ok.violations).toEqual([]);
    const bad = validateWiki(bundle({ 'index.md': ROOT, 'log.md': '# Log\n\n## 2026-12-14\n\nA\n\n## 2026-12-15\n\nB\n' }));
    expect(bad.violations.join('\n')).toMatch(/log\.md/);
    const notDate = validateWiki(bundle({ 'index.md': ROOT, 'log.md': '# Log\n\n## Creation\n\nB\n' }));
    expect(notDate.violations.join('\n')).toMatch(/log\.md/);
  });

  it('flags malformed stale_after and warns on unknown status', () => {
    const bad = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': TON.replace('status: draft', 'status: wip\nstale_after: "bald"') }));
    expect(bad.violations.join('\n')).toMatch(/stale_after/);
    const warn = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': TON.replace('status: draft', 'status: wip') }));
    expect(warn.warnings.join('\n')).toMatch(/status/);
  });

  it('flags in-bundle source paths escaping the bundle root; accepts /-paths and schemes', () => {
    const escape = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': TON.replace('repo:episodes/001-x/spoken.md', '../../secret.md') }));
    expect(escape.violations.join('\n')).toMatch(/secret\.md|escape|outside/);
    const slash = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': TON.replace('repo:episodes/001-x/spoken.md', '/voice/ton.md') }));
    expect(slash.violations).toEqual([]);
  });

  it('accepts a bare verified mapping and derives trust', () => {
    const withVerified = TON.replace('status: draft', 'status: stable\nverified:\n  by: human:owner\n  at: "2026-12-15T11:00:00Z"');
    const r = validateWiki(bundle({ 'index.md': ROOT, 'voice/ton.md': withVerified }));
    expect(r.violations).toEqual([]);
    expect(r.concepts[0].trust).toBe('human-reviewed');
    expect(deriveTrust('2026-12-15T10:00:00Z', [{ by: 'human:owner', at: '2026-12-15T11:00:00Z' }])).toBe('human-reviewed');
    expect(deriveTrust('2026-12-15T10:00:00Z', [{ by: 'human:owner', at: '2026-12-15T09:00:00Z' }])).toBe('unverified');
    expect(deriveTrust('2026-12-15T10:00:00Z', [{ by: 'claude-code/check', at: '2026-12-15T11:00:00Z' }])).toBe('machine-confirmed');
    expect(deriveTrust(undefined, [{ by: 'human:owner', at: '2026-12-15T09:00:00Z' }])).toBe('human-reviewed');
  });
});
```

- [ ] **Step 2: Run test to verify it fails** — `npx vitest run src/promo/wiki.test.ts` → FAIL (module not found).

- [ ] **Step 3: Add `yaml` dependency** — `npm install yaml` (updates `package.json`, `package-lock.json`).

- [ ] **Step 4: Implement `src/promo/wiki.ts`** with `validateWiki` and `deriveTrust` per the rules above (split frontmatter by leading `---` lines, parse with `yaml`'s `parse`, walk `readdirSync(dir, { recursive: true })`).

  Implement `src/cli/promo-wiki-check.ts`: no args; `const report = validateWiki(promoPaths().wikiDir)`; write violations to stderr (`- <violation>`) and exit 1 if any; write warnings to stderr (`warning: <w>`); print to stdout `wiki ok: ${report.concepts.length} concepts` then one line per concept `- ${c.id} (${c.type}) [${c.trust}] ${c.status}`.

- [ ] **Step 5: Add the `package.json` script** `"promo:wiki-check": "tsx src/cli/promo-wiki-check.ts"`.

- [ ] **Step 6: Run tests and typecheck** — `npx vitest run src/promo/wiki.test.ts && npx tsc --noEmit` → PASS.

- [ ] **Step 7: Commit** — `git add src/promo/wiki.ts src/promo/wiki.test.ts src/cli/promo-wiki-check.ts package.json package-lock.json && git commit -m "feat(promo): OKF v0.3 wiki validator and check CLI"`.

---

### Task 3: Initial OKF humor wiki bundle in `docs/wiki/`

**Files (all create):**
- `docs/wiki/index.md` (root frontmatter: `okf_version: "0.3"`, `title`, `description`; sections linking each folder's concepts)
- `docs/wiki/log.md` (`# Log`, `## 2026-12-15`, entry `**Creation** …`)
- `docs/wiki/voice/index.md`, `voice/tone.md`, `voice/rhythm.md`, `voice/vocabulary.md`, `voice/comment-format.md` — all `type: Humor Rule`
- `docs/wiki/gags/index.md` and `type: Running Gag`: `wheymen.md`, `keine-pose-nur-hingabe.md`, `iss-rind-viel-rind.md`, `wer-leg-day-skippt.md`, `salat-schrumpft-den-bizeps.md`, `brosianer.md`
- `docs/wiki/characters/index.md` and `type: Character`: `noah.md`, `broses.md`, `die-pumper.md`
- `docs/wiki/episodes/index.md` and `type: Episode`: `001-die-arche-des-bizeps.md`, `002-broses-und-die-kreatinisierung-der-muskeln.md`
- `docs/wiki/rules/index.md` and `type: Comment Rule`: `no-self-promo.md`, `no-repetition.md`, `avoid.md`
- `docs/wiki/decisions/index.md` (body: "Noch keine Entscheidungen." — folder has no concepts yet)
- `src/promo/wiki-bundle.test.ts`

**Interfaces:**
- Consumes: `validateWiki` from Task 2.
- Produces: the real bundle validated by `npm run promo:wiki-check`.

**Content requirements:**
- Every concept has frontmatter: `type`, `title`, `description`, `tags`, `status: draft`, `generated: { by: "claude-code/<model-id>", at: "<current RFC3339 UTC timestamp>" }`, and `sources` entries with `resource: repo:<path>` pointing at real repo files (`repo:episodes/001-die-arche-des-bizeps/spoken.md`, `repo:episodes/002-broses-und-die-kreatinisierung-der-muskeln/spoken.md`, `repo:content/channel/description.txt`, `repo:content/channel/promo-gratis.md`, `repo:content/bible/look.md`, `repo:content/voice.md`).
- Do NOT add `verified` events: the wiki is machine-generated and `status: draft` until the human reviews it in the promo skill gate.
- Concept bodies are German. `voice/*` states concrete rules with real example lines from the two scripts (deadpan preacher tone, short lines, lists, literal Bible phrasing + gym slang, no winking/emoji/internet slang; good comment = 1–2 sentences, ≤ 200 chars, sounds like a line from the Predigt). `gags/*` explains meaning, when to use it, example lines, do/don't. `characters/*` names traits and acceptable references (Noah; Broses; Die Pumper = Pumper, Weightlifting-Girls, Brosianer, Veganer/Spargel, Gott). `episodes/*` summarizes the Predigt, its best lines, and links to related gags/characters (`/gags/wheymen.md` style). `rules/*` encodes: no links, no channel plugs (banned phrases from `content/promo/config.json`), no repeating posted comments or near-duplicates, avoid politics, real-religion insults, other creators, emojis — keep it kind and in German. Cross-link concepts with bundle-absolute markdown links.
- Subfolder `index.md` files have NO frontmatter and list entries as `* [Title](relative-file.md) - description`. Root `index.md` has only bundle frontmatter.

**Test `src/promo/wiki-bundle.test.ts`:**

```ts
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { validateWiki } from './wiki';

const dir = 'docs/wiki';
const expected = [
  'voice/tone', 'voice/rhythm', 'voice/vocabulary', 'voice/comment-format',
  'gags/wheymen', 'gags/keine-pose-nur-hingabe', 'gags/iss-rind-viel-rind',
  'gags/wer-leg-day-skippt', 'gags/salat-schrumpft-den-bizeps', 'gags/brosianer',
  'characters/noah', 'characters/broses', 'characters/die-pumper',
  'episodes/001-die-arche-des-bizeps', 'episodes/002-broses-und-die-kreatinisierung-der-muskeln',
  'rules/no-self-promo', 'rules/no-repetition', 'rules/avoid',
];

it('docs/wiki is a conformant OKF v0.3 bundle with the expected concepts', () => {
  const report = validateWiki(dir);
  expect(report.violations).toEqual([]);
  expect(report.warnings).toEqual([]);
  const ids = report.concepts.map((c) => c.id);
  for (const id of expected) expect(ids).toContain(id);
  for (const id of expected) expect(existsSync(join(dir, `${id}.md`))).toBe(true);
  expect(report.concepts.every((c) => c.trust === 'unverified' && c.status === 'draft')).toBe(true);
});
```

- [ ] **Step 1: Write the test above.**
- [ ] **Step 2: Run it to verify it fails** — `npx vitest run src/promo/wiki-bundle.test.ts` → FAIL.
- [ ] **Step 3: Read the script/source files listed above and author every wiki file** per content requirements.
- [ ] **Step 4: Run** `npx vitest run src/promo/wiki-bundle.test.ts && npm run promo:wiki-check` → test PASS; CLI prints `wiki ok: 18 concepts` and the trust list with `unverified`.
- [ ] **Step 5: Commit** — `git add docs/wiki src/promo/wiki-bundle.test.ts && git commit -m "feat(promo): initial Pumper Papst OKF humor wiki"`.

---

### Task 4: Video URL helper and approval queue

**Files:**
- Create: `src/promo/video-url.ts`, `src/promo/video-url.test.ts`
- Create: `src/promo/queue.ts`, `src/promo/queue.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `extractVideoId(url: string): string | null` — handles `youtube.com/shorts/<id>`, `youtube.com/watch?v=<id>` (with extra params), `youtu.be/<id>`; IDs match `[A-Za-z0-9_-]{11}`.
  - `type Verdict = { kind: 'pending' } | { kind: 'approve' } | { kind: 'edit'; text: string } | { kind: 'reject'; reason: string }`
  - `interface QueueEntry { id: string; targetUrl: string; videoId: string; title: string; text: string; verdict: Verdict; status: 'pending' | 'posted' | 'recorded'; commentId?: string }`
  - `parseVerdict(raw: string): Verdict` — trimmed; `''`/`'pending'` → pending; `'approve'` → approve; `edit: <text>` (non-empty) → edit; `reject: <reason>` (non-empty) → reject; anything else throws `Error('invalid verdict: <raw>')`.
  - `parseQueue(md: string): QueueEntry[]` — blocks start with `## <id>`; fields `- target:`, `- title:`, `- text:`, `- verdict:`, `- status:` (one per line, first colon separates key/value). `status` values: `pending`, `recorded`, `posted: <commentId>`. Missing field, bad target URL, bad verdict, duplicate id, or unparseable status throws an `Error` whose message contains the entry id and the problem (e.g. `queue entry c-1: missing field "text"`). Blank/heading-only input returns `[]`.
  - `formatVerdict(v: Verdict): string` — inverse of `parseVerdict` (`''`, `'approve'`, `'edit: …'`, `'reject: …'`).
  - `renderQueue(entries: QueueEntry[]): string` — canonical markdown starting with `# Promo Queue\n`; block format:

```markdown
## c-2026-12-15-01
- target: https://www.youtube.com/shorts/XXXXXXXXXXX
- title: Video title
- text: Wer Leg Day skippt, wird von Gott geskippt.
- verdict: approve
- status: pending
```

  `parseQueue(renderQueue(entries))` deep-equals `entries`.

- [ ] **Step 1: Write failing tests** — `video-url.test.ts`: each URL form parses to the 11-char id; non-YouTube URL → `null`; `queue.test.ts`: parses a pending entry; parses `approve`, `edit: …`, `reject: …`; blank queue → `[]`; round-trip render/parse deep-equals; throws naming id on missing `text`, invalid verdict, bad target URL, bad status, duplicate id; preserves human-edited free text (umlauts, quotes, colons in text).
- [ ] **Step 2: Run to verify fail** — `npx vitest run src/promo/video-url.test.ts src/promo/queue.test.ts` → FAIL.
- [ ] **Step 3: Implement `video-url.ts` and `queue.ts`** with the exact formats/signatures above.
- [ ] **Step 4: Run** `npx vitest run src/promo/video-url.test.ts src/promo/queue.test.ts && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `git add src/promo/video-url.ts src/promo/video-url.test.ts src/promo/queue.ts src/promo/queue.test.ts && git commit -m "feat(promo): video URL parser and approval queue"`.

---

### Task 5: History log and guardrails

**Files:**
- Create: `src/promo/history.ts`, `src/promo/history.test.ts`
- Create: `src/promo/guardrails.ts`, `src/promo/guardrails.test.ts`

**Interfaces:**
- Consumes: `PromoConfig` (Task 1), `QueueEntry` (Task 4).
- Produces:
  - `interface DecisionRecord { kind: 'decision'; at: string; entryId: string; videoId: string; verdict: 'approve' | 'edit' | 'reject'; proposedText: string; finalText?: string; reason?: string; commentId?: string }`
  - `interface StatsRecord { kind: 'stats'; at: string; commentId: string; likeCount: number; replyCount: number }`
  - `type HistoryRecord = DecisionRecord | StatsRecord`
  - `readHistory(path: string): HistoryRecord[]` (missing file → `[]`; malformed JSON line throws `Error('history line <n>: …')`)
  - `appendHistory(path: string, records: HistoryRecord[]): void` (JSONL, one record per line, appends; no write for empty array)
  - `postedDecisions(records: HistoryRecord[]): DecisionRecord[]` (decision records with a `commentId`)
  - `normalizeText(text: string): string` (lowercase, replace non-letter/digit runs with single space, trim)
  - `tokenSimilarity(a: string, b: string): number` (word-token Jaccard over normalized texts; `0` if either empty; identical → `1`)
  - `commentTextFor(entry: QueueEntry): string | null` (`approve` → `entry.text`, `edit` → verdict text, `pending`/`reject` → `null`)
  - `checkCommentGuards(text: string, ctx: { config: PromoConfig; history: HistoryRecord[] }): string[]` — violations: `empty comment`; `comment too long (<n> > <max>)`; `contains URL` (regex `/https?:\/\/|\bwww\./i`); `banned phrase "<phrase>"` (case-insensitive substring); `duplicate of <entryId>` when normalized text equals or `tokenSimilarity >= 0.7` against a posted decision's `finalText`.
  - `checkRateGuards(history: HistoryRecord[], config: PromoConfig, now: Date): string[]` — violations against posting ONE comment now: `requireApproval must be true` if `!config.requireApproval`; `daily cap reached (<n>/<max>)` when posted decisions with `at.slice(0,10) === now.toISOString().slice(0,10)` reach `maxCommentsPerDay`; `spacing: wait until <ISO>` when latest posted `at` is less than `minMinutesBetweenPosts` minutes before `now`.

- [ ] **Step 1: Write failing tests** — history: missing file → `[]`; append then read round-trip; malformed line error includes line number; `postedDecisions` filters; `normalizeText` strips umlaut-preserving punctuation; `tokenSimilarity('Wer Leg Day skippt','Wer leg day skippt!') === 1`, disjoint → 0. Guardrails: banned phrase case-insensitive; URL caught; over `maxLength`; duplicate exact/near-duplicate vs posted decision blocked; pending/edited text resolution; rate guards for cap 3, spacing under/over 20 min, `requireApproval: false`.
- [ ] **Step 2: Run to verify fail** — `npx vitest run src/promo/history.test.ts src/promo/guardrails.test.ts` → FAIL.
- [ ] **Step 3: Implement `history.ts` and `guardrails.ts`** per signatures.
- [ ] **Step 4: Run** `npx vitest run src/promo/history.test.ts src/promo/guardrails.test.ts && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `git add src/promo/history.ts src/promo/history.test.ts src/promo/guardrails.ts src/promo/guardrails.test.ts && git commit -m "feat(promo): history log and comment guardrails"`.

---

### Task 6: YouTube Data API client

**Files:**
- Create: `src/promo/youtube.ts`, `src/promo/youtube.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `type FetchLike = (input: string, init?: RequestInit) => Promise<Response>`
  - `interface VideoDetails { videoId: string; title: string; description: string; channelId: string; channelTitle: string; publishedAt: string; viewCount: number; commentCount: number }`
  - `interface TopComment { author: string; text: string; likeCount: number }`
  - `interface YouTubeClient { searchVideoIds(token: string, params: { query: string; publishedAfter: string; maxResults: number }): Promise<string[]>; getVideos(token: string, ids: string[]): Promise<VideoDetails[]>; getTopComments(token: string, videoId: string): Promise<{ disabled: boolean; comments: TopComment[] }>; insertComment(token: string, videoId: string, text: string): Promise<string>; getCommentStats(token: string, commentId: string): Promise<{ likeCount: number; replyCount: number }> }`
  - `createYouTubeClient(fetchImpl?: FetchLike): YouTubeClient` (default `fetch`)

**API details (base `https://www.googleapis.com/youtube/v3`):**
- Every request sends header `Authorization: Bearer <token>`.
- `searchVideoIds`: `GET /search?part=snippet&type=video&videoDuration=short&q=<query>&publishedAfter=<publishedAfter>&relevanceLanguage=de&regionCode=DE&maxResults=<n>`, returns `items[].id.videoId` filtered to strings.
- `getVideos`: `GET /videos?part=snippet,statistics&id=<ids joined by comma>` in chunks of 50; maps `viewCount`/`commentCount` with `Number(... ?? 0)`.
- `getTopComments`: `GET /commentThreads?part=snippet&videoId=<id>&order=relevance&maxResults=10&textFormat=plainText`; a 403 whose error JSON has `errors[].reason === 'commentsDisabled'` returns `{ disabled: true, comments: [] }`; maps `snippet.topLevelComment.snippet.authorDisplayName`, `textDisplay`, `likeCount`.
- `insertComment`: `POST /commentThreads?part=snippet` with JSON body `{ snippet: { videoId, topLevelComment: { snippet: { textOriginal: text } } } }`; returns response `id`.
- `getCommentStats`: `GET /comments?part=snippet&id=<commentId>&textFormat=plainText` → `items[0].snippet.likeCount ?? 0`; then `GET /comments?part=snippet&parentId=<commentId>&maxResults=100&textFormat=plainText` → `pageInfo.totalResults` (fallback `items.length`).
- Any other non-OK response: throw `Error('YouTube API <status>: <error.message>')`.

- [ ] **Step 1: Write failing tests** in `src/promo/youtube.test.ts` using a recording stub `FetchLike` returning `new Response(JSON.stringify(body), { status })`: search URL contains `q=gym+humor`, `videoDuration=short`, `relevanceLanguage=de`, `publishedAfter=`, `Authorization: Bearer tok`; `getVideos` maps stats and chunks >50 ids into two requests; `insertComment` uses POST with the exact body and returns id; `getTopComments` maps comments; 403 `commentsDisabled` returns `{ disabled: true, comments: [] }`; `getCommentStats` returns likes and reply count; 400 error rejects with `YouTube API 400: …`.
- [ ] **Step 2: Run to verify fail** — `npx vitest run src/promo/youtube.test.ts` → FAIL.
- [ ] **Step 3: Implement `src/promo/youtube.ts`.**
- [ ] **Step 4: Run** `npx vitest run src/promo/youtube.test.ts && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `git add src/promo/youtube.ts src/promo/youtube.test.ts && git commit -m "feat(promo): YouTube Data API client"`.

---

### Task 7: OAuth loopback auth and `promo:auth` CLI

**Files:**
- Create: `src/promo/auth.ts`, `src/promo/auth.test.ts`
- Create: `src/cli/promo-auth.ts`
- Modify: `package.json` (add `"promo:auth": "tsx src/cli/promo-auth.ts"`)

**Interfaces:**
- Consumes: `promoPaths()` (Task 1), `FetchLike` (Task 6).
- Produces:
  - `interface OAuthClient { clientId: string; clientSecret: string }`
  - `interface TokenStore extends OAuthClient { refreshToken: string; accessToken: string; accessTokenExpiresAt: string; scope: string }`
  - `readClientFile(path: string): OAuthClient` — parses Google desktop client JSON (`{ installed: { client_id, client_secret } }`); missing file or shape throws a clear error mentioning the path.
  - `buildAuthUrl(client: OAuthClient, redirectUri: string, state: string): string` — `https://accounts.google.com/o/oauth2/v2/auth` with `client_id`, `redirect_uri`, `response_type=code`, `scope=https://www.googleapis.com/auth/youtube.force-ssl`, `access_type=offline`, `prompt=consent`, `state`.
  - `exchangeCode(client, code, redirectUri, fetchImpl?, now?): Promise<TokenStore>` — POST `https://oauth2.googleapis.com/token`, form body `grant_type=authorization_code&code&client_id&client_secret&redirect_uri`; maps `access_token`, `refresh_token`, `expires_in` (expiry = now + `expires_in` seconds), `scope`.
  - `refreshAccessToken(store, fetchImpl?, now?): Promise<TokenStore>` — POST same endpoint form `grant_type=refresh_token&refresh_token&client_id&client_secret`; keeps existing `refreshToken` if response omits it; updates token + expiry. Non-OK response → `Error('YouTube auth refresh failed: <status> <body text>')`.
  - `getAccessToken(store, fetchImpl?, now?): Promise<string>` — returns cached `accessToken` if `Date.parse(accessTokenExpiresAt) - 60_000 > now.getTime()`, else refreshes via `refreshAccessToken` and returns the new token.
  - `saveTokenStore(path: string, store: TokenStore): void` (creates parent dir, pretty JSON), `loadTokenStore(path: string): TokenStore` (clear error if missing).
  - `ensureToken(path: string, fetchImpl?, now?): Promise<string>` — loads store, gets access token, saves the updated store back, returns token; missing token file error tells the user to run `npm run promo:auth`.

- [ ] **Step 1: Write failing tests** in `src/promo/auth.test.ts`: `readClientFile` parses `installed` JSON and throws on missing path; `buildAuthUrl` contains scope/access_type/prompt/state/redirect_uri; `exchangeCode` sends the form body and computes expiry from injected `now`; `refreshAccessToken` sends refresh grant and succeeds with stub response; non-OK throws `YouTube auth refresh failed`; `getAccessToken` returns cached token without calling fetch when unexpired and refreshes when expired; `ensureToken` persists the refreshed store and returns the new token; `ensureToken` with missing file throws mentioning `promo:auth`.
- [ ] **Step 2: Run to verify fail** — `npx vitest run src/promo/auth.test.ts` → FAIL.
- [ ] **Step 3: Implement `src/promo/auth.ts` and `src/cli/promo-auth.ts`.** CLI: read client from `promoPaths().clientFile`; if missing, print the setup steps (Google Cloud Console → enable "YouTube Data API v3" → create OAuth client ID of type "Desktop app" → download JSON to `.secrets/youtube-client.json`; add your Google account as test user on the OAuth consent screen if it is in Testing) and exit 1. Otherwise start `node:http` server on `127.0.0.1` port 0 with callback path `/oauth2/callback`, build redirectUri `http://127.0.0.1:<port>/oauth2/callback`, print the auth URL, wait for a request whose `state` matches, respond with a short German HTML success page, exchange the code, call `GET https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true` with the bearer token, print `authorized: <title> (<id>)`, save token store to `promoPaths().tokenFile`, close the server. Errors → stderr + exit 1.
- [ ] **Step 4: Register `"promo:auth"` in `package.json`; run** `npx vitest run src/promo/auth.test.ts && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `git add src/promo/auth.ts src/promo/auth.test.ts src/cli/promo-auth.ts package.json && git commit -m "feat(promo): YouTube OAuth loopback auth"`.

---

### Task 8: Target discovery and context CLIs

**Files:**
- Create: `src/promo/find.ts`, `src/promo/find.test.ts`
- Create: `src/cli/promo-find.ts`, `src/cli/promo-context.ts`
- Modify: `package.json` (add `"promo:find": "tsx src/cli/promo-find.ts"`, `"promo:context": "tsx src/cli/promo-context.ts"`)

**Interfaces:**
- Consumes: `PromoConfig`/`loadConfig` (Task 1), `promoPaths` (Task 1), `QueueEntry`/`parseQueue`/`extractVideoId` (Task 4), `YouTubeClient`/`VideoDetails`/`createYouTubeClient` (Task 6), `ensureToken` (Task 7).
- Produces:
  - `interface TargetCandidate { videoId: string; url: string; title: string; channelId: string; channelTitle: string; publishedAt: string; viewCount: number; commentCount: number; description: string; query: string }`
  - `filterCandidates(videos: Array<VideoDetails & { query: string }>, opts: { config: PromoConfig; now: Date; excludeVideoIds: Set<string> }): TargetCandidate[]` — drops `config.ownChannelId`, `blocklistChannels`, `blocklistVideos`, `excludeVideoIds`, `viewCount < config.minViews`, and videos with `publishedAt` older than `now - lookbackDays` days; maps to candidates with `url: https://www.youtube.com/shorts/<videoId>`; sorts by `viewCount` descending.
  - `findTargets(client: Pick<YouTubeClient, 'searchVideoIds' | 'getVideos'>, config: PromoConfig, token: string, now: Date, excludeVideoIds: Set<string>): Promise<TargetCandidate[]>` — for each query calls `searchVideoIds` with `publishedAfter = new Date(now - lookbackDays days).toISOString()` and `maxResults: 25`; de-dupes video IDs keeping the first query; returns `[]` if no IDs; enriches with `getVideos`; filters.

- [ ] **Step 1: Write failing tests** in `src/promo/find.test.ts`: each filter rule drops the right video; candidate URL is the Shorts URL; sorting by views; `findTargets` with a stub client records queries/publishedAfter and de-dupes repeated video IDs across queries (first query wins).
- [ ] **Step 2: Run to verify fail** — `npx vitest run src/promo/find.test.ts` → FAIL.
- [ ] **Step 3: Implement `src/promo/find.ts`.**
- [ ] **Step 4: Implement CLIs.** `promo-find.ts`: `loadConfig()`, `ensureToken(promoPaths().tokenFile)`, `createYouTubeClient()`, build exclude set from existing `targets.json` (`videoId`s if the file exists) and `queue.md` (`parseQueue` videoIds if file exists, skip missing/empty), call `findTargets`, write `promoPaths().targets` pretty JSON (create `content/promo/`), print a table `views | channel | title | url`; `no new targets` when empty. `promo-context.ts`: argument is a YouTube URL or 11-char id (`extractVideoId` or raw id), print usage and exit 1 if missing/invalid; `ensureToken`; `getVideos([id])` then `getTopComments`; print title, channel, views, description, then top comments as `- [<likeCount>] <author>: <text>` or `comments disabled`.
- [ ] **Step 5: Register both scripts; run** `npx vitest run src/promo/find.test.ts && npx tsc --noEmit` → PASS.
- [ ] **Step 6: Commit** — `git add src/promo/find.ts src/promo/find.test.ts src/cli/promo-find.ts src/cli/promo-context.ts package.json && git commit -m "feat(promo): target discovery and context CLIs"`.

---

### Task 9: Posting workflow and `promo:post` CLI

**Files:**
- Create: `src/promo/post.ts`, `src/promo/post.test.ts`
- Create: `src/cli/promo-post.ts`
- Modify: `package.json` (add `"promo:post": "tsx src/cli/promo-post.ts"`)

**Interfaces:**
- Consumes: `PromoConfig` (Task 1), `QueueEntry`/`parseQueue`/`renderQueue` (Task 4), `HistoryRecord`/`DecisionRecord`/`readHistory`/`appendHistory`/`postedDecisions`/`commentTextFor`/`checkCommentGuards`/`checkRateGuards` (Task 5), `createYouTubeClient` (Task 6), `ensureToken` (Task 7), `promoPaths` (Task 1).
- Produces:
  - `interface QueuePreview { toPost: Array<{ entryId: string; videoId: string; text: string; verdict: 'approve' | 'edit' }>; rejected: string[]; blocked: Array<{ entryId: string; reasons: string[] }>; deferredByRate: string[]; pending: number }`
  - `previewQueue(entries: QueueEntry[], history: HistoryRecord[], config: PromoConfig, now: Date): QueuePreview`
  - `processQueue(opts: { entries: QueueEntry[]; history: HistoryRecord[]; config: PromoConfig; now: Date; postComment: (videoId: string, text: string) => Promise<string>; checkTarget?: (videoId: string) => Promise<string[]> }): Promise<{ report: QueuePreview; entries: QueueEntry[]; records: DecisionRecord[]; posted: Array<{ entryId: string; commentId: string; text: string }> }>`

**Behaviour:**
- Only entries with `status === 'pending'` are considered. `pending` verdict entries are counted in `pending` and untouched. Rejects are listed in `rejected` (recorded regardless of rate guards).
- Approve/edit candidates are checked in queue order with `checkCommentGuards`; violations → `blocked` (entry stays `status: pending` so it can be fixed and re-run).
- Among unblocked candidates, at most ONE per run is allowed: check `checkRateGuards(history, config, now)` once; if violations, all unblocked candidates go to `deferredByRate`; otherwise the first unblocked candidate goes to `toPost` and the rest go to `deferredByRate`. All deferred entries stay `status: pending`.
- `processQueue` copies entries; for each rejected entry sets `status: 'recorded'` and pushes `{ kind: 'decision', at: now.toISOString(), entryId, videoId, verdict: 'reject', proposedText: entry.text, reason }`; for the `toPost` item, if `checkTarget` is given, awaits `checkTarget(videoId)` first — non-empty reasons move the entry to `report.blocked` (entry stays `status: 'pending'`, `postComment` not called, no record); otherwise calls `postComment(videoId, text)` → `commentId`, sets `status: 'posted'`, `commentId`, and pushes `{ kind: 'decision', at, entryId, videoId, verdict, proposedText: entry.text, finalText: text, commentId }`. Returns new entries, new records, posted list. Never mutates inputs.
- CLI `promo-post.ts`: dry-run unless `--send`. Load config, queue (if queue file missing → error exit 1), history (missing → `[]`). Dry-run: `previewQueue`, print `would post: <entryId> <url> — <text>`, `reject: <entryId>`, `BLOCKED <entryId>: <reasons>`, `deferred (rate/one-per-run): <ids>`, `pending: <n>`, write nothing. With `--send`: `ensureToken`, `createYouTubeClient`, `processQueue` with `postComment: (v, t) => client.insertComment(token, v, t)` and `checkTarget`: `getVideos(token, [videoId])` → `[]` if not found, else reasons `target is own channel` when `channelId === config.ownChannelId` and `comments disabled on target` when `getTopComments(token, videoId).disabled`; then write `renderQueue(result.entries)` to the queue path and `appendHistory(historyPath, result.records)`; print posted comment ids/urls (`https://www.youtube.com/shorts/<videoId>` and comment id), rejected, blocked, deferred, pending. Exit 1 if `blocked.length > 0` or on thrown error; exit 0 otherwise.

- [ ] **Step 1: Write failing tests** in `src/promo/post.test.ts` using a helper `baseConfig` (same shape as Task 1) and sample `QueueEntry` factories:
  - preview: mix of pending/approve/edit/reject → edited text used in `toPost`, reject listed, pending counted.
  - preview: two approved → first in `toPost`, second in `deferredByRate`.
  - preview: banned phrase / URL / over-length / duplicate-of-history → in `blocked` with reasons, postComment never called, entry stays `pending`.
  - preview: daily cap (3 posted today) and 5-min-ago last post → candidate in `deferredByRate`; 25-min-ago last post → in `toPost`.
  - processQueue: posts once via stub returning `'c1'`, approved entry becomes `posted`/`commentId: 'c1'`, reject becomes `recorded`, pending untouched, records carry `finalText`, `commentId`, `reason`.
  - processQueue run twice with returned entries + appended history → second `posted` is empty and postComment is not called again.
  - processQueue blocked → postComment not called, entries unchanged, no records for that entry.
  - processQueue with `checkTarget` returning `['comments disabled on target']` → entry listed in `report.blocked`, stays `pending`, postComment not called; `checkTarget` returning `[]` proceeds to post.
- [ ] **Step 2: Run to verify fail** — `npx vitest run src/promo/post.test.ts` → FAIL.
- [ ] **Step 3: Implement `src/promo/post.ts` and `src/cli/promo-post.ts`.**
- [ ] **Step 4: Register script; run** `npx vitest run src/promo/post.test.ts && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `git add src/promo/post.ts src/promo/post.test.ts src/cli/promo-post.ts package.json && git commit -m "feat(promo): approval queue posting workflow"`.

---

### Task 10: Posted-comment stats

**Files:**
- Create: `src/promo/stats.ts`, `src/promo/stats.test.ts`
- Create: `src/cli/promo-stats.ts`
- Modify: `package.json` (add `"promo:stats": "tsx src/cli/promo-stats.ts"`)

**Interfaces:**
- Consumes: `HistoryRecord`/`postedDecisions`/`appendHistory`/`readHistory`/`StatsRecord` (Task 5), `YouTubeClient` (Task 6), `ensureToken` (Task 7), `promoPaths` (Task 1).
- Produces:
  - `collectStats(history: HistoryRecord[], client: Pick<YouTubeClient, 'getCommentStats'>, token: string, now: Date): Promise<StatsRecord[]>` — one stats record per distinct `commentId` among posted decisions, in first-seen order, `at: now.toISOString()`; never touches existing concepts.

- [ ] **Step 1: Write failing test** in `src/promo/stats.test.ts`: distinct commentIds, stub returns likes/replies, records have `kind: 'stats'` and `at`; no posted decisions → `[]`.
- [ ] **Step 2: Run to verify fail** — `npx vitest run src/promo/stats.test.ts` → FAIL.
- [ ] **Step 3: Implement `src/promo/stats.ts` and `src/cli/promo-stats.ts`** (load history, `ensureToken`, `createYouTubeClient`, `collectStats`, `appendHistory`, print `commentId | likes | replies`; errors → stderr + exit 1).
- [ ] **Step 4: Register script; run** `npx vitest run src/promo/stats.test.ts && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `git add src/promo/stats.ts src/promo/stats.test.ts src/cli/promo-stats.ts package.json && git commit -m "feat(promo): posted comment stats"`.

---

### Task 11: Promo skill and full verification

**Files:**
- Create: `.claude/skills/pumper-papst-promo/SKILL.md`

**Interfaces:**
- Consumes: every CLI and the `docs/wiki` bundle.
- Produces: the agent workflow documented for future sessions.

**SKILL.md requirements:**
- Frontmatter: `name: pumper-papst-promo`, `description` mentioning promotion comments, OKF humor wiki, find/draft/review/post/learn.
- Hard gates: never run `promo:post --send` unless the queue has human verdicts (`approve`/`edit:`); never write `verified` events on the human's behalf without an explicit ok in the session; never invent human reasons; never edit files outside the workflow; never post replying to comments or on own channel; run `npm run promo:wiki-check` after any wiki edit.
- Workflow sections with exact commands:
  1. **Wiki build/update & learn**: read `episodes/*/script.md` + `spoken.md`, `content/channel/*.md`, `content/bible/look.md`, `content/voice.md`, `content/promo/history.jsonl`; patch concepts under `docs/wiki/` selectively — read each concept first and preserve human hand-edits; update `status: draft`, `generated.by: claude-code/<current-model>`, `generated.at` to now when the agent changes a concept; add/update `decisions/<date>-batch-<nn>.md` (`type: Decision Log`) from verdicts/reasons/stats; update folder `index.md` files; append a `docs/wiki/log.md` entry (newest-first ISO date headings); run `promo:wiki-check`; show the human a short German diff summary and wait for an explicit ok before writing `verified: [{ by: "human:<humanId>", at: <now> }]` + `status: stable` on the confirmed concepts.
  2. **Find & draft**: `npm run promo:find`; pick the 3–5 best-fitting targets (read `promo:context -- <url>` for title/description/top comments; skip if comments disabled or topic unrelated); read `docs/wiki/rules/` + `voice/` + `gags/`; write 1–2 German candidates per target (≤ 200 chars, 1–2 sentences, no links/self-promo, no near-duplicates of history) into `content/promo/queue.md` with ids `c-<YYYY-MM-DD>-<nn>` (append to existing queue; never overwrite pending entries); do not set verdicts.
  3. **Human review**: explain the queue file; human edits `- verdict:` to `approve`, `edit: <text>`, or `reject: <reason>`; a verdict is the posting authorization.
  4. **Post**: `npm run promo:post` (dry-run) → show output; if approved entries exist and the human wants to post, `npm run promo:post -- --send`; report comment ids and target links; mention deferred-by-rate entries wait for a later run.
  5. **Stats**: `npm run promo:stats` after posting; feed results into the next learn step.
- Include the queue block example and the OKF concept frontmatter template from the spec.
- Mention that human-supplied target URLs may be added manually to the queue via `promo:context` + a new entry.
- Also note first-run setup: `npm install`, `npm run promo:auth` (human action in browser), then `promo:find`.

- [ ] **Step 1: Write `.claude/skills/pumper-papst-promo/SKILL.md`.**
- [ ] **Step 2: Full verification** — run `npm test` (all tests pass), `npx tsc --noEmit` (clean), `npm run promo:wiki-check` (prints `wiki ok: 18 concepts`, exit 0), `npm run promo:post` (with no queue file: fails cleanly telling the user the queue is missing; with a hand-checked sample queue in dry-run if desired — do not leave test data in `content/promo/`).
- [ ] **Step 3: Commit** — `git add .claude/skills/pumper-papst-promo/SKILL.md && git commit -m "feat(promo): pumper-papst-promo agent skill"`.

---

## Self-review notes

- Spec coverage: OKF bundle layout/trust (`Task 2`, `Task 3`), wiki↔decisions loop and conversational acceptance (`Task 11` skill + `Task 3` draft/unverified state), `promo:auth/find/context/post/stats/wiki-check` (`Tasks 2,7,8,9,10`), queue format (`Task 4`), guardrails and caps (`Tasks 5,9`), config/state paths and secrets gitignore (`Task 1`), tests (`every task`), reviewer-settled calls (queue verdict authorization, all verdicts recorded, stats write only to history, license omitted, one post per run) encoded above.
- Unresolved builder-owned details from the spec (queries, thresholds, similarity metric, CLI flags, initial wiki text, model-id capture) are fixed in the tasks or left to the implementer explicitly (exact German wiki prose).
