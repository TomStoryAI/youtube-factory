# Public Showcase Core — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the monorepo public-ready: sanitize personal/third-party data, move to npm workspaces with `apps/dashboard/`, fix the code-review findings, add CI/tooling/license, write architecture + non-functional docs, and include the paused Deep Build Lab channel.

**Architecture:** Root npm workspaces (`apps/*`, `packages/*`, `channels/pumper-papst`, `channels/wissens-walter`, `channels/deepbuildlab`); the dashboard becomes its own app (`apps/dashboard`) with html/css/js split and a strict CSP; `packages/factory` stays the shared library; channels keep their own code for now (dedup is Plan 2).

**Tech Stack:** Node 22, npm workspaces, TypeScript ESM, tsx, vitest, Remotion, Biome, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-21-public-showcase-design.md`

## Global Constraints

- Windows 11 + Git Bash; Node 22.16, npm 10.9.
- Never commit `.secrets/`, `.chrome-profiles/`, `.cache/`, `build/`, `node_modules/`, real ledgers, raw media, target snapshots.
- Every commit must leave `npm run check` (typecheck, lint once added, test, wiki:check) green.
- `owner` is allowed only in commit author metadata and GitHub-owner mentions; scrub it everywhere else.
- No tokens, PII or third-party personal data in code, HTML, JSON, logs, tests fixtures (use `owner`, `owner@example.com`, `@example.invalid`).
- Local-only files removed from git stay on disk and are gitignored; back them up first under `archive/local-only-backup/`.
- `channels/pysio/.../work/art/blender-scene-spike/` stays untracked/gitignored.

## Review Focus

- A request with `Host: evil.example` or foreign `Origin` must get 403 on GET and POST (`/`, `/api/channels`, `/api/stats`, `/api/comments/*`).
- `/oauth2/callback?error=<script>alert(1)</script>&state=wrong` must never render the script and must reject wrong/missing state.
- Token-shaped errors (`ya29.…`, `EAA…`, `GOCSPX-…`, `1//…`, `Bearer …`, `access_token=…`) must never appear in HTTP error bodies.
- Concurrent `/api/stats?refresh=1` calls for one channel must trigger exactly one `collect()`.
- `git status` after all tasks must not show local-only data as untracked-to-commit; `git grep` for PII patterns returns only allowlisted author/owner mentions.

---

### Task 1: Safety backup and baseline

**Files:**
- Create: `archive/local-only-backup/` (gitignored, local only)

**Interfaces:**
- Produces: backup copies usable to restore any local-only file if a later step deletes it from disk.

- [ ] **Step 1: Record baseline**

Run: `npm run check` at repo root. Expected: typecheck ok; tests 23+46+29 files passed (packages/factory, pumper-papst, wissens-walter); plus `cd channels/deepbuildlab && npx tsc --noEmit && npx vitest run` (31 files / 105 tests) and `npm run wiki:check` ok. Record counts in the final report.

- [ ] **Step 2: Back up local-only files**

Copy (preserving paths) into `archive/local-only-backup/`:
- `channels/pumper-papst/content/promo/targets.json`
- every `channels/*/content/{comments,promo,instagram,tiktok}/{history.jsonl,suggestions.json,cost.jsonl}`
- `channels/pumper-papst/content/bible/references/`
- `channels/pysio/episodes/001-*/work/art/lookdev/raw/`, `work/prototypes/`, `work/references/`
- `channels/deepbuildlab/episodes/*/work/audio/**/*.mp3` (if any)

Verify: `archive/` is in root `.gitignore` and `git status --short` does not list `archive/`.

---

### Task 2: Sanitize working tree (PII, third-party data, assets, deepbuildlab)

**Files:**
- Modify: `channels/wissens-walter/channel.json`, `channels/deepbuildlab/channel.json`, `channels/pumper-papst/content/promo/config.json`, `channels/pumper-papst/src/promo/*.test.ts` (fixtures), `channels/deepbuildlab/src/wiki/validate.test.ts`, `channels/deepbuildlab/tools/channel/config.test.mjs`, `channels/pumper-papst/tools/prepare-episode-images.mjs`, `channels/wissens-walter/tools/prepare-episode-images.mjs`, `wiki/channel-automation.md`, `wiki/sound-design.md`, `channels/pumper-papst/docs/wiki/log.md`, `.claude/skills/pumper-papst-promo/SKILL.md`, `docs/superpowers/plans/2026-12-21-deepbuildlab.md`, `.gitignore`, `channels/pumper-papst/.gitignore`, `channels/pysio/.gitignore`, `channels/wissens-walter/.gitignore`, `channels/deepbuildlab/.gitignore`
- Create: `channels/pumper-papst/content/promo/targets.example.json` (`[]`)
- Delete from git index only (keep on disk): targets/histories/suggestions/cost, bible references, pysio raw lookdev/prototypes/references, episode work audio mp3s
- Optimize: `channels/pumper-papst/content/channel/pumper-papst-banner.png`

**Interfaces:**
- Produces: `metaAccountEmail` no longer exists in any `channel.json`; `profileDir` values are repo-relative or `%TEMP%`-based; `promo/config.json` has `humanId: "owner"`; image prepper defaults to `path.join(os.homedir(), 'Downloads')`; PII grep clean.

- [ ] **Step 1: Scrub PII strings in tracked text**

Apply:
- `channels/wissens-walter/channel.json`: delete `"metaAccountEmail"` line; change `profileDir` to `".chrome-profiles/wissens-walter"`.
- `channels/deepbuildlab/channel.json`: change `profileDir` to `".chrome-profiles/deepbuildlab"`.
- `promo/config.json` + all promo test fixtures + wiki/docs/skills: `owner` → `owner` (`human:owner` → `human:owner`, `humanId: 'owner'` → `'owner'`).
- `wiki/channel-automation.md`: replace e-mail occurrences with `Konto des Betreibers` / `owner@example.com`; replace absolute `<repo>\.chrome-profiles\...` examples with `.chrome-profiles/...`.
- `channels/*/tools/prepare-episode-images.mjs`: default `SRC` = `path.join(os.homedir(), 'Downloads')` (add `import os from 'node:os'`).
- `docs/superpowers/plans/2026-12-21-deepbuildlab.md`: relative profileDir.

- [ ] **Step 2: Untrack third-party data, ledgers, raw media, duplicated episode audio**

For each path run `git rm --cached -r <path>` (files stay on disk):
- `channels/pumper-papst/content/promo/targets.json`
- `channels/pumper-papst/content/{comments,promo,instagram,tiktok}/history.jsonl`, `content/comments/{suggestions.json,cost.jsonl}`, `channels/wissens-walter/content/{instagram,tiktok}/history.jsonl`, `channels/deepbuildlab/content/**/history.jsonl` if tracked
- `channels/pumper-papst/content/bible/references/`
- `channels/pysio/episodes/001-*/work/art/lookdev/raw/`, `work/prototypes/`, `work/references/`
- `channels/*/episodes/*/work/audio/music/*.mp3` and `channels/*/episodes/*/work/audio/sfx/*.mp3` (keep `SOURCES.md`)
- `channels/deepbuildlab/episodes/*/work/audio/**/*.mp3` (keeps `SOURCES.md`, `cues-tech.json`)

Add `content/promo/targets.example.json` containing `[]`.

- [ ] **Step 3: Update gitignores**

Root `.gitignore` add: `channels/*/content/promo/targets.json`, `channels/*/content/promo/history.jsonl`, `channels/*/content/comments/{history.jsonl,suggestions.json,cost.jsonl}`, `channels/*/content/instagram/history.jsonl`, `channels/*/content/tiktok/history.jsonl`, `channels/*/episodes/*/work/audio/music/*.mp3`, `channels/*/episodes/*/work/audio/sfx/*.mp3`, `channels/*/content/bible/references/`, `channels/pysio/episodes/*/work/art/lookdev/raw/`, `channels/pysio/episodes/*/work/prototypes/`, `channels/pysio/episodes/*/work/references/`, `channels/pysio/episodes/*/work/art/blender-scene-spike/`, `.DS_Store`, `Thumbs.db`, `.openverse-tmp/`.

- [ ] **Step 4: Optimize banner**

Run a Node one-liner with `sharp` (from `channels/pumper-papst`): resize/keep 2560×1440, PNG compressionLevel 9, palette false; target ≤ 1 MB, strip metadata. If still > 1 MB, convert to JPEG quality 85 and update references if any.

- [ ] **Step 5: Verify sanitization**

Run: `git grep -nIiE 'owner|webmail|old-employer|Users\\\\|C:/Users|E:\\\\Programmieren' -- . ':!*.jsonl'` → only allowed owner mentions (`human:owner`, none of the patterns). Run: `git ls-files -z | xargs -0 du -b | sort -rn | head` → largest < 4 MB; run `npm run check` → green (tests unaffected; fixtures updated).

- [ ] **Step 6: Commit**

`git add -A && git commit -m "chore: sanitize personal data, ledgers and heavy media for public repo"`

---

### Task 3: npm workspaces + root tooling skeleton

**Files:**
- Modify: root `package.json`; create `package-lock.json` (npm install); delete `channels/pumper-papst/package-lock.json`, `channels/wissens-walter/package-lock.json`, `channels/deepbuildlab/package-lock.json` (if present)
- Create: `.nvmrc` (`22`), `.editorconfig`, `.gitattributes`
- Modify: channel `package.json` files (add `"@youtube-factory/factory": "*"` dependency where code imports it; dashboard scripts point to `apps/dashboard/cli.ts` — after Task 4)

**Interfaces:**
- Produces: root scripts `dashboard`, `typecheck`, `test`, `wiki:check`, `check`; all workspace tests runnable via `npm run test --workspaces --if-present`.

- [ ] **Step 1: Convert root `package.json`**

```jsonc
{
  "name": "youtube-factory",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22" },
  "workspaces": [
    "apps/*",
    "packages/*",
    "channels/pumper-papst",
    "channels/wissens-walter",
    "channels/deepbuildlab"
  ],
  "scripts": {
    "dashboard": "npm run start -w @youtube-factory/dashboard",
    "typecheck": "npm run typecheck --workspaces --if-present",
    "test": "npm run test --workspaces --if-present",
    "wiki:check": "npm run promo:wiki-check -w pumper-papst",
    "check": "npm run typecheck && npm run test && npm run wiki:check"
  }
}
```

Add `"typecheck": "tsc --noEmit"` script to every workspace that has a tsconfig (`packages/factory`, `apps/dashboard`, 3 channels).

- [ ] **Step 2: Remove junctions and lockfiles, install once**

Remove `packages/factory/node_modules`, `channels/wissens-walter/node_modules`, `channels/deepbuildlab/node_modules` (directory links only; confirm with `ls -la` they are symlinks), delete channel lockfiles, then `npm install`. Verify native deps: `npm run typecheck`, `npm run test`, `npm run wiki:check`. If Remotion/sharp/playwright fails under hoisting, set `install-strategy=nested`/`legacy-peer-deps` or document fallback in root `.npmrc` (`install-links=false` not needed).

- [ ] **Step 3: Add repo config files**

`.nvmrc` = `22`. `.editorconfig` (root, UTF-8, LF, 2 spaces, final newline). `.gitattributes`: `* text=auto eol=lf`, `*.png binary`, `*.jpg binary`, `*.jpeg binary`, `*.mp3 binary`, `*.mp4 binary`, `*.woff2 binary`.

- [ ] **Step 4: Verify + commit**

Run `npm run check` → green. Commit: `chore: adopt npm workspaces`.

---

### Task 4: Split `apps/dashboard` from `packages/factory` + page CSS/JS split + `repoRoot()`

**Files:**
- Create: `apps/dashboard/{package.json,tsconfig.json,vitest.config.ts,server.ts,cli.ts,page.html,page.css,page.js}` and moved tests (`server.test.ts`, `server.integration.test.ts`, `page.test.ts`, `cli.test.ts`) plus `apps/dashboard/README.md`
- Modify: `packages/factory/package.json` (name `@youtube-factory/factory`, exports `{"./*": "./*.ts"}`, remove dashboard script), `packages/factory/paths.ts` (add `repoRoot()`), `packages/factory/channels/discover.ts` (use repoRoot, remove dead check), `packages/factory/channels/config.ts` (FACTORY_ROOT stays module dir), `packages/factory/comments/suggest.ts` (wiki dir via repoRoot), channel `package.json` dashboard scripts, root `package.json`, READMEs

**Interfaces:**
- Produces: `export function repoRoot(startDir = import.meta.dirname): string` in `packages/factory/paths.ts` (walks up to the directory whose `package.json` has `workspaces`; env `YOUTUBE_FACTORY_ROOT` overrides); dashboard package `@youtube-factory/dashboard` with `start` script `tsx cli.ts`; server serves `/page.css` and `/page.js` with `text/css`/`text/javascript`.

- [ ] **Step 1: Move files**

`git mv packages/factory/dashboard/server.ts apps/dashboard/server.ts`, same for `server.test.ts`, `server.integration.test.ts`, `page.test.ts`, `page.html`; `git mv packages/factory/cli/dashboard.ts apps/dashboard/cli.ts` + `dashboard.test.ts` → `cli.test.ts`. Update imports from `../channels/...` to `@youtube-factory/factory/channels/...` etc. Add `apps/dashboard/package.json` (`@youtube-factory/dashboard`, deps `@youtube-factory/factory: "*"`, scripts `start`, `test`, `typecheck`).

- [ ] **Step 2: Add `repoRoot()` test-first**

Test in `packages/factory/paths.test.ts`: `repoRoot()` called from a nested dir equals the workspace root containing `workspaces` in package.json; `YOUTUBE_FACTORY_ROOT` env wins. Implement walk-up helper. Switch `discover.ts` default `channelsDir` and `suggest.ts` wiki dir to `resolve(repoRoot(), 'channels')` / `resolve(repoRoot(), 'wiki')`; keep existing option overrides.

- [ ] **Step 3: Split page.html into html/css/js**

Move `<style>` content to `page.css`, `<script>` content to `page.js` (keep same IIFE, load with `<script src="/page.js" defer>` and `<link rel="stylesheet" href="/page.css">`). Server: serve `GET /page.css`, `GET /page.js` from files next to server (like `page.html`), with correct Content-Type and HTML/JS/CSS CSP `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`. `page.test.ts` asserts no inline `<script>`/`<style>` and that references resolve.

- [ ] **Step 4: Update scripts/docs + verify**

Channel `dashboard` scripts → `tsx ../../apps/dashboard/cli.ts --channel <slug>`. Root `npm run dashboard` works. Run `npm run check` and dashboard smoke `npm run start -w @youtube-factory/dashboard -- --no-open --port 4399` then `curl -s http://127.0.0.1:4399/api/channels`. Commit: `refactor: extract dashboard app and shared factory package`.

