# Task: fix the release bugs, then make new channels easy to create

You are working in the repo `E:\Programmieren\youtube`, a TypeScript/Node 22 npm-workspaces monorepo that produces YouTube Shorts.

**Goal:** `npm run channel:new -- my-channel "My Channel"` creates a channel that renders a sample video without any accounts. Existing channels keep their look and behaviour.

**Already decided:** one repo. The real channels stay in it as examples.

**Known baseline (commit `0d3b994`):** a clean clone passes `npm ci` and `npm run check`. With only the Remotion path corrected, the Pumper Papst sample video rendered.

## Setup
```bash
cd E:/Programmieren/youtube
git worktree add ../youtube-boundaries -b refactor/channel-boundaries main
cd ../youtube-boundaries
npm ci
npm run check
```
Work only in `../youtube-boundaries`. Read `AGENTS.md` first. `ffmpeg` and `ffprobe` must be on `PATH`.

## Rules
- The original folder holds unfinished work. Don't edit, stash, commit or clean anything there.
- Never run a real upload, comment post, login or `channel:setup`.
- Never open, print, copy or move `.secrets/`. Never push.
- For each task: write a failing test, implement, run `npm run check`, then make one conventional commit.
- Use `git mv` for moves. Commit moves separately from behaviour changes.
- If the code differs from this document, stop and report it. Don't guess.
- At each **STOP**, report the commands you ran, their real results and any open problems. Then wait for my answer.

## Task 0: Record the design
- Save this document as `docs/superpowers/plans/2026-12-22-channel-boundaries.md`.
- Write a short spec in `docs/superpowers/specs/2026-12-22-channel-boundaries-design.md`. Cover the options: A, patch only; B, reshape inside one repo (chosen); C, split into two repos. B fixes the unclear boundaries without the cost of maintaining two repos.
- Add `docs/architecture/decisions/0008-platforms-package-and-channel-template.md`. It replaces the package naming in ADR 0002.

# Phase 1: Bugs

## Task 1: Uploads always use the right channel
**Problem:** `packages/pipeline/tools/channel/config.mjs:36` defaults to `wissens-walter`, whatever folder you run from. A Pumper Papst upload therefore gets Wissens-Walter's settings.

- Add `resolveChannelSlug({ slug, env, cwd })` to that file. Order: explicit slug, then `CHANNEL`, then the `channels/<slug>` folder containing `cwd`. Otherwise throw and list the valid slugs.
- Remove `DEFAULT_CHANNEL` and every `'wissens-walter'` default in `tools/channel/cli.mjs`.
- In the YouTube, Instagram and TikTok `upload.mjs`, take the channel from `cwd`. Stop if `CHANNEL` names a different one, because the episode is read from `cwd`.
- YouTube: stop if `upload.json` has a `channelId` that differs from `channel.json`.
- TikTok: `detectAccount` returns the configured name without checking the page. Make it read the logged-in profile and stop on a mismatch. If it can't tell, print a clear warning.
- TikTok: stop if `content/tiktok/config.json` and `channel.json` name different accounts.

**Tests (no browser):** every channel folder and a nested folder resolve correctly; the repo root throws; a `CHANNEL` conflict throws; account mismatches throw.

## Task 2: Chrome profile paths work
**Problem:** `channel.json` contains `%TEMP%\...`, but nothing expands it, so Chrome gets the literal text.

- Expand `%NAME%` in `platformSession()` for every `profileDir`. Throw if the variable is missing.
- On Linux and macOS, map `%TEMP%` to `os.tmpdir()`.

**Tests:** expansion, missing variable, and environment overrides still winning.

## Task 3: Rendering works after a normal install
**Problem:** `packages/pipeline/episodes/build.ts:1` and `packages/pipeline/cli/dry-run.ts` look for Remotion inside the channel folder, but npm installs it at the repo root.

- Add one `remotionCli(root)` helper. Resolve `@remotion/cli/package.json` with `createRequire` from the channel folder, then use its `bin.remotion`. Use the helper in both files.
- Pass `renderEntry` and `compositionId` from `pipeline.config.ts`. Both are ignored today.
- `dry-run.ts` hardcodes a 55 s limit, so Pumper Papst's 58 s sample fails. Use `config.format.maxEpisodeSec`.
- `build.test.ts` expects the wrong path. Replace that test and check that the resolved file exists.
- Pumper Papst's `render` script calls `src/cli/prepare-assets.ts`, which no longer exists. Remove the script.

**Done when:** `npm run dry-run` passes in `channels/pumper-papst`. It takes about 3 minutes.

**STOP 1: wait for my review. I may merge Phase 1 alone.**

# Phase 2: Clear boundaries
**Allowed imports:** `pipeline` imports neither `platforms` nor channels. `platforms` may import `pipeline`. The dashboard and channels may import both.

## Task 4: Rename `factory` to `platforms`
- Run `git mv packages/factory packages/platforms`. The package becomes `@youtube-factory/platforms`.
- Update the dashboard, Pumper Papst imports, lockfile, `.claude/rules`, `.github`, README files, `AGENTS.md`, `CONTRIBUTING.md` and `docs/architecture`. Leave old specs and plans alone.
- Update `repo:packages/factory/...` sources in the wiki.
- If tokens are missing from `packages/platforms/.secrets` but present in `packages/factory/.secrets`, show an error naming both paths. Don't move them.

