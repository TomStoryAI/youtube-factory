# Channel Pipeline Dedup — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Merge the duplicated, drifted episode pipeline and upload tools of the three channels into one shared package `packages/pipeline`, driven by a small per-channel `pipeline.config.ts`, without changing channel behaviour.

**Architecture:** `packages/pipeline` (`@youtube-factory/pipeline`) owns every channel-agnostic module: audio, captions, episode schema/plan/timeline/scaffold/paths/status/build/ownership/preview/scenes/shot-sheet, images, qa, upload sheet, wiki validator, generic CLIs and upload/CDP tools. A `createPipeline(config)` factory binds format limits and brand templates from `channels/<slug>/pipeline.config.ts`. Channels keep their look (`src/render/**`), channel-specific features (promo, instagram, stats, wiki-check, evidence, channel helper scripts) and content.

**Tech Stack:** TypeScript ESM, tsx, vitest, zod, Remotion, npm workspaces.

**Spec:** `docs/superpowers/specs/2026-12-21-public-showcase-design.md` (§ 6 Channel pipeline dedup)

## Global Constraints

- Channel behaviour must not change: all existing channel tests keep passing with their real format numbers (`pumper-papst`: max 180 s, target 55–180 s, 14–26 shots, no loop-back; `wissens-walter`: max 55 s, target 25–55 s, 8–26 shots, 0.8 s loop-back; `deepbuildlab`: max 40 s, target 25–40 s, 8–18 shots, 0.8 s loop-back, scenes enabled).
- No channel-specific brand strings or limits inside `packages/pipeline` implementation files; they live in `channels/<slug>/pipeline.config.ts`.
- Shared CLIs keep working from the channel folder (`cd channels/<slug> && npm run …`), resolving the channel root from `process.cwd()` and loading `pipeline.config.ts` from it.
- Shared tools resolve the channel folder from `CHANNEL`/cwd, not `import.meta.dirname`.
- No duplicated module left behind in two channels: diff/hash check at the end.
- `npm run check` (typecheck, lint, tests, hook tests, wiki:check) green after every task.

## Review Focus

- Episode JSON from pumper-papst (no loop-back) must not gain a loop shot; wissens-walter and deepbuildlab must still append the 0.8 s loop-back shot.
- `parsePlan` accepts 14 shots for pumper, rejects 13; accepts 69 s for pumper, rejects 56 s for wissens-walter; rejects 41 s for deepbuildlab.
- Deep Build Lab scene shots (`source: scene`) validate and render; pumper/wissens-walter reject scene fields.
- Upload tools must use each channel's own CDP port/profile/account from `channel.json` (no hardcoded 9231/`@pumperpapst`).
- Tool scripts started from `channels/<slug>` still find `channel.json`, `.secrets` and `content/` after moving to `packages/pipeline/tools`.
- Whisper transcription uses `de` for pumper/wissens-walter and `en` for deepbuildlab.

---

### Task 1: Pipeline package skeleton + config contract

**Files:**
- Create: `packages/pipeline/{package.json,tsconfig.json,vitest.config.ts,config.ts,config.test.ts}`
- Modify: root `package.json` (workspace glob already covers `packages/*`; add `@youtube-factory/pipeline` dependency to channels)

**Interfaces:**
- `export interface PipelineConfig { slug; brand: BrandConfig; format: FormatConfig }`
  with `FormatConfig { maxEpisodeSec; targetDuration:{min,max}; planShots:{min,max}; motions: MotionType[]; loopBackSeconds; scenes: boolean; defaultTargetDuration: number; defaultImageOptions: number; defaultMusicGainDb?: number; whisperLanguage: string }`
  and `BrandConfig { name; language; episodeLabel; scaffold(input): { script: string; spokenScript: string }; buildUploadSheet(plan): string }`.
- `export async function loadPipelineConfig(root = process.cwd()): Promise<PipelineConfig>` imports `resolve(root,'pipeline.config.ts')` via `pathToFileURL`.

- [ ] **Step 1:** Create package manifest (`name: @youtube-factory/pipeline`, `exports: {"./*":"./*.ts"}`, deps used by moved modules: `@remotion/captions`, `@remotion/install-whisper-cpp`, `@remotion/renderer`?, `sharp`, `yaml`, `zod`; devDeps like other packages). Add `pipeline.config.test.ts` asserting `loadPipelineConfig` loads a temp config.
- [ ] **Step 2:** Add `typecheck`/`test` scripts, run `npm install`, `npm run check` green.
- [ ] **Step 3:** Commit.

### Task 2: Move shared library modules (audio, captions, images, qa, upload, wiki, contact)

**Files:** copy from `channels/wissens-walter/src/{audio,captions,images,qa,contact}` and `upload/sheet.ts` + tests into `packages/pipeline/`; copy wiki validator from `channels/pumper-papst/src/promo/wiki.ts` + tests (compare with `channels/deepbuildlab/src/wiki/validate.ts`, keep the superset); update imports.

**Interfaces:** modules keep their current exports; parameterised ones:
- `buildUploadSheet(plan, brand)` (uses `brand.buildUploadSheet`).
- `qa`/`dry-run` take `maxDurationSec` from config/pipeline.
- `transcribeEpisode` gains `language?: string` (from config).