---

### Task 5: Dashboard server hardening (security + correctness)

**Files:**
- Modify: `apps/dashboard/server.ts`, `apps/dashboard/server.test.ts`, `apps/dashboard/server.integration.test.ts`
- Create: `packages/factory/security/redact.ts` + `redact.test.ts`

**Interfaces:**
- Produces: `redactSecrets(text: string): string` (redacts `EAA…`, `ya29.…`, `1//…`, `GOCSPX-…`, `Bearer <token>`, `access_token=<value>`, URL-encoded variants); server validates `Host`/`Origin` for every request; all responses carry `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and (HTML/JS/CSS) the CSP; stats collection deduplicated in-flight per slug.

- [ ] **Step 1: Failing tests**

In `server.test.ts`/`redact.test.ts` add:
- `GET /api/channels` and `GET /api/stats?channel=x` with `Host: evil.example` → 403; with `Host: 127.0.0.1:4399` → 200.
- `POST /api/comments/reply` with `Origin: http://evil.example` → 403.
- `GET /` response has `content-security-policy` containing `frame-ancestors 'none'` and `x-content-type-options: nosniff`.
- `redactSecrets('failed ya29.abc123 and Bearer xyz.abc access_token=secret')` hides all tokens.
- Two concurrent `GET /api/stats?channel=a&refresh=1` with a collect mock that resolves after a delay → collect called once.
- Request aborted mid-body does not hang the handler (request destroyed before end).

