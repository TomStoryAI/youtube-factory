# Non-Functional Requirements (as built)

This page captures the non-functional properties of the system **as it exists today**. Each
section states the current state, the constraints behind it, and known gaps. It is deliberately
honest about what is not solved yet.

## 1. Operating model — local-first, single operator

- **Current state:** everything runs on one machine. No server, no database, no user accounts;
  the dashboard binds to `127.0.0.1` only. State lives in files (channel configs, episode folders,
  append-only JSONL ledgers like `content/comments/history.jsonl`, `content/comments/cost.jsonl`,
  `content/instagram/history.jsonl`, `content/tiktok/history.jsonl`).
- **Why:** a one-person multi-channel operation needs low operating cost, full data ownership and
  no cloud bill. Local Chrome profiles hold the platform sessions.
- **Gaps:** no backup/restore story for local `.secrets/` or Chrome profiles; state is tied to
  one machine; multi-user collaboration is not supported by design.

## 2. Privacy & data minimisation

- **Current state:** only public platform data is read through official APIs or public web pages.
  The public repository contains no commenter data, no third-party contact data and no personal
  identifiers; real ledgers, scraped target snapshots and raw reference media are local-only and
  gitignored. Channel configs intentionally omit account e-mails and absolute user paths.
- **Why:** comments and scraped snapshots contain third-party personal data (usernames, reply
  texts, business e-mails) that must not be republished.
- **Gaps:** local ledgers still store third-party commenter names/texts — retention and deletion
  are manual; there is no automatic redaction pipeline for screenshots or logs.

## 3. Security

- **Current state:** credentials live in gitignored `.secrets/` folders; token stores are written
  with `0600` permissions and parent dirs `0700`. All dashboard routes validate `Host`/`Origin`;
  POST bodies are JSON-only and capped at 64 KB; strict CSP and hardening headers are sent;
  credential-shaped strings are redacted from error responses; the OAuth loopback callback checks
  `state` first, never reflects input, enforces loopback Host and times out; a `PreToolUse` hook
  blocks `git push` until a security audit is recorded for `HEAD`; CI runs gitleaks and CodeQL.
- **Why:** the localhost server can spend API quota and post comments, and a public repo is
  scanned by bots for secrets within minutes of publication.
- **Gaps:** token files on Windows rely on NTFS ACLs rather than POSIX modes; the hook only
  intercepts pushes made through Claude Code tool calls (documented in `.claude/hooks/README.md`);
  OAuth flow does not use PKCE.
- See [security-model.md](security-model.md) for the full threat model.

## 4. Cost control

- **Current state:** LLM reply suggestions are metered per call and accumulated in
  `content/comments/cost.jsonl`; the dashboard shows session and total cost. Haiku runs with
  tools disabled, a 60 s timeout and at most 40 drafts per round. Platform reads are cached for 60 s per channel and concurrent
  refreshes for the same channel are deduplicated in flight. TikTok comment fetching is bounded
  by a concurrency cap of 4 and page limits (20 per page, 50 pages); promo posting is limited by
  `maxCommentsPerDay` and `minMinutesBetweenPosts` in `content/promo/config.json`.
- **Why:** platform quotas are finite and LLM calls cost real money.
- **Gaps:** cache is in-memory only (lost on restart); there is no global daily LLM budget cap;
  YouTube quota units are not tracked.

## 5. Reliability & graceful degradation

- **Current state:** each platform collector catches its own failure into a per-platform error
  string; disabled platforms (`status: "todo"`) are never contacted and report `null`. Malformed
  `channel.json` files are skipped and listed in discovery `errors` instead of crashing startup.
  Missing ledgers/history files are treated as empty. Suggestion generation is serialized per
  channel; OAuth waits time out; QA checks (duration, codec, loudness, loop frames) guard final
  renders. Append-only JSONL writes keep ledgers readable after partial runs.
- **Why:** one flaky platform API or token must not blind the operator to every other channel.
- **Gaps:** no retry/backoff policy for platform API 5xx/429 responses; no health endpoint; the
  error strings are human-readable rather than structured.

## 6. Human-in-the-loop safety

- **Current state:** production has mandatory human gates G1 (script/look/characters), G2
  (images), G3 (voice), G4 (final cut + QA), G5 (upload / "one go for all platforms"). Promo
  comments default to `requireApproval: true`. Account creation is manual by design (platform
  ToS, captcha/SMS). AI-generated content is disclosed on upload. Uploads are explicit CLI
  commands, never a background job.
- **Why:** publishing is public and irreversible in effect; platform ToS prohibit automated
  account creation; the operator owns the brand voice.
