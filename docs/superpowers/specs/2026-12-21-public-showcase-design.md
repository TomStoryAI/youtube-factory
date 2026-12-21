# Public Showcase — Sanitize, Restructure, Musterprojekt — Design

**Date:** 2026-12-21
**Status:** Draft — awaiting human approval
**Decided by human:** Whole repo goes public, sanitized (approach A). Git history is rewritten, not
replaced (option 1). Structure: npm workspaces with `apps/dashboard/` + `packages/factory/`
(option 1). Architecture/non-functional documentation goes into an architecture folder. The old
private GitHub repo may be deleted on publication. Channel code duplicates (`src/` and `tools/`
across pumper-papst, wissens-walter, deepbuildlab) are merged into shared packages. The paused
Deep Build Lab session work (`channels/deepbuildlab/`) is included and adapted.

## Intent and why

`TomStoryAI/youtube-factory` becomes a public reference project ("Musterprojekt") for agentic
engineering: a real, working YouTube-Shorts factory built with Claude Code (specs → plans → TDD,
wiki-first context, skills, hooks, human gates) that doubles as a job portfolio. Today it is a
private repo that leaks personal and third-party data in files and history, mixes the dashboard
with shared libraries and channel code, has no license/CI/lint, and has no written architecture
or non-functional picture.

## Goals

- **Public-ready:** no personal data, no third-party personal data, no unlicensed web assets, no
  secrets in the working tree **or any commit**; history rewritten cleanly; repo small; license,
  security policy and clear data model.
- **Structure:** npm workspaces at the root; runnable dashboard becomes its own app
  `apps/dashboard/`; shared library `packages/factory/`; channels are workspaces; one
  `package-lock.json`; no `node_modules` junctions.
- **Code quality:** fix the confirmed review findings (security, correctness, smells) with tests;
  baseline 337 tests / typecheck / wiki:check stay green.
- **Musterprojekt:** LICENSE, CI (typecheck + lint + test + wiki:check on Linux and Windows),
  CodeQL, gitleaks, Dependabot, Biome lint/format, `.editorconfig`/`.gitattributes`/`.nvmrc`,
  `AGENTS.md` (canonical) + `CLAUDE.md` importing it, `SECURITY.md`, `CONTRIBUTING.md`, issue/PR
  templates, tests for the security hook, polished README.
- **Architecture & non-functional docs:** new `docs/architecture/` with overview + Mermaid
  diagrams, as-built non-functional requirements, security model, and retrospect­ive ADRs.
- **Channel code dedup:** one canonical shared pipeline in `packages/pipeline/` (episode
  schema/plan/timeline/scaffold/paths/status, audio, captions, qa, upload sheet, images helpers,
  pipeline CLIs, upload/channel/gemini-cdp tools, wiki validator) parameterised by a per-channel
  `pipeline.config.ts`; channels keep only their look (`src/render/`), channel-specific features
  (promo, instagram, stats, comments, evidence, scenes, channel helper scripts) and content.
- **Deep Build Lab included:** `channels/deepbuildlab/` is sanitized, added as a workspace, and
  migrated onto the shared pipeline like the other two channels.

## Non-goals

- Unifying the visual renderers/looks: `src/render/**` (Remotion components, theme, scenes,
  fonts) stays per channel; only non-visual helpers (motion math, caption grouping) move to
  `packages/pipeline/`.
- Building new Deep Build Lab episodes or its `tools/evidence` features; only adapting what
  exists so tests/typecheck/wiki:check pass.
- The untracked pysio `work/art/blender-scene-spike/` experiment stays local and gitignored.
- Changing dashboard/channel behaviour beyond the review fixes and the dedup refactor; no new
  features, no hosted backend, no package publishing.
- Adding a workspace for `channels/pysio` (content only, no `package.json`).
- Flipping repo visibility automatically — the final switch is a human gate.

## Anti-goals (failure even if it technically works)

- Any secret, token, personal e-mail, `old-employer`, `owner` path/person, third-party commenter/creator
  data, or unlicensed reference image in any commit of the force-pushed history.
