# YouTube Factory — Monorepo Restructure — Design

**Date:** 2026-12-21
**Status:** Draft (awaiting human approval)
**Decided by human:** GitHub repo = existing `TomStoryAI/pumper-papst` renamed to `youtube-factory` (approach A, history kept). No `git subtree` — `youtube-factory` and `pysio` are brought in with plain commits, their local histories do not need to be carried over.

## Intent and why

Everything we do with YouTube should live in one repository: one git history, one
GitHub remote, one shared wiki with the learnings (hooks, what works, release and
platform knowledge), and all channels side by side. Today the work is spread over
separate folders, three separate local git repositories, one of which is on GitHub,
plus untracked projects. The dashboard / upload mechanism should later be developed
centrally and generically; this restructure is the foundation for that.

The next channel, **DeepSeeker**, is built on these learnings after the restructure
(separate step, not part of this design).

## Current state (verified 2026-12-21)

```text
<repo>\          (no git repo at root)
  pumper-papst/                    git repo, branch main, remote TomStoryAI/pumper-papst (private);
                                   30 uncommitted changes (wiki pages, episodes 008/009, content ledgers)
  youtube-factory/                local git repo, no remote, clean; shared dashboard/stats/comments code;
                                   node_modules = junction -> pumper-papst/node_modules
  pysio/                           local git repo, no remote; untracked docs/superpowers + 4 GB art experiments
  wissens-walter/                  NO git repo; ~964 MB (cache/build/final.mp4); node_modules junction;
                                   src is a drifted copy of pumper-papst/src
  pysio-archive-2026-12-18/        no git; old Remotion experiments (~360 MB + node_modules)
  .chrome-profiles/                418 MB logged-in Chrome profiles — never in git
  confluent.png, findr-page.png    stray root screenshots
  .secrets/ in pumper-papst and youtube-factory (tokens/OAuth client) — never in git
```

Total ~17 GB on disk; only text/code plus a few small kept binaries belong in git
(pumper-papst currently tracks 514 files, well under 100 MB).

Shared knowledge today: `pumper-papst/docs/wiki/factory/*.md` (15 OKF pages:
hooks, marketing-100k, analyse-2026-12-20, growth-007, lessons, multi-platform-release,
tiktok-release, own-comments, sound-design, gemini-bilder, timeline-und-overlays,
charakter-referenzen, skript-wiederholungen, context-und-token-sparen, index), plus
`wissens-walter/docs/format-strategy.md` and `wissens-walter/research/channel-automation.md`.
pumper-papst's own `docs/wiki/` (Humor-Wiki: voice/gags/characters/rules/episodes/decisions)
is an OKF v0.3 bundle validated by `src/promo/wiki.ts` (`npm run promo:wiki-check`).
`youtube-factory/src/comments/suggest.ts` reads `docs/wiki/voice|rules` from the channel
and `docs/wiki/factory/own-comments.md`.

`youtube-factory` discovers channels as siblings of the factory folder
(`resolve(FACTORY_ROOT, '..')`); in the monorepo they move under `channels/`.

## Goals

- `<repo>\` is the single git repository, branch `main`, remote
  `TomStoryAI/youtube-factory` (renamed from `TomStoryAI/pumper-papst`, private).
- No nested git repositories remain (`pumper-papst/.git`, `youtube-factory/.git`,
  `pysio/.git` are gone as separate repos).
- pumper-papst's git history continues as the monorepo's history (its files are moved to
  `channels/pumper-papst/`). `youtube-factory`, `pysio` and `wissens-walter` are added
  with plain import commits — **no git subtrees**, their old local histories are not
  carried over.
- Top-level shared wiki `wiki/` (own OKF v0.3 bundle) holding the moved factory pages and
  the two wissens-walter knowledge docs. Each channel keeps its own `docs/wiki/` and links
  to the shared wiki.
- Target layout:

```text
youtube/
  README.md                      what this repo is, layout, channels, commands, wiki pointer
  package.json                   root convenience scripts (dashboard, test, wiki:check)
  .gitignore                     repo-wide ignores
  .claude/                       merged from pumper-papst + wissens-walter: hooks (security
                                 audit gate), settings.json, skills (pumper-papst-factory,
                                 pumper-papst-promo) with updated paths
  wiki/                          shared knowledge (OKF v0.3 bundle)
    index.md  log.md
    hooks.md  marketing-100k.md  growth-007.md  lessons.md  eigene-kommentare.md
    multi-platform-release.md  tiktok-release.md  sound-design.md  gemini-bilder.md
    timeline-und-overlays.md  charakter-referenzen.md  skript-wiederholungen.md
    context-und-token-sparen.md  analyse-2026-12-20.md
    format-strategy.md  channel-automation.md
  channels/
    pumper-papst/                unchanged content + own docs/wiki (Humor-Wiki)
    wissens-walter/              unchanged (first commit)
    pysio/                       unchanged
    deepseeker/                  created in the next step, not here
  packages/
    factory/                     ex youtube-factory (dashboard, stats, comments, youtube, auth)
  archive/
    pysio-2026-12-18/            ex pysio-archive-2026-12-18 (on disk only, gitignored)
    loose/                       stray root pngs, wissens-walter/%TEMP% (on disk only)
  docs/superpowers/              cross-repo specs/plans (this document)
