# Pumper Papst — Repository Restructure — Design

**Date:** 2026-12-15
**Status:** Approved (human approved "just as you said" 2026-12-15)

## Intent

Separate code from editorial artifacts, and shape the repository around the
human's actual workload in the Pumper Papst factory: writing/reviewing the
script, reviewing the shot prompts, and approving picks/voice/cut/upload.
Everything a video needs should live in one episode folder; everything the
pipeline produces should sit in one `work/` drawer inside it or in `build/`.

## Goals

- One folder per episode, named `<id>-<slug>`, self-describing in a listing.
- Human-owned files at the top of each episode folder: `script.md`,
  `spoken.md`, `prompts.md`, `upload.md`, `final.mp4`.
- Machine intermediates under `episodes/<id>-<slug>/work/`.
- Channel-wide editorial content under `content/`: `bible/`, `voice.md`,
  `channel/`, `library/audio/{music,sfx}`.
- Code stays at the root (`src/`, `tools/`, configs, `docs/`, `.claude/`).
- Derived/regenerable output under `build/` (Remotion staging `build/public/`,
  silent renders `build/out/`, review frames `build/qa/`), gitignored.
- Whisper binaries/model under `.cache/whisper/`, gitignored.
- `prompts.md` becomes the editable source for shot prompt text: the pipeline
  syncs edits back into `work/plan.json`; `--force` on the prompt CLI refreshes
  metadata while preserving prompt text.
- `npm run episodes` prints a status table (stage, next action) for all
  episodes.

## Non-goals

- Changing the creative pipeline or factory gates.
- Rewriting the old episode manifests' timing/captions content.
- Keeping the old `public/` staging directory at the root.

## Approaches

- **A (chosen): owner-first episode package.** Merge all per-episode data into
  `episodes/<id>-<slug>/` with a `work/` subfolder, channel content under
  `content/`, derived output under `build/`. Cost: path module, CLIs, tools,
  tests, skill doc, plus a one-time migration of episodes 001, 002, dry-run.
- **B: prefix-only `content/`.** Cheap, but episode files stay scattered — fails
  "everything in one look".
- **C: hygiene only** (move caches). Does not solve separation.

## Key calls

- Manifest asset paths keep their logical `public/...` prefix (Remotion
  `staticFile` strips it); physical staging lives in `build/public/`
  (`remotion.config.ts` `Config.setPublicDir('build/public')`). A helper maps
  logical `public/...` to physical `build/public/...` for ffmpeg/mix.
- `prompts.md` lives at the episode root and is the source of prompt text when
  present. `episode:check` and `episode:images` sync it into `plan.json` before
  using the plan. `shotgen.mjs` also reads prompt text from `prompts.md`.
- The final deliverable is `episodes/<id>-<slug>/final.mp4` (gitignored).
- Episode folders are resolved by scanning `episodes/` for `<id>` or
  `<id>-*`, so `resolveEpisodeSlug` no longer needs to read plan/manifest first.
- `episode:new` creates the episode folder, `work/` subfolders, and `build/out`.