- Deleting local-only files (secrets, real ledgers, raw media, Chrome profiles) from disk rather
  than just untracking them.
- Broken `npm run check`, dashboard, channel scripts or wiki links after the restructure.
- Losing history commits or mixing the parallel session's untracked Deep Build Lab work into
  sanitized commits.

## Constraints

- Windows 11 + Git Bash, Node 22, TypeScript ESM, tsx, vitest, Remotion/sharp/playwright native
  deps (hoisting must be verified).
- `git-filter-repo` is not installed; Python 3.7 + pip 18 exists at `E:\python` (old). Plan must
  provide a fallback (single-file download of `git_filter_repo.py`, or a Node
  fast-export/fast-import script, or `git filter-branch --index-filter`).
- Remote is the existing private `TomStoryAI/youtube-factory` (0 issues, 0 PRs, 0 stars/forks,
  only `main` plus the fully merged ancestor branch `feat/001-pipeline`). Because GitHub can keep
  rewritten old SHAs reachable until garbage collection, publishing does **not** reuse the old
  repo object store: the old repo is renamed to `TomStoryAI/youtube-factory-private-archive`
  (kept private, nothing deleted) and a fresh public `TomStoryAI/youtube-factory` is created and
  pushed with the cleaned history (new repo, same URL). No old refs/branches are pushed;
  `feat/001-pipeline` is 0 commits ahead of `main`, so nothing is lost.
- Author identity in rewritten and new commits: `owner <tn129@users.noreply.github.com>` (already
  the author of the newer commits and the public GitHub handle). `owner` is allowed **only** in
  author/committer metadata and the GitHub owner handle; every other occurrence (paths,
  `humanId`, e-mails) is scrubbed.
- Local secrets live in `packages/factory/.secrets`, `channels/*/.secrets`; Chrome profiles in
  `.chrome-profiles/`; all stay local and gitignored.
- The Deep Build Lab session is paused; its working tree (`channels/deepbuildlab/`, its
  `README.md`/`package.json` edits) is included in our commits after sanitizing. The untracked
  `channels/pysio/.../work/art/blender-scene-spike/` stays local and gitignored.
- Deep Build Lab baseline is green: `tsc --noEmit`, 31 test files / 105 tests, `wiki:check`.

## Approaches considered

- **Visibility scope:** A (chosen) whole repo, sanitized; B split public showcase + private ops;
  C public skeleton only.
- **Git history:** 1 (chosen) rewrite all 103 commits (fix authors, scrub PII strings, purge
  third-party/history/raw-media paths) and force-push; 2 fresh orphan history (100 % safe, loses
  the real development story).
- **Monorepo:** 1 (chosen) npm workspaces for `apps/*`, `packages/*`, and both code channels;
  single root install; 2 same split without workspaces (junctions and triple installs stay).
- **Dashboard location:** `apps/dashboard/` (chosen — it is a runnable app, clear for readers)
  over `packages/dashboard/`; shared libraries stay in `packages/factory/`.
- **Architecture docs:** `docs/architecture/` (chosen — engineering audience, linked from README;
  the OKF wiki stays the domain/learnings memory) over putting NFRs into the OKF wiki.
- **Sanitization mechanism:** file-content edits for text PII (working tree) + path purge and
  string replacement across history via filter-repo; not a fresh repo.

## Design details

### 1. Sanitization inventory (working tree + history)

All files removed from git stay on disk and become gitignored. Before removing anything, copy
the affected files to `archive/local-only-backup/` (root `archive/` is already ignored).

**1a. Personal strings — scrub in working tree and every commit (filter-repo `--replace-text`):**

| Current | Replacement |
|---|---|
| `owner@example.com` | delete field `metaAccountEmail` from `channel.json`; elsewhere `owner@example.com` |
| `owner@example.com` | `owner@example.com` |
| `old-author@example.com` (author e-mail, 82 commits) | `tn129@users.noreply.github.com` via mailmap |
| author name `Your Name` | `owner` via mailmap |
| `human:owner` / `humanId: owner` / `"humanId": "owner"` | `human:owner` / `humanId: owner` |
| `<repo>\...` and `<repo>/...` | repo-relative paths (e.g. `.chrome-profiles/wissens-walter`) |
| `~/Downloads` (2× `prepare-episode-images.mjs`) | `path.join(os.homedir(), 'Downloads')` |