## Task 5: Put all platform code in `platforms`
- Move `channel`, `youtube-upload`, `instagram-upload` and `tiktok-upload` from `packages/pipeline/tools` to `packages/platforms/tools`. Leave `gemini-cdp` and `fetch-sfx` in `pipeline`.
- Update channel scripts, `post-release.mjs`, skills and tool READMEs.
- Declare what each package really uses. `platforms` needs `sharp`, `zod` and `@youtube-factory/pipeline`. Check `playwright-core` in both.
- `channels/discover.ts` and `tools/channel/config.mjs` must share the same slug and root logic.

## Task 6: Move shared features out of Pumper Papst
- Move `src/instagram`, `src/promo`, `src/stats/success.ts`, their tests and matching `src/cli` files into `packages/platforms`. Drop the one-line re-export files.
- Replace the `@pumperpapst` texts with the account from `channel.json`.
- Keep the npm script names and all `content/` and `.secrets/` paths.
- Leave `post-release.mjs`, `prepare-episode-images.mjs`, brand tests and `src/render` in the channel.

## Task 7: One wiki check, and enforced boundaries
- Add `packages/pipeline/cli/wiki-check.ts`, which checks `wiki/` and every channel wiki. Call it from the root `wiki:check` and delete both channel versions.
- Also check that `repo:` sources exist. Fix stale ones, such as those in `wiki/timeline-und-overlays.md`.
- Add a test that fails on forbidden imports, on `../../packages/` imports from channel TypeScript, and on real channel names in shared non-test code.

**STOP 2: wait for my review.**

# Phase 3: Creating a channel

## Task 8: Simple default look
- Add `packages/pipeline/look/` with episode, shot, captions, overlays and `createRoot(theme)`. The theme covers colours, font and caption position.
- Start from `channels/wissens-walter/src/render`, without `AmbientLayer` and its brand colours.
- Add JSX support and the React/Remotion dependencies to the package.
- Don't move the three existing channels onto it.

## Task 9: Template and generator
- Create `templates/channel/` with:
  - `package.json`, `pipeline.config.ts`, Remotion/TypeScript/Vitest config, `.gitignore` and README
  - `src/render/index.ts`, look and voice notes, and a valid `docs/wiki/`
  - a 4-second `episodes/dry-run` sample with captions
- Change the root workspaces to `channels/*`. `channels/pysio` has no `package.json`, so confirm npm skips it.
- Add the root script `channel:new -- <slug> "<Name>" [--language en] [--handle x]`. Validate the slug, refuse existing folders, and leave nothing behind on failure.
- Don't write absolute paths into `channel.json`: omit `profileDir` so the default applies. All platforms start as `todo`.
- Allow any language code in `BrandConfig.language`, not just `de` and `en`.
- Generate a neutral avatar and banner from the name and theme. Move the walrus artwork to `channels/wissens-walter/tools/`.
- `channel:assets` must not overwrite existing images without `--force`.
- Finish by printing the next steps: `npm install`, `cd channels/<slug>`, `npm run dry-run`.

## Task 10: Prove it in CI
- Add `npm run test:new-channel`. It creates a temporary channel, type-checks it, runs its tests, `episode:new` and `dry-run`, then removes only that folder.
- Refuse to start if the temporary folder already exists.
- Run it as a separate Linux CI job, in parallel with `check`.

**STOP 3: wait for my review.**

# Phase 4: Documentation

## Task 11: Newcomer path
- Put "Create your channel" at the top of the README: install, create, preview, edit the look, connect accounts.
- Mark the existing channels as examples whose creative content may not be reused.
- Add a short, neutral `.claude/skills/episode-factory/SKILL.md` with human approval gates G1–G5. Keep the Pumper Papst skill for its own rules.
- Update the architecture overview and the "no generator" gap in `docs/architecture/non-functional.md`.

## Task 12: Neutral shared wiki
**STOP 4: ask before moving anything.** Propose these moves:
- To Pumper Papst: `growth-007`, `analyse-2026-12-20`, `marketing-100k`, `own-comments`
- To Wissens-Walter: `format-strategy`

After approval, move them, fix links, and update each index and log.

# Final checks
- In a fresh clone, `npm ci`, `npm run check` and `npm run test:new-channel` pass.
- `npm run dry-run` passes in Pumper Papst.
- Without opening a browser, each channel's upload settings show its own account, port and profile.
- Report every command and its result, including failures and anything you skipped.

# Only I do these
- Merge, push, move `.secrets/`, and run real uploads.
- Remove the manual `@remotion` link in `channels/wissens-walter/node_modules`.
- Build an existing Wissens-Walter episode, which needs local media.

# Not included
Splitting the repo, redesigning existing looks, dashboard changes beyond imports, and code-enforced approval gates.

Start with Setup, then Task 0 and Phase 1. Stop at STOP 1.

Your part:
- Until Phase 1 is merged: before any Pumper Papst upload, set CHANNEL=pumper-papst and open Chrome with the right profile yourself.
- Before merging: commit your current work. Expect conflicts in wiki/index.md and wiki/log.md.
- Right after merging Phase 2: move packages/factory/.secrets to packages/platforms/.secrets and run npm install