- [ ] **Step 2: Implement**

Centralize `rejectUnsafeRequest(req, res)` for every route (Host hostname must be `127.0.0.1` or `localhost`, origin when present must match host; keep content-type check only for POST). Apply headers in `sendJson` + static responses. Add `redactSecrets` and use it for all error bodies. Add `pendingCollections = Map<string, Promise<DashboardData>>` in `getData`. In `readJsonBody` reject on `req.on('aborted')` / `close` before end, and `req.resume()` after 413.

- [ ] **Step 3: Verify + commit**

Run `npm run check` + dashboard test file. Commit: `fix(dashboard): harden local server and redact all token shapes`.

---

### Task 6: OAuth/auth hardening

**Files:**
- Modify: `packages/factory/cli/youtube-auth.ts` (+ tests), `packages/factory/youtube/auth.ts` (+ tests), `packages/factory/youtube/oauth-grant.ts` (+ tests), `channels/pumper-papst/src/instagram/auth.ts` / upload tools token writes where applicable

**Interfaces:**
- Produces: callback handler checks `state` before any error handling, renders static HTML (no reflection), requires loopback Host header, flow rejects after configurable timeout (default 5 min; option injected in tests) and closes the server; token stores write with mode `0o600` and parent dir `0o700`; unused `getAccessToken` removed (or delegates to `ensureToken`).