```

- Existing CLIs keep working after the move: `npm run dashboard` in each channel project
  and in `packages/factory`, pumper-papst's `comments:*`, `promo:*`, `episode:*`,
  `promo:wiki-check`, and all vitest suites / `tsc --noEmit` for the three code projects.
- Dashboard channel discovery finds `channels/pumper-papst` and `channels/wissens-walter`
  in the monorepo without extra configuration.
- Nothing is pushed to GitHub that should not be: no `.secrets/`, `.chrome-profiles/`,
  `.cache/`, `build/`, `node_modules`, final MP4s, raw/picked shot images or art experiments.

## Non-goals (this step)

- Creating `channels/deepseeker/` or claiming the YouTube handle (next step).
- Extracting shared packages for upload / episode pipeline; deduplicating wissens-walter's
  copy of `src/`; npm workspaces / hoisting `node_modules`; rewriting channel pipelines.
- Moving editorial content inside a channel folder or restructuring the channel wikis'
  contents.
- Changing any production, upload, comment or stats behaviour.
- Rewriting historical docs (old specs/plans under a project's `docs/superpowers/`) to new
  paths — only living instructions (READMEs, skills, wiki pages, code, tests) get updated.

## Anti-goals (failure even if it technically works)

- Losing any uncommitted pumper-papst work, any commit history, or any local-only file
  (secrets, caches, 4 GB art, Chrome profiles) during the move.
- A secret, token, Chrome profile or multi-hundred-MB media blob in git history.
- Two copies of a moved wiki page (stale original left behind in `pumper-papst/docs/wiki/factory`).
- A broken dashboard, broken tests, or a channel project whose `npm run dashboard` /
  scripts point at old paths.
- Force-pushing or deleting the remote history.

## Constraints

- Windows 11 + Git Bash; Node 22, TypeScript ESM, tsx, vitest.
- `node_modules` junctions: `channels/wissens-walter/node_modules` and
  `packages/factory/node_modules` are recreated as directory junctions pointing to
  `<repo>\channels\pumper-papst\node_modules` (untracked).
  `channels/pumper-papst/node_modules` stays as the real install.
- `channel.json` in `wissens-walter/channels/wissens-walter/` contains absolute
  `profileDir: <repo>\.chrome-profiles\wissens-walter` — still correct
  because `.chrome-profiles/` stays at the root.
- Security gate hook `.claude/hooks/security-audit-gate.mjs` computes the repo root as
  `../..` from `.claude/hooks`; at monorepo root `.claude/hooks/` that resolves to the
  repo root and keeps working.

## Approaches considered

- **GitHub repo:** A (human-chosen) rename `TomStoryAI/pumper-papst` → `youtube-factory`
  and continue there; B new repo + archive old — rejected by human.
- **History:** A (human-chosen) plain import commits — move the folders in and commit, no
  subtrees; pumper-papst's history is the monorepo history and continues from there.
  B subtree-merge the local histories of `pysio` and `youtube-factory` — rejected by the
  human. C history rewrite (`filter-repo` + unrelated-history merge) — unnecessary
  complexity, not needed.
- **Layout:** A (chosen) `channels/<slug>/` + `packages/factory/` + `wiki/`; B keep the
  folders flat at the top level — minimal moving, but does not read as a monorepo and
  breaks as soon as DeepSeeker is added.
- **Shared wiki:** A (chosen) own OKF bundle `wiki/` at repo root, factory pages moved
  flat (no legacy `factory/` prefix), links and `repo:` source paths rewritten;
  B keep a `wiki/factory/` subfolder so `/factory/…` links stay valid — rejected, the
  prefix is meaningless at the top level.

## Design details

### Git migration

1. **Baseline:** run `npx tsc --noEmit` and `npx vitest run` in `pumper-papst`,
   `youtube-factory`, `wissens-walter`; record results so regressions are attributable.
2. **Commit outstanding work in pumper-papst (the continuing history):**
   - Stage and commit the 30 pending changes on `main` (wiki pages, episodes 008/009 text
     + `work/` json/mp3s/cover.jpg, content ledgers, `character-sheet-prompts.md` files).
     Verify staged files contain no `.secrets`, no large binaries, no ignored dirs.
   - `youtube-factory` (already renamed + flattened by a parallel session, changes uncommitted) is imported as-is; `pysio`'s pending work is covered by the plain
     import (step 3); `wissens-walter` has no repo yet.
   - Before importing `pysio` and `wissens-walter`, prepare ignore rules for their
     local-only heavies not covered by the copied `.gitignore`:
     - `pysio`: the 4 GB local art experiment folders
       (`episodes/001-…/work/art/{aufstehen-proto,blender-poc,gemini-anim-poc,pilot-aufstehen,sprite-kit}/`).
     - `wissens-walter`: `work/shots/human-v1/`, `work/shots/contact-preview.png`,
       `%TEMP%/` (and verify `.cache/`, `build/`, `final*.mp4`, `content/bible/*/*.png` are
       already ignored).
     Verify what will be staged is small (no multi-hundred-MB blobs) before committing.
3. **Assemble the monorepo (plain moves + commits, no subtrees):**
   - Move `pumper-papst/.git` to `<repo>\.git` (it becomes the root repo).
   - Move pumper-papst's working tree to `channels/pumper-papst/` (instant rename; includes
     ignored files such as node_modules, .secrets, build, .cache). Stage only the pumper
     move (`git add -u` for old root paths + `git add -A -- channels/pumper-papst`) and
     commit as "restructure: move pumper-papst into channels/". Confirm renames are
     recognized and no other folders were staged.
   - Create `packages/` and move `youtube-factory/` → `packages/factory/`; delete the
     nested `packages/factory/.git` folder (its local history ends here — already clean);
     recreate the `node_modules` junction. Stage and commit "import: youtube-factory as
     packages/factory".
   - Move `pysio/` → `channels/pysio/` (with its ignored local-only files, e.g.
     `.superpowers/`, art experiments); delete the nested `channels/pysio/.git` folder.
     Stage and commit "import: pysio".
   - Move `wissens-walter/` → `channels/wissens-walter/`, recreate its `node_modules`
     junction, move the `%TEMP%` stray folder to `archive/loose/`. Stage and commit
     "import: wissens-walter".
   - Move `pysio-archive-2026-12-18/` → `archive/pysio-2026-12-18/`, root pngs →
     `archive/loose/`; `archive/` is gitignored.
   - Each import commit goes through `git status` / staged-size check so nothing
     unwanted is added.
4. **GitHub:** `gh repo rename youtube-factory -R TomStoryAI/pumper-papst`, update
   `origin` to the new URL, push `main`. Existing remote branch `feat/001-pipeline`
   stays untouched. Before pushing run a secret/large-file scan over `git ls-files`.
   Check the security-audit gate requirement and record the marker if the hook applies.

### Root files

- `README.md`: purpose of the repo, layout tree, channel table (pumper-papst,
  wissens-walter, pysio, DeepSeeker planned), how to open the dashboard, run tests, check
  wikis, where secrets live, pointer to `wiki/index.md`.
- `package.json` (private, no deps): `dashboard` (delegates to `packages/factory`),
  `test` (runs tsc + vitest in `packages/factory`, `channels/pumper-papst`,
  `channels/wissens-walter`), `wiki:check`.
- `.gitignore`: root-level `.secrets/`, `.cache/`, `node_modules/`, `build/`,
  `.chrome-profiles/`, `.superpowers/`, `*.log`, `archive/`, plus the existing per-channel
  rules stay in each channel's `.gitignore`.

### Shared wiki (`wiki/`)

- Move the 14 content pages of `pumper-papst/docs/wiki/factory/` flat into `wiki/`;
  `factory/index.md` is folded into the new `wiki/index.md` (OKF root frontmatter
  `okf_version: "0.3"`, sections linking all concepts). Add `wiki/log.md` (newest-first
  ISO-date headings) with the 2026-12-21 move entry.
- Move `wissens-walter/docs/format-strategy.md` and `wissens-walter/research/channel-automation.md`
  into `wiki/` and give them OKF frontmatter (`type`, `title`, `description`, `status: draft`)
  so the whole `wiki/` passes the existing `validateWiki` check.
- Update in-bundle links: `/factory/<page>.md` → `/<page>.md`; `repo:` source paths:
  `repo:docs/wiki/factory/…` → `repo:wiki/…`, channel-relative ones (`repo:docs/wiki/rules/…`,
  `repo:episodes/…`, `repo:.claude/…`, `repo:tools/…`, `repo:content/…`) → `repo:channels/pumper-papst/…`.
- In `channels/pumper-papst/docs/wiki/`: `index.md` "Factory" section and other
  `/factory/…` links point to the shared wiki with relative links
  (`../../../../wiki/<page>.md`); same for `rules/feedback-pflege.md`,
  `decisions/index.md` and other pages that link into `factory/`. Humor-Wiki contents stay
  as they are.
- Each channel wiki index gets a short "Geteiltes Wissen" link to the root wiki
  (`pumper-papst`: `docs/wiki/index.md`; `wissens-walter`: add `docs/wiki/index.md` as its
  OKF entry point; `pysio`: add the link to its `docs/wiki/index.md` / README).
- `promo:wiki-check` validates both the channel bundle (`docs/wiki`) and the shared wiki
  (`../../wiki`); root `npm run wiki:check` delegates.

### Code and docs to adjust

- `packages/factory/src/channels/config.ts`: default channel directory becomes
  `resolve(FACTORY_ROOT, '../../channels')`; update discover/config/dashboard tests and
  README (channel discovery text, `node_modules` junction note, secrets model paths).
- `packages/factory/src/comments/suggest.ts`: read `own-comments.md` from the shared wiki
  directory (`resolve(FACTORY_ROOT, '../../wiki')`, overridable via option) instead of the
  channel's `docs/wiki/factory/own-comments.md`; adjust its tests.
- `package.json` of `channels/pumper-papst` and `channels/wissens-walter`: `dashboard`
  script path `../youtube-factory/…` → `../../packages/factory/…`.
- `.claude/` moved to root (both channels' hooks/settings are identical): settings.json
  hook command path stays `.claude/hooks/security-audit-gate.mjs`; skills
  `pumper-papst-factory` and `pumper-papst-promo` updated so that paths inside them refer
  to `channels/pumper-papst/…` for channel files and `wiki/…` for shared learnings; skill
  descriptions scoped to `channels/pumper-papst/`.
- READMEs: root (new), `packages/factory/README.md`, `channels/pumper-papst` (skill/docs
  references in index + log left as history), `channels/wissens-walter/README.md`
  (paths to moved docs, `node_modules` note), `channels/pysio/README.md` (archive path).
- `channels/pumper-papst/channel.json` unchanged; `wissens-walter/channels/wissens-walter/channel.json`
  unchanged.

### Verification

- `git status` clean; `git log --oneline --graph` shows pumper-papst history continued
  (old commits at old paths) followed by the restructure/import commits.
- `git ls-files` contains no `.secrets`, `.chrome-profiles`, `node_modules`, `.cache/`,
  `build/`, `archive/`; largest tracked file sane (< ~10 MB).
- `npx tsc --noEmit` and `npx vitest run` pass in `channels/pumper-papst`,
  `channels/wissens-walter`, `packages/factory`.
- Dashboard smoke: start `npm run dashboard` (no browser, fixed port), `GET /api/channels`
  lists `pumper-papst` and `wissens-walter` with expected capabilities, stop it.
- Wiki check passes for both bundles; a link check confirms every markdown link in `wiki/`
  and the channel wikis resolves.
- `gh repo view TomStoryAI/youtube-factory` shows the renamed private repo; local `main`
  equals `origin/main`.

## Calls made by the builder (not asked)

- Shared wiki pages stay flat in `wiki/` (no new subfolders) and keep their German titles;
  `own-comments.md` keeps its filename.
- `wissens-walter` gets a minimal `docs/wiki/index.md` so its wiki has an entry point.
- `archive/` and the two stray root PNGs plus `wissens-walter/%TEMP%` stay on disk but out
  of git.
- No npm workspaces / dependency hoisting yet; junctions keep working.
- Commit messages in conventional style; the restructure is a small series of focused
  commits (commit pending work, move, import, wiki, code fixes, root docs) rather than one
  giant commit.
- The old local histories of `youtube-factory` and `pysio` are dropped with their nested
  `.git` folders (no subtree, no rewrite); nothing from their working trees is lost, and
  both were small local-only repos whose content is fully imported.
