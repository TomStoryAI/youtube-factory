# Repository Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate code from editorial artifacts: one owner-first folder per episode (`episodes/<id>-<slug>/` with human files on top and machine output under `work/`), channel content in `content/`, derived output in `build/`, whisper cache in `.cache/whisper/`.

**Architecture:** `src/episodes/paths.ts` becomes the single path contract. Human files (`script.md`, `spoken.md`, `prompts.md`, `upload.md`, `final.mp4`) sit at the episode root; machine files (`plan.json`, `episode.json`, `captions.json`, shots, audio) sit under `work/`. Manifest asset paths keep the logical `public/` prefix; `build/public/` is the physical Remotion public dir (`Config.setPublicDir('build/public')`) and `stagedPath()` maps `public/...` → `build/public/...` for ffmpeg. `prompts.md` is the editable source of prompt text and is synced into `plan.json` before plan-consuming stages.

**Tech Stack:** TypeScript, Node, Vitest, Remotion 4, tsx, zod.

**Spec:** `docs/superpowers/specs/2026-12-15-repo-restructure-design.md`

## Global Constraints

- Windows 11, forward-slash relative paths in all manifests and path helpers.
- Only `prompts.md` edits may overwrite `plan.json` prompt fields automatically; other plan fields stay in `plan.json`.
- No destructive loss of existing episode 001/002 assets or upload sheets.
- Every existing test must pass after migration; add tests for new paths and prompt sync.

## Review Focus

- Human edits `prompts.md` but a later stage overwrites them: stages that use prompts must sync first and never overwrite an existing `prompts.md` without `--force`.
- `public/...` logical manifest paths vs `build/public/` physical files: mix/render/prepare must agree or ffmpeg cannot find audio.
- Old episode folders without a slug or plan (001 has only `episode.json`, dry-run): resolution must work from folder scan.
- Prompt sheet malformed/removed shot or missing style suffix: sync must fail loudly with the shot id.
- Files left behind at old root locations after migration: verify old dirs are gone and ignored caches moved.

---

### Task 1: New path contract and resolution

**Files:**
- Modify: `src/episodes/paths.ts`
- Test: `src/episodes/paths.test.ts`

**Interfaces:**
- Produces: `episodePaths(id, slug, root='')` with fields `id, slug, dir, workDir, script, spokenScript, prompts, plan, manifest, captions, shortlist, shotsDir, rawShots, pickedShots, contact, rawVo, vo, audioDir, voDir, musicDir, sfxDir, outVisual, final, upload`; `resolveEpisodeFolder(id, root=''): string`; `resolveEpisodeSlug(id, root=''): string`; `stagedPath(publicPath: string): string` (`public/x` → `build/public/x`).

- [ ] Test: folder `episodes/001-die-arche-des-bizeps`, human files at root, work files under `work/`, `outVisual: 'build/out/001-visual.mp4'`, `final: 'episodes/001-die-arche-des-bizeps/final.mp4'`, `stagedPath('public/x') === 'build/public/x'`; `resolveEpisodeSlug` finds slug from folder name `<id>-<slug>` and throws for unknown id.
- [ ] Implement, run paths test.

### Task 2: Pipeline modules on new paths

**Files:**
- Modify: `src/episodes/scaffold.ts`, `plan.ts`, `timeline.ts`, `ownership.ts`, `schema.ts`
- Modify: `src/images/prompts.ts`; Create: `src/images/prompt-source.ts`
- Test: existing tests + new `src/images/prompt-source.test.ts`

**Interfaces:**
- `loadPlan(id, root='.')` reads `episodes/<folder>/work/plan.json` via `resolveEpisodeFolder`.
- `episodePaths`-based paths in scaffold (`content/bible/look.md`, `content/library/audio/...`, copies into `work/audio/...`), timeline (`public/` + `paths.pickedShots` / `paths.sfxDir`), ownership (`public/${paths.pickedShots}/`, `public/${paths.audioDir}/`, `${paths.workDir}/`), schema (`image` must start with `public/`).
- `parsePromptSheet(markdown): Map<string,string>`, `applyPromptSheet(plan, markdown): { plan, changed: string[] }`; `syncPromptsFromSheet(plan, paths, root='.'): { plan, changed }` writes updated plan.json when changed; `refreshPromptSheet(plan, paths, root='.')` syncs then renders sheet; new CLI `src/cli/episode-prompts.ts` (`npm run episode:prompts -- <id> [--force]`).
- `episode-check.ts` and `episode-images.ts` sync `prompts.md` into plan before use; `prompts.md` path is `paths.prompts` (never overwrite existing without `--force`).

- [ ] Update tests to new paths; add prompt sheet parse/apply/sync tests.
- [ ] Implement modules; run `npm test`.

### Task 3: CLIs, tools, config, status

**Files:**
- Modify: `src/cli/*.ts` (contact-sheet, pick, prepare-assets, mix, qa, dry-run, episode-*, transcribe), `src/captions/transcribe.ts` (`.cache/whisper`, spoken fallback), `src/upload/sheet.ts`, `src/render/Root.tsx`, `remotion.config.ts` (`Config.setPublicDir('build/public')`), `tools/*.mjs`, `tools/gemini-cdp/*`
- Create: `src/cli/episodes-status.ts` + `src/episodes/status.ts` (new `npm run episodes`)
- Modify: `package.json`, `.gitignore`
- Move: `episodes/001/episode.test.ts` → `src/episodes/episode-001.test.ts` importing `../../episodes/001-die-arche-des-bizeps/work/episode.json`

**Interfaces:**
- `episode-build.ts` mixes with `stagedPath(episode.vo)`, `stagedPath(episode.music.file)`, `stagedPath(sfx.file)`; `prepareAssets` copies working source (`workingPath(publicPath)`) to `stagedPath(publicPath)`; outputs `paths.final`.
- `shotgen.mjs`, `build-picked-html.mjs`, `captions-from-elevenlabs.mjs`, `fetch-sfx.mjs` resolve episode folder `<id>-*` and use `work/` paths; `shotgen.mjs` prefers prompt text from `prompts.md`.
- `npm run episodes` prints table: id, title, next gate/stage.

- [ ] Update, then run `npm test`.

### Task 4: Update docs and migrate existing artifacts

**Files:**
- Modify: `.claude/skills/pumper-papst-factory/SKILL.md`, `tools/gemini-cdp/README.md`
- Move/rewrite artifacts: `content/`, `episodes/001-die-arche-des-bizeps/`, `episodes/002-broses-und-die-kreatinisierung-der-muskeln/`, `episodes/dry-run/work/`, `.cache/whisper/`, `build/qa/review-frames/`
- Rewrite manifests/plans for 001, 002, dry-run to new asset paths; regenerate 002 `prompts.md` from new code; delete stale root dirs (`audio/`, `shots/`, `scripts/`, `upload/`, `bible/`, `channel/`, `out/`, `renders/`, `public/`, `.whisper/`, `.review-frames/`).

- [ ] Move files with `mv`; update JSON; run `npm test`, `npm run episode:check -- 002`, `npm run episodes`, and dry-run/smoke path checks.