- [ ] **Step 1: Failing tests**

`/oauth2/callback?state=wrong&error=<script>` → 400 with no `<script>` in body; matching state + `error=access_denied` → static error page without reflection; missing Host loopback rejected; timeout resolves rejection; `saveTokenStore` uses `mode: 0o600` (assert via `statSync().mode & 0o777` on POSIX, skip on win32).

- [ ] **Step 2: Implement + verify + commit**

Run tests. Commit: `fix(auth): harden OAuth loopback callback and token storage`.

---

### Task 7: Collectors, comments and page fixes

**Files:**
- Modify: `packages/factory/stats/tiktok-comments.ts` (+ test), `packages/factory/stats/{instagram,comments}.ts`, `packages/factory/stats/{tiktok,tiktok-comments}.ts`, `packages/factory/comments/history.ts` (+ test), `packages/factory/comments/reply.ts` (+ test), `apps/dashboard/server.ts` (+ tests), `apps/dashboard/page.js` (+ `page.test.ts`)

**Interfaces:**
- Produces: `mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]>` helper in `packages/factory/stats/concurrency.ts`; reply/suggest validation errors are `ReplyValidationError` → HTTP 400 (server maps `error instanceof ReplyValidationError`); `/api/channels` `errors` rendered by page; stale "next to youtube-factory" text removed.