Files touched: `channels/wissens-walter/channel.json` (drop `metaAccountEmail`, relative
`profileDir`), `channels/pumper-papst/content/promo/config.json` (`humanId: owner`),
promo tests/fixtures, `docs/wiki/log.md`, `.claude/skills/pumper-papst-promo/SKILL.md`,
`wiki/channel-automation.md`, `wiki/sound-design.md`, `docs/superpowers/**`,
`channels/*/tools/prepare-episode-images.mjs`.

**1b. Third-party data — remove from git + history, gitignore, keep local:**

- `channels/pumper-papst/content/promo/targets.json` (snapshots of other creators, incl. their
  business e-mails). Add `content/promo/targets.example.json` (`[]`).
- Real ledgers: `content/comments/history.jsonl`, `content/comments/suggestions.json`,
  `content/comments/cost.jsonl`, `content/promo/history.jsonl`, `content/instagram/history.jsonl`,
  `content/tiktok/history.jsonl` in both channels (commenter usernames/texts, reply texts).
  Ignore `content/{comments,promo,instagram,tiktok}/history.jsonl`, `suggestions.json`,
  `cost.jsonl` repo-wide; code already treats missing history as empty (verify per reader).
  For docs/tests, add sanitized `*.example.jsonl` fixtures only where a schema example is useful.

**1c. Assets — remove from git + history, gitignore, keep local:**

- `channels/pumper-papst/content/bible/references/**` (downloaded web inspiration images,
  unknown license) — ignore `content/bible/references/`.
- `channels/pysio/episodes/001-.../work/art/lookdev/raw/**` (~50 MB) and
  `work/prototypes/*.mp4` (~24 MB), `work/references/*.jpg` — ignore those folders; keep the
  prompts, specs and stories (text) in git.
- Per-episode duplicated audio: 203 mp3s (~38 MB) under
  `channels/{pumper-papst,wissens-walter}/episodes/*/work/audio/{music,sfx}/*.mp3` — they are
  copies of `content/library/audio/`; ignore and untrack. Keep `SOURCES.md` and library masters
  (CC0/public domain, ~11 MB).
- Optimise `channels/pumper-papst/content/channel/pumper-papst-banner.png` (9.7 MB → target
  ≤ 1 MB, strip EXIF) with the existing `sharp` dependency; keep dimensions.
- Result target: tracked working tree ≈ 10–15 MB, largest blob < 4 MB.

**1d. History rewrite (after all code/doc commits are made):**

1. Back up `.git` to `archive/git-backup-pre-rewrite/` (ignored).
2. Run filter-repo (or fallback script) with: mailmap (1a authors), `--replace-text` regex file
   (1a strings, both in blobs and commit messages), `--invert-paths --path` for every path in
   1b/1c plus the old pre-move history equivalents (`content/bible/references/**`,
   `content/promo/targets.json`, `**/history.jsonl`, `*.mp4` under pysio prototypes, etc.).
   No global size strip (would delete wanted audio).
3. Run the verification scan on the rewritten local repo (all refs).
4. Human gates: (a) approve the scan report, (b) approve publication. Then: rename old private
   repo to `TomStoryAI/youtube-factory-private-archive`, create fresh public
   `TomStoryAI/youtube-factory`, push only the rewritten `main` + tags (none), set
   description/topics, enable branch protection. No force-push to the old repo needed.