- **Gaps:** gates are enforced by skills/rules and review discipline, not by hard technical
  interlocks; a script bypassing the skill could publish without a gate.

## 7. Performance

- **Current state:** collectors run platforms in parallel per channel; TikTok fan-out is bounded
  with `mapLimit` (concurrency 4); dashboard stats cached 60 s; page is dependency-free vanilla
  JS/CSS (tiny payload, no build step); tests run in seconds per workspace.
- **Why:** dashboard needs to feel instant for one user while respecting platform limits.
- **Gaps:** full stats refresh can take seconds (sequential platform pagination); page re-renders
  entire sections; no streaming/progressive loading.

## 8. Portability & platform support

- **Current state:** primary OS is Windows 11 (operator machine); CI runs the full check on
  Ubuntu and Windows. Node 22 (`.nvmrc`, `engines`), ESM, TypeScript strict, tsx for running TS,
  Remotion + ffmpeg for video, Playwright-core CDP for browser automation. Paths are handled with
  `node:path`/posix helpers; line endings are pinned to LF via `.gitattributes`. All packages share
  one root `node_modules` through npm workspaces.
- **Why:** the operator works on Windows; an OSS showcase must stay CI-verifiable on Linux too.
- **Gaps:** channel upload tools drive local Chrome installs (default Windows paths); browser
  automation depends on local Chrome + logged-in profiles; no macOS CI job.

## 9. Maintainability & agent-friendliness

- **Current state:** one workspace per concern (`apps/dashboard`, `packages/platforms`, channels);
  small focused modules with subpath imports; ~100 test files across workspaces plus hook tests;
  Biome lint/format; spec → plan → TDD workflow in `docs/superpowers/`; OKF-v0.3 wikis with
  machine validation; scoped rules and skills in `.claude/` (including the channel-neutral
  `episode-factory` skill with gates G1–G5); ADRs in `docs/architecture/decisions/`.
- **Why:** code is mostly written and maintained by AI agents; clear structure and fast
  verification keep agent changes safe and cheap.
- **Shared pipeline:** the episode pipeline lives once in `packages/pipeline`; channel and
  platform upload tools live in `packages/platforms/tools`; channels supply a
  `pipeline.config.ts` (format limits + brand templates) and keep only their Remotion look and
  channel-specific features. Duplicate copies were removed and behaviour is covered by
  format-variant tests per channel.
- **Gaps / known tech debt:** the dashboard server is hand-rolled `node:http` without a framework;
  `page.js` is plain ES5-style code; some historical specs reference pre-monorepo paths; the
  Remotion look components themselves are still separate per channel (intentional).

## 10. Observability

- **Current state:** dashboard surfaces per-platform errors and warnings; collectors return
  `warnings[]`; LLM cost is recorded in `cost.jsonl`; reply decisions are in `history.jsonl`;
  release runs write intent/result records; QA produces a pass/fail report; CI logs are the main
  build signal; the security hook records audit markers per commit in the git dir.
- **Why:** for a solo operator, visible failures and auditable ledgers matter more than metrics
  infrastructure.
- **Gaps:** no structured logging or log aggregation; no metrics/tracing; cost ledger only covers
  comment suggestions, not image/voice generation APIs.

## 11. Extensibility

- **Current state:** adding a channel is data-driven for the dashboard — discovery picks up any
  folder under `channels/<slug>/` with `channel.json` with zero code changes. For production,
  `npm run channel:new -- <slug> "<Name>"` generates a complete workspace from
  `templates/channel/`: `package.json` scripts pointing at the shared CLIs/tools,
  `pipeline.config.ts`, the neutral look on `@youtube-factory/pipeline/look`, a valid
  `docs/wiki/`, a 4-second dry-run sample and neutral avatar/banner; it refuses existing folders
  and leaves nothing behind on failure. `npm run test:new-channel` proves create → typecheck →
  tests → `episode:new` → `dry-run` in a temporary channel and removes only that folder. Wiki
  bundles are discovered by directory. Platform activation is a status switch in `channel.json`.
- **Why:** new channels should start cheap without duplicating pipeline code or needing accounts
  before the first preview.
- **Gaps:** the template produces a single neutral default look, so a distinct design still needs
  edits in `src/render/`; new platforms require a collector module + UI wiring.

## 12. Legal & compliance

- **Current state:** audio assets are CC0 / public domain with per-file provenance in `SOURCES.md`;
  unauthorised web images and raw/derived media are not in git; code is MIT, channel creative
  content is reserved (see README); AI-generation disclosure is part of the upload checklists;
  account creation and captcha/SMS verification stay manual to respect platform terms.
- **Gaps:** no automated dependency-license audit beyond Dependabot; AI platform terms are
  reviewed manually, not tracked in a register.