- [ ] **Step 1: Tests first**

- `mapLimit` runs max 4 at once and preserves order.
- TikTok comment collection with 10 publish records issues ≤ 4 concurrent fetches (mock count).
- Instagram account resolution shared test (single helper module) — dedupe `resolveInstagramAccount` in `stats/instagram-account.ts`.
- TikTok helpers (`USER_AGENT`, `toNumber`, `unixSecondsToIso`) in `stats/tiktok-common.ts` with existing tests still passing.
- `comments/history.ts` parse error includes line number.
- Reply with empty/too-long text → `postCommentReply` rejects `ReplyValidationError`; server returns 400.

- [ ] **Step 2: Implement + verify + commit**

Run `npm run check`. Commit: `fix(factory): cap concurrency, deduplicate helpers, surface channel errors`.

---

### Task 8: Harden `security-audit-gate.mjs` + hook tests

**Files:**
- Modify: `.claude/hooks/security-audit-gate.mjs`
- Create: `.claude/hooks/security-audit-gate.test.mjs`, root `vitest.config.ts`

**Interfaces:**
- Produces: `isGitPush(command)` exported (or executable via CLI `--check-command "<cmd>"`) detecting: bare `&`, `(git push)`, `{ git push; }`, `$(git push)`, `git -c alias.x=push x`, `xargs git push`, `cmd /c "git push"`, `bash -lc "git push"`; not matching `git push` inside comments/echo strings (documented limitation).

- [ ] **Step 1: Tests first** (root vitest config: `include: ['.claude/hooks/*.test.mjs']`, script `"test:hooks": "vitest run --config vitest.config.ts"` added to root `test` script).
- [ ] **Step 2: Implement segmentation hardening + export for tests**; keep `--pass/--status/--revoke`.
- [ ] **Step 3: Verify + commit** (`npm run test:hooks`).

---

### Task 9: Lint/format, CI, security workflows, Dependabot, templates

**Files:**
- Create: `biome.json`, `.github/workflows/ci.yml`, `.github/workflows/codeql.yml`, `.github/workflows/gitleaks.yml`, `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/{bug.yml,feature.yml,config.yml}`, `.github/PULL_REQUEST_TEMPLATE.md`
- Modify: root `package.json` scripts (`lint`, `format`, `format:check`, `check` includes lint), add root devDependency `@biomejs/biome`