**Verification scan (must be clean before publication):** automated script over
`git log --all -p` and `git rev-list --objects --all` for: e-mails, `webmail`, `old-employer`,
`Programmieren`, `Users\\`, `C:/Users`, `human:owner`, `"owner"` outside allowed author/committer
lines and GitHub owner mentions; token shapes (`ya29.`, `EAA`, `GOCSPX-`, `1//`, `ghp_`, `sk-`,
`Bearer `+long); generic detectors (any e-mail address outside example.com/noreply/test fixtures,
absolute `C:\`/`D:\`/`/home/`/`/Users/` paths, phone-like numbers); removed paths in any commit;
largest blob; total repo size; `git status` clean. The human reviews the scan report before the
visibility switch.

### 2. Structure — npm workspaces, dashboard as own app

```text
youtube-factory/
  package.json            private; workspaces: apps/*, packages/*, channels/pumper-papst, channels/wissens-walter
  package-lock.json       single root lockfile
  README.md  LICENSE  SECURITY.md  CONTRIBUTING.md  AGENTS.md  CLAUDE.md
  .editorconfig  .gitattributes  .nvmrc  biome.json  vitest.config.ts (root: hook tests)
  .github/                workflows/ci.yml, codeql.yml, gitleaks.yml; dependabot.yml; templates
  .claude/                hooks/ (gate + tests), rules/, skills/, settings.json
  apps/
    dashboard/            @youtube-factory/dashboard — server.ts, page.html + page.css + page.js,
                          cli.ts, tests, package.json, tsconfig.json, vitest.config.ts
  packages/
    factory/              @youtube-factory/factory — channels/, stats/, comments/, youtube/, promo/,
                          paths.ts, cli/youtube-auth.ts, tests, package.json
  channels/
    pumper-papst/         workspace (scripts stay here)
    wissens-walter/       workspace
    pysio/                content only
  wiki/                   shared OKF wiki
  docs/
    architecture/         overview.md, non-functional.md, security-model.md, decisions/ADR-*.md
    superpowers/          existing specs/plans (sanitized)
  archive/                local only, ignored
```

- Root `package.json` scripts: `dashboard` → `npm run start -w @youtube-factory/dashboard`;
  `typecheck`, `test`, `lint`, `format`, `format:check`, `wiki:check`, `check` (all).
- Workspace packages: `@youtube-factory/factory` and `@youtube-factory/dashboard` with
  `exports: {"./*": "./*.ts"}` so dashboard and channel code import
  `@youtube-factory/factory/<module>`; channel `package.json` depends on
  `"@youtube-factory/factory": "*"`. If subpath exports misbehave under tsx/vitest/tsc, fall
  back to current relative imports (record the call).
- New `repoRoot()` helper in `packages/factory/paths.ts`: resolve from module location by
  walking up to the workspace root (directory containing `package.json` with `workspaces`),
  overridable by `YOUTUBE_FACTORY_ROOT` / existing test options; `channels/discover.ts`,
  `comments/suggest.ts`, dashboard CLI use it (removes depth-sensitive `../..` assumptions).
- Channel `dashboard` scripts become `tsx ../../apps/dashboard/cli.ts --channel <slug>`.
- Remove `packages/factory/node_modules` and `channels/wissens-walter/node_modules` junctions;
  delete channel lockfiles; `npm install` at root creates one hoisted tree. Verify Remotion,
  sharp, playwright-core, tsx and vitest run from workspaces; fallback: keep channels
  non-workspace only if hoisting breaks a native dep (then document, keep apps/packages
  workspaces).
- `page.html` is split into `page.html` + `page.css` + `page.js`, served by `apps/dashboard`
  (`/`, `/page.css`, `/page.js`) so a strict CSP without inline code is possible.

### 3. Code-review fixes (with tests)

High:
1. Host/Origin validation for **every** request (GET too; reject non-localhost Host, enforce
   Origin match when present) — stops DNS-rebinding reads and GET-triggered `?refresh=1`.
2. `cli/youtube-auth.ts`: check `state` before handling `?error=`, never reflect the error string
   into HTML (static escaped text), Host check on loopback callback, timeout + server close when
   the browser is abandoned.

Medium:
3. Generalise token redaction (`ya29.`, `EAA…`, `1//`, `GOCSPX-`, `Bearer …`, `access_token=…`,
   URL-encoded forms) in one helper; reuse across server/errors.
4. Security headers on HTML/JSON: `Content-Security-Policy` (`default-src 'self'; script-src
   'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none';
   base-uri 'none'; form-action 'none'`), `X-Content-Type-Options: nosniff`,
   `Referrer-Policy: no-referrer`.
5. Token stores written with mode `0o600` and `.secrets/` created `0o700` (POSIX; harmless on
   Windows).
6. In-flight dedupe for `collect()` per channel slug (cache pending promise) so parallel
   `/api/stats` / `refresh=1` don't double-fetch and burn quota.
7. `readJsonBody`: reject on `aborted`/premature `close`, stop buffering after 413.
8. Cap concurrency (4) in `stats/tiktok-comments.ts` nested fan-out.
9. Harden `security-audit-gate.mjs` segmenting (bare `&`, subshell/brace groups, `$(...)`, `git
   -c alias…`) and add tests (`vitest` at root) — also a portfolio piece.

Low:
10. Validation errors from reply/suggest → HTTP 400 (not 500).
11. `page.html`/`page.js`: show `errors` from `/api/channels`; remove stale "next to
    youtube-factory" text.
12. Remove unused `getAccessToken` or route it through `ensureToken` (persist rotated refresh
    tokens).
13. Deduplicate: Instagram account resolution, TikTok helpers (`USER_AGENT`, `toNumber`,
    `unixSecondsToIso`), token redaction, token-path helpers; `comments/history.ts` JSON parse
    error includes line context.
14. Remove dead check in `channels/discover.ts`; rewrite `packages/factory/README.md` and root
    `README.md` for the new layout (no local absolute paths, no junction note).

### 4. Musterprojekt / agentic-engineering surface

- **LICENSE:** MIT for code. README section "Content & assets": channel names, characters,
  scripts, wiki and brand assets © TomStoryAI, all rights reserved; third-party audio stays
  CC0/public domain as listed in the `SOURCES.md` files.
- **AGENTS.md** (canonical, tool-agnostic: repo map, commands, wiki-first rule, gates, secrets
  rule, commit/PR expectations) + **CLAUDE.md** that imports it (`@AGENTS.md` plus Claude-specific
  hooks/skills pointer).
- **CI** `.github/workflows/ci.yml`: matrix `ubuntu-latest` + `windows-latest`, Node 22, `npm ci`,
  `npm run check` (typecheck, lint, test incl. hook tests, wiki:check). No secrets needed.
- **Security workflows:** CodeQL (`javascript-typescript`), gitleaks on push/PR; **Dependabot**
  for npm and GitHub Actions.
- **Tooling:** Biome (`lint`, `format`, `format:check`; config matches existing style, excludes
  content/wiki/docs media), `.editorconfig`, `.gitattributes` (LF text, binary media), `.nvmrc`
  `22`, `engines.node >= 22`.
- **Community/security files:** `SECURITY.md` (reporting, secrets policy, local-only dashboard
  threat model), `CONTRIBUTING.md` (setup, checks, TDD, wiki/ADR rules, human gates),
  `.github/ISSUE_TEMPLATE/{bug,feature}.yml + config.yml`, `PULL_REQUEST_TEMPLATE.md`.
- **README:** what/why, repo tour, quickstart, commands, "How this repo is worked on by agents"
  (wiki-first, skills, hook gate, human gates, spec/plan docs), architecture link, CI badges,
  license note. No real account data in screenshots/examples.
- **Hook tests** in root vitest config (`.claude/hooks/*.test.mjs`).

### 5. Architecture & non-functional documentation (`docs/architecture/`)

- `overview.md`: system context, component map (dashboard app, factory lib, channel projects,
  wiki, agent tooling), runtime data flows (stats collect → platform APIs / TikTok CDP → cache →
  page; comment suggest/reply; release pipeline; wiki check), Mermaid diagrams, repo layout,
  where to change what.
- `non-functional.md`: as-built NFRs with "current state / constraint / known gap":
  local-first single-user operation; secrets & data minimisation; privacy (only public platform
  data, local ledgers); security (localhost hardening, redaction, audit gate); cost control
  (LLM suggestion ledger, API quotas, 60 s cache, concurrency cap); reliability (graceful missing
  tokens/histories, per-channel errors surfaced, serialized suggestion chains); human-in-the-loop
  gates G1–G5; performance (parallel collectors, cache TTL); portability (Windows-first, Node 22
  workspaces); maintainability (known tech debt: duplicated channel `src/`+`tools/`,
  hand-rolled server, no bundler); observability (`cost.jsonl`, statuses, QA reports, logs);
  extensibility (new-channel checklist).
- `security-model.md`: assets, trust boundaries, token scopes/storage, redaction, localhost
  server protections, OAuth loopback flow, hook gate, threat model table.
- `decisions/ADR-0001…`: retrospective ADRs: monorepo + npm workspaces, apps/packages split,
  local-first dashboard, OKF-v0.3 wikis as agent memory, human gates, public-domain/CC0 assets
  with SOURCES.md, security-audit hook.
- Linked from README, `AGENTS.md`, and the wiki index (one link line; wiki stays OKF-valid).

### 6. Channel pipeline dedup (`packages/pipeline/`)

**Canonical baseline:** merge the most advanced behaviours: Deep Build Lab's schema/scenes
hook, ownership, loop QA, wiki validator; Wissens-Walter's timeline phrase priority, loop-back,
`static` motion, audio limiter improvement; Pumper Papst's promo/instagram/stats stay local.
Shared code is one copy in `packages/pipeline/`.

```text
packages/pipeline/            @youtube-factory/pipeline
  audio/          mix, voice
  captions/       align, group, spoken-script, transcribe, words
  episodes/       schema, plan, timeline, scaffold, paths, status, build, ownership, preview
  qa/             check, run, loop
  upload/         sheet (templated per channel)
  images/         prompts, prompt-source, agy
  contact/        build / episode-sheet
  wiki/           validate (ex-Humor-Wiki validator)
  cli/            episode-new, episode-check, episode-prompts, episode-voice, episode-captions,
                  episode-timeline, episode-build, episode-upload, episodes-status, mix, qa,
                  transcribe, dry-run, prepare-assets, contact/pick/preview as applicable
  tools/          youtube-upload/, tiktok-upload/, instagram-upload/, gemini-cdp/, channel/,
                  fetch-sfx.mjs, captions-from-elevenlabs.mjs, build-picked-html.mjs,
                  prepare-episode-images.mjs
channels/<slug>/
  pipeline.config.ts   channel parameters: format (duration caps, shot min/max, default
                       targetDuration, loopBackSeconds, motions incl. static), language,
                       brand/template strings for scaffold + upload sheet, render entry,
                       optional scene-parser / channel features
  src/render/          channel look (Remotion components, scenes, theme, fonts) — stays
  src/cli/             only channel-specific commands (promo*, comments*, instagram*,
                       episode-success, episode-assets/contact, wiki-check, channel setup)
  src/promo|instagram|stats|wiki|...  channel-specific features — stay
  content/ episodes/ docs/ wiki/      channel data — stays
```

- Shared modules take channel parameters as arguments (e.g. `parseEpisode(input, { maxDurationSec,
  motions, parseScene })`, `buildTimeline(..., { loopBackSeconds })`, `parsePlan(input, limits)`,
  `buildUploadSheet(plan, brand)`), with defaults matching today's Wissens-Walter behaviour; each
  channel CLI loads `channels/<slug>/pipeline.config.ts` (via `--channel` or cwd) and passes
  them. No channel-specific strings or limits inside `packages/pipeline/`.
- Channel `package.json` scripts point at the shared CLIs (`tsx ../../packages/pipeline/cli/<cmd>.ts
  --channel <slug>`); shared tools read `channel.json` + cwd (already mostly channel-agnostic).
- Tests: shared tests move to `packages/pipeline/**/*.test.ts` covering each configurable variant
  (pumper limits/180 s/no loop-back; ww limits/55 s/loop-back; dbl 40 s/scenes); channel tests
  keep only channel-specific fixtures (e.g. `episode-001.test.ts`, render tests, promo/instagram/
  stats, wiki bundle).
- Verification: `npm run check` green in root with all 3 channels; per-channel typecheck/tests
  pass; no duplicated module remains between channels (check via file hash/diff); dashboard
  channel discovery unchanged.

### 7. Ordering (plan sequence)

1. **Plan 1 — Public Showcase Core:** back up local-only files; sanitize working tree incl.
   Deep Build Lab (1a–1c); npm workspaces + `apps/dashboard/` split (2); code-review fixes (3);
   tooling/CI/license/docs/architecture (4, 5); `npm ci` + `npm run check` + smoke.
2. **Plan 2 — Channel Pipeline Dedup:** extract `packages/pipeline/`, merge behaviours, migrate
   all three channels, remove duplicates; green `npm run check`.
3. **Plan 3 — History rewrite & publish:** filter-repo rewrite on the complete series (1d),
   scan report for human review, human gates, delete old private repo + create fresh public
   `TomStoryAI/youtube-factory` and push rewritten `main` (old repo deleted per human decision);
   set description/topics/branch protection.

### 7. Verification

- `npm ci` from a fresh clone (or after deleting all `node_modules` + lockfiles), then
  `npm run check` green on Windows and in CI on Linux.
- Dashboard smoke: `--no-open --port 4399`; `/api/channels` lists channels; foreign Host → 403 on
  GET and POST; CSP headers present; no tokens in error bodies (tests).
- Sanitization scan (1d) clean across all refs; no removed path in history; max blob < 4 MB;
  tracked tree ≤ ~15 MB.
- Wiki check ok for all bundles; links intact.
- gitleaks clean; CodeQL/CI workflows green after push.

## Calls made by the builder (not asked)

- MIT for code; channel content/brand assets reserved (README note) — easy to change.
- Architecture docs in `docs/architecture/` (not the OKF wiki), wiki gets one link line.
- Biome instead of ESLint+Prettier; root `vitest.config.ts` only for hook tests.
- Remove real ledgers/targets/reference images/raw lookdev/episode audio copies from git+history
  and keep them on disk; sanitized examples only as needed.
- Optimise the 9.7 MB banner with sharp.
- Split `page.html` into html/css/js; strict CSP.
- Keep the drifted channel code copies; document as tech debt.
- Publication creates a fresh public repo and deletes the old private one (human-approved, no
  dangling old objects on GitHub); the publication switch is a human gate after reviewing the
  scan report.
- `feat/001-pipeline` is redundant (ancestor of `main`) and is not carried into the new repo.
- Author identity is `owner <tn129@users.noreply.github.com>`; allowed only in commit metadata
  and GitHub-owner mentions, nowhere else.
- Deep Build Lab is included and adapted (paused session); the pysio blender-scene-spike stays
  local/gitignored.
- Channel code dedup puts all channel-agnostic pipeline code in `packages/pipeline/`;
  channel looks (`src/render/`) and channel-specific features stay in the channels. No
  channel-specific brand strings or limits inside `packages/pipeline/`.
- Existing `docs/superpowers` specs/plans stay in the public repo after sanitizing (they show the
  agentic workflow) — old specs about pre-monorepo paths are history, not rewritten.
- Personal-data definition is not limited to the listed patterns: generic detectors (e-mails,
  absolute user paths, token shapes, phone-like strings) run over every commit and the working
  tree, and the human reviews the scan report before publication.
- Sanitized `*.example` fixtures are added only where docs/tests need a schema example.

## What is left to the builder

- Exact filter-repo fallback if installation fails.
- Exact replacement regex list and final scan script.
- Biome rule set and how much formatting churn to accept.
- Whether subpath workspace imports work under tsx/vitest/tsc in this setup (fallback relative).
- CI workflow details (caching, job split) and Dependabot grouping.
- Writing the architecture/NFR content from the code as it exists after restructure.