- [ ] Move files with `git mv`/copy, rewrite imports, move tests to pipeline (merge pumper/ww test copies into one).
- [ ] Parameterise upload sheet + qa + transcribe language; tests cover both variants.
- [ ] Channel code still on old copies → check green → commit.

### Task 3: Move episode core (paths, schema, plan, timeline, scaffold, status, build, ownership, preview, scenes, shot-sheet) + `createPipeline(config)`

**Files:** from wissens-walter + deepbuildlab additions; `packages/pipeline/episodes/*`; tests.

**Interfaces:**
- `createPipeline(config: PipelineConfig)` returns bound `{ parsePlan, checkPlanFiles, parseEpisode, assertEpisodeOwnership, buildTimeline, buildScaffold, ... }` or module functions accept `config`/options parameter (pick one, consistent).
- Schema rules from config: duration caps, motions, scenes optional (deepbuildlab only), `source` shot validation.
- Timeline `loopBackSeconds` from config (0 disables loop-back).
- Scaffold templates come from `brand.scaffold`.
- `paths.ts`: union fields (`stillsDir`, `previewManifest`, `shortlist` optional) as used by channels' CLIs/tests.

- [ ] Write config-driven tests for the three format variants (pumper/ww/dbl) first; move implementations; update pipeline-internal tests; remove channel duplicates as channels migrate.
- [ ] Commit.

### Task 4: Move generic CLIs to `packages/pipeline/cli`

**Files:** `episode-new`, `episode-check`, `episode-prompts`, `episode-voice`, `episode-captions`, `episode-timeline`, `episode-build`, `episode-upload`, `episodes-status`, `mix`, `qa`, `transcribe`, `dry-run`, `prepare-assets`, `contact-sheet`, `pick`, `episode-images`, `episode-assets`, `episode-contact`, `whisper-input` (as applicable across channels) + their tests.

- Shared CLI bootstrap: `const { config, root } = await loadPipelineContext()` (cwd + pipeline.config.ts) before running.
- Channel `package.json` scripts point to `tsx ../../packages/pipeline/cli/<cmd>.ts` (still run from channel cwd).
- Channel-specific CLIs stay: pumper `comments-*`, `promo-*`, `episode-instagram`, `instagram-auth`, `episode-success`, `promo-wiki-check`; dbl `wiki-check` (uses pipeline validator), `episode-assets`/`episode-contact` if dbl-specific; ww nothing extra.
- Commit.

### Task 5: Move shared tools (uploaders, CDP, channel setup, asset scripts)

**Files:** `channels/wissens-walter/tools/{youtube-upload,instagram-upload,tiktok-upload,channel,gemini-cdp}` + `fetch-sfx.mjs`, `captions-from-elevenlabs.mjs`, `build-picked-html.mjs`, `prepare-episode-images.mjs` → `packages/pipeline/tools/`; resolve channel root from `process.cwd()`/`CHANNEL` env; merge pumper's `post-release.mjs` (make channel-agnostic or keep in pumper with shared config); keep dbl `tools/evidence/**` in channel.

- Add `pumper-papst/channel.json` fields needed by shared `platformSession` (`youtube.useSharedGoogleProfile:false`, keep `cdpPort:9231`, `profileDir`).
- Update channel `package.json` tool scripts to new paths.
- Tools tests (`tools/**/*.test.mjs`) move/run from pipeline.
- Commit.

### Task 6: Channel migration + duplicate removal

**Files:**
- `channels/pumper-papst`: delete shared `src/{audio,captions,contact,episodes,images,qa,upload}` + shared CLIs + shared tools; add `pipeline.config.ts` (180 s, 55–180, 14–26, no loop-back, German preacher brand templates); keep `src/{render,instagram,promo,stats}`, channel CLIs, `tools/youtube-upload/post-release.mjs`.
- `channels/wissens-walter`: delete shared src dirs/tools; add `pipeline.config.ts` (55 s, 25–55, 8–26, loop-back 0.8, German Walter templates); keep `src/render` (+AmbientLayer), `src/cli/whisper-input`? (moved), ww-only brand scripts.
- `channels/deepbuildlab`: delete shared src dirs/tools; add `pipeline.config.ts` (40 s, 25–40, 8–18, loop-back 0.8, scenes, English brand templates, whisper `en`); keep `src/render/**` (incl. scenes), `src/wiki`? replaced by pipeline validator, `tools/evidence/**`, channel-specific CLIs.
- Move channel tests for format/brand to channel level (using its config) or pipeline tests with explicit config; `episode-001.test.ts` stays per channel.

- [ ] Migrate wissens-walter first (reference), check green.
- [ ] Migrate pumper-papst, check green.
- [ ] Migrate deepbuildlab, check green.
- [ ] Duplicate check: no file hash shared between channel `src`/`tools` trees beyond channel-specific config/render; `npm run check` green on all workspaces.

### Task 7: Docs + final verification

- Update `README.md`, `docs/architecture/overview.md`, `non-functional.md` (remove "known tech debt: duplicated channel pipelines"), `CONTRIBUTING.md`, channel READMEs, `AGENTS.md` workspace map.
- Run `npm ci && npm run check`; dashboard smoke; commit; then Plan 3 (history rewrite & publish).