**Interfaces:**
- Produces: `npm run lint` = `biome check .`, `npm run format` = `biome format --write .`; CI runs on `ubuntu-latest` + `windows-latest` with Node 22: `npm ci`, `npm run check`.

- [ ] **Step 1:** Biome config: 2 spaces, line width 100, single quotes, semicolons, excludes `content/`, `wiki/`, `docs/`, `episodes/`, `archive/`, `**/*.html` (or includes only code dirs). Run `biome check --write` on code; fix remaining lint errors.
- [ ] **Step 2:** Workflows: CI matrix; CodeQL `javascript-typescript` on push/PR/weekly; gitleaks on push/PR; Dependabot npm + github-actions weekly grouped; issue/PR templates.
- [ ] **Step 3:** Verify locally: `npm run check` green. Commit.

---

### Task 10: License, README, AGENTS.md/CLAUDE.md, SECURITY.md, CONTRIBUTING.md

**Files:**
- Create: `LICENSE` (MIT, year 2026, copyright holder `TomStoryAI`), `SECURITY.md`, `CONTRIBUTING.md`, `AGENTS.md`
- Modify: `CLAUDE.md` (import `@AGENTS.md` + Claude-specific hooks/skills), `README.md` (rewrite), `packages/factory/README.md`, `channels/*/README.md` as needed

**Interfaces:**
- Produces: README with repo tour, quickstart (`npm install`, `npm run check`, `npm run dashboard`), commands table, agentic workflow section, architecture link, license/content note; AGENTS.md as canonical agent guide; CLAUDE.md `@AGENTS.md`.

- [ ] **Step 1:** Write AGENTS.md (repo map, commands, wiki-first rule, human gates, secrets rule, commits, where things live after restructure). CLAUDE.md keeps Claude hooks/skills specifics and imports AGENTS.md.
- [ ] **Step 2:** LICENSE + README content/assets section; SECURITY.md (reporting, secrets policy, localhost threat model); CONTRIBUTING.md (setup, checks, TDD, wiki/ADR rules, gates).
- [ ] **Step 3:** Rewrite READMEs (no absolute Windows paths, no "youtube-factory" stale names, mention 3 channels + pysio, workspaces, docs links).
- [ ] **Step 4:** Verify wiki check + commit.

---

### Task 11: Architecture & non-functional docs (`docs/architecture/`)

**Files:**
- Create: `docs/architecture/README.md`, `overview.md`, `non-functional.md`, `security-model.md`, `decisions/ADR-0001..0007-*.md`, `decisions/template.md`
- Modify: `wiki/index.md` (one link line "Architektur & NFR: ../docs/architecture/..."), `README.md`, `AGENTS.md`

**Interfaces:**
- Produces: as-built documentation of architecture + NFRs (content checklists below).

- [ ] **Step 1:** `overview.md`: system context, component map (dashboard app, factory lib, channel projects, wikis, `.claude` tooling), Mermaid flow diagrams for stats collect, comment suggest/reply, episode pipeline, release; repo tour.
- [ ] **Step 2:** `non-functional.md`: local-first, privacy/data minimisation, secrets/security, cost control, reliability/graceful degradation, human-in-the-loop gates, performance/caching, portability, maintainability/known debt, observability, extensibility — each "current state / constraint / gap".
- [ ] **Step 3:** `security-model.md` (assets, trust boundaries, token scopes/storage, redaction, localhost protections, OAuth loopback, hook gate, threat table); retrospective ADRs 0001–0007 (monorepo+workspaces, apps/packages split, local-first dashboard, OKF wikis, human gates, CC0/PD assets with SOURCES.md, security audit hook).
- [ ] **Step 4:** Link from wiki index (keep OKF check green), README, AGENTS.md. `npm run wiki:check`. Commit.

---

### Task 12: Final verification

- [ ] **Step 1:** Delete all `node_modules` + `package-lock.json`; `npm install`; `npm run check` green (all workspaces, hooks, wiki).
- [ ] **Step 2:** Dashboard smoke on port 4399: `/api/channels` lists pumper-papst, wissens-walter, deepbuildlab; foreign Host → 403; CSP header present.
- [ ] **Step 3:** `git grep` PII scan + largest tracked file check; `git status` clean (after commit).
- [ ] **Step 4:** Commit any leftovers, then proceed to Plan 2 (Channel Pipeline Dedup).
