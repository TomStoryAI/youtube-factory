# Monorepo Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `<repo>` into the single `youtube-factory` git repo with `wiki/` on top, channels under `channels/`, the factory at `packages/factory/`, renamed and pushed to GitHub.

**Architecture:** Move pumper-papst's `.git` to the repo root so its history continues; import `youtube-factory` (already renamed + flattened by a parallel session), `pysio` and `wissens-walter` with plain commits (no subtrees). Relocate shared knowledge to a top-level OKF wiki, repoint code/scripts/skills, verify, push.

**Tech Stack:** git, Node 22/tsx/vitest, GitHub CLI (`gh`), Bash on Windows.

**Spec:** `docs/superpowers/specs/2026-12-21-monorepo-restructure-design.md` (note: a parallel session already renamed `brainrot-factory/` → `youtube-factory/` and flattened `src/`; the design's `brainrot-factory` mentions mean this flat `youtube-factory/` package).

## Global Constraints

- No `git subtree`. No force-push. Never commit `.secrets/`, `.chrome-profiles/`, `.cache/`, `build/`, `node_modules`, `archive/`, final MP4s, raw/picked shot dirs, art experiments.
- Keep the parallel flatten work (flat `youtube-factory/`, imports `../../../youtube-factory/...`).
- GitHub: rename `TomStoryAI/pumper-papst` → `youtube-factory` (private), push `main`.
- User's extra requirement: make agents use the wiki to save context — root `CLAUDE.md` must say: start at `wiki/index.md`, read only needed pages, follow `wiki/context-und-token-sparen.md`, record learnings in the wiki.

## Review Focus

- Moving a folder with a junction (`node_modules`) on Windows must not make git stage the junction; recreate junctions after moving.
- Old-root deletions vs. new nested files must not accidentally stage `archive/`, `wissens-walter/` or `pysio/` in the pumper move commit.
- OKF wiki links: `/`-rooted links are bundle-root-relative; channel-wiki links into the old `factory/` folder must be rewritten or the link check fails.
- Tests that read the real repo wiki (system prompt) must stay hermetic.
- Dashboard discovery must find `channels/pumper-papst` and `channels/wissens-walter` from `packages/factory`.

---

### Task 1: Baseline + commit pumper-papst pending work

**Files:** commit all pending changes in `pumper-papst/` (content ledgers, wiki pages, episodes 007–009, bible prompts, flatten import-path edits, `package.json`).

- [ ] Baseline: in `pumper-papst`, `youtube-factory`, `wissens-walter` run `npx tsc --noEmit` and `npx vitest run`; record pass/fail.
- [ ] `git -C pumper-papst add -A`; check `git -C pumper-papst diff --cached --name-only` has no `.secrets/`, `.cache/`, `build/`, `node_modules`, `shots/raw`, `shots/picked`, `final.mp4`; no staged file > 5 MB (`git diff --cached --name-only -z | xargs -0 du -k | sort -n | tail`).
- [ ] Commit: `git -C pumper-papst commit -m "chore: pending episodes 008/009, wiki pages and youtube-factory rename updates"` (no Co-Authored-By attribution line — user did not ask for it here; keep repo style). Actually add attribution footer `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

### Task 2: Move folders into monorepo layout

**Files:** root `.gitignore` (new), `pysio/.gitignore`, `wissens-walter/.gitignore`, moves, junction recreation.

- [ ] Append to `pysio/.gitignore`: the five local art experiment folders (`episodes/*/work/art/aufstehen-proto/`, `blender-poc/`, `gemini-anim-poc/`, `pilot-aufstehen/`, `sprite-kit/`).
- [ ] Append to `wissens-walter/.gitignore`: `episodes/*/work/shots/human-v1/`, `episodes/*/work/shots/contact-preview.png`, `%TEMP%/`.
- [ ] Write root `.gitignore`: `.secrets/`, `.chrome-profiles/`, `node_modules/`, `build/`, `.cache/`, `.superpowers/`, `*.log`, `archive/`.
- [ ] `mkdir -p channels packages archive/loose`.
- [ ] `mv pumper-papst/.git .git`; `git config core.fileMode` etc. untouched (comes along). `mv pumper-papst channels/pumper-papst`.
- [ ] In root repo: `git add -u` (deletes old root paths) then `git add -A -- channels/pumper-papst`; confirm staged set is only the pumper move (no `packages/`, `pysio/`, `wissens-walter/`, `archive/`); commit `refactor: move pumper-papst into channels/pumper-papst`.
- [ ] `mv youtube-factory packages/factory`; `rm -rf packages/factory/.git`; delete broken `packages/factory/node_modules` link, recreate junction to `<repo>\channels\pumper-papst\node_modules`; `git add -A -- packages/factory`; verify no node_modules/.secrets/.cache staged and no file > 5 MB; commit `refactor: import youtube-factory as packages/factory`.
- [ ] `mv pysio channels/pysio`; `rm -rf channels/pysio/.git`; `git add -A -- channels/pysio`; verify no art experiments staged, max staged file sane; commit `chore: import pysio`.
- [ ] Move `wissens-walter/%TEMP%` → `archive/loose/`; delete `wissens-walter/.claude` (identical duplicate of pumper's, moved to root in Task 4 — copy pumper's `.claude` to a temp location `archive/loose/claude-wissens-walter`? No: verify diff identical first; pumper's stays in channel until Task 4); `mv wissens-walter channels/wissens-walter`; recreate its node_modules junction to `channels/pumper-papst/node_modules`; `git add -A -- channels/wissens-walter`; verify staged is small (largest ~3 MB audio, no shots/cache/build/final); commit `chore: import wissens-walter`.
- [ ] `mv pysio-archive-2026-12-18 archive/pysio-2026-12-18`; move `confluent.png`, `findr-page.png` → `archive/loose/`; confirm `git status --short` clean (archive ignored).

### Task 3: Shared wiki `wiki/`

**Files:** create `wiki/index.md`, `wiki/log.md`; move 14 pages from `channels/pumper-papst/docs/wiki/factory/`; move `channels/wissens-walter/docs/format-strategy.md` and `research/channel-automation.md`; rewrite links; channel wiki indexes; `channels/pumper-papst/src/cli/promo-wiki-check.ts`.

- [ ] `git mv channels/pumper-papst/docs/wiki/factory/<14 pages except index.md> wiki/`; `git rm channels/pumper-papst/docs/wiki/factory/index.md`; move ww's two docs with `git mv` into `wiki/` (delete empty `research/` dir).
- [ ] Write `wiki/index.md` (OKF root, `okf_version: "0.3"`, sections: Hooks & Reichweite, Produktion, Release & Plattformen, Analysen, Formate & Kanalaufbau; link all 16 pages + link to channels) and `wiki/log.md` (`# Log`, `## 2026-12-21` entry recording the move).
- [ ] Prepend OKF frontmatter (`type`, `title`, `description`, `status: draft`) to `wiki/format-strategy.md` and `wiki/channel-automation.md`.
- [ ] Link rewrite inside `wiki/*.md`: `/factory/<x>.md` → `/<x>.md`; `/rules/<x>.md` → `../channels/pumper-papst/docs/wiki/rules/<x>.md`; `../../episodes/...` (growth-007) → `../channels/pumper-papst/episodes/...`.
- [ ] `repo:` rewrite inside `wiki/*.md`: `repo:docs/wiki/factory/` → `repo:wiki/`; `repo:docs/wiki/` → `repo:channels/pumper-papst/docs/wiki/`; `repo:episodes/`, `repo:content/`, `repo:src/`, `repo:tools/` → prefix `repo:channels/pumper-papst/`; `repo:.claude/` stays.
- [ ] Channel wiki link rewrite: in `channels/pumper-papst/docs/wiki/**/*.md` replace `](/factory/<x>.md)` → `](../../../../wiki/<x>.md)`; index.md Factory bullet → link `../../../../wiki/index.md`; add "Geteiltes Wissen" line in index.md. In `channels/pumper-papst/content/bible/*/character-sheet-prompts.md`: `](/factory/charakter-referenzen.md)` → `](../../../../../wiki/charakter-referenzen.md)`.
- [ ] Create `channels/wissens-walter/docs/wiki/index.md` (OKF root + links to shared wiki and channel docs); update ww README doc links. Create `channels/pysio/docs/wiki/index.md` (links its two pages + shared wiki).
- [ ] `promo-wiki-check.ts`: validate both `promoPaths().wikiDir` and `../../wiki` (report per bundle; exit 1 on any violation).
- [ ] Commit `docs(wiki): move shared knowledge to top-level wiki/`.

### Task 4: Code, skills, root files

**Files:** `packages/factory/channels/discover.ts`, `packages/factory/comments/suggest.ts` (+ tests), 8 pumper import files + pumper/ww `package.json`, root `.claude/`, skills, READMEs, root `package.json`, `README.md`, `CLAUDE.md`.

- [ ] `discover.ts`: default channels dir = `resolve(factoryRoot, '..', '..', 'channels')`; fix any test asserting old default; update factory README discovery section + junction path + layout.
- [ ] `suggest.ts`: add `sharedWikiDir?: string` to `SystemPromptOptions`; `const shared = sharedWikiDir ?? resolve(FACTORY_ROOT, '../../wiki')`; read `join(shared, 'own-comments.md')` instead of `join(wiki, 'factory', 'own-comments.md')`. Update `suggest.test.ts`: write `own-comments.md` into a `shared-wiki` dir passed as `sharedWikiDir`; generic-prompt test passes a nonexistent `sharedWikiDir` to stay hermetic.
- [ ] pumper import paths: `../../../youtube-factory/` → `../../../../packages/factory/` in the 8 files; pumper `dashboard` script → `tsx ../../packages/factory/cli/dashboard.ts --channel pumper-papst`; ww `dashboard` script → `tsx ../../packages/factory/cli/dashboard.ts --channel wissens-walter`.
- [ ] `mv channels/pumper-papst/.claude .claude`; update both `SKILL.md`: add note that paths are repo-root-relative and npm scripts run in `channels/pumper-papst/`; `docs/wiki/factory/` → `wiki/`; humor-wiki paths → `channels/pumper-papst/docs/wiki/`; scope descriptions to `channels/pumper-papst/`. Hook path/repoRoot still correct at root.
- [ ] Root `package.json` (private, no deps): scripts `dashboard` → `npm --prefix packages/factory run dashboard`, `wiki:check` → `npm --prefix channels/pumper-papst run promo:wiki-check`, `test` runs tsc+vitest in the 3 code projects.
- [ ] Root `README.md` (purpose, layout tree, channel table, commands, secrets/media rules, wiki pointer) and root `CLAUDE.md` (wiki-first context rules as in Global Constraints).
- [ ] Update `channels/pysio/README.md` archive path, `channels/wissens-walter/README.md` doc paths + junction note.
- [ ] Fix stale wording in this design doc (brainrot-factory → youtube-factory, `own-comments.md` filename, `packages/factory` flat) and commit `docs:`.
- [ ] Commit `refactor: adapt code, skills and docs to monorepo paths`.

### Task 5: Verification

- [ ] `npx tsc --noEmit` + `npx vitest run` in `packages/factory`, `channels/pumper-papst`, `channels/wissens-walter` — all pass.
- [ ] Dashboard smoke: start `npm run dashboard -- --no-open --port 4317`, `curl -s http://127.0.0.1:4317/api/channels` lists `pumper-papst` + `wissens-walter`, stop server.
- [ ] `npm run promo:wiki-check` in `channels/pumper-papst` passes for both bundles; ad-hoc node link-checker: every relative markdown link in `wiki/` and `channels/*/docs/wiki/` resolves (treat `/x` as bundle-root) plus links in `content/bible/*/character-sheet-prompts.md`.
- [ ] `git status --short` clean; `git ls-files | grep -E '(^|/)\.(secrets|chrome-profiles|cache)/|node_modules|(^|/)build/|^archive/'` empty; largest tracked file < 10 MB.

### Task 6: GitHub + memory

- [ ] Secret scan over tracked files (tokens/keys patterns, `.secrets`).
- [ ] `gh repo rename youtube-factory -R TomStoryAI/pumper-papst --yes`; `git remote set-url origin https://github.com/TomStoryAI/youtube-factory.git`; `git push -u origin main`; verify `gh repo view TomStoryAI/youtube-factory --json name,visibility,url` and `git ls-remote origin main` matches local.
- [ ] Update memory `youtube-factory-project.md` + `MEMORY.md` (new layout, wiki location); note wiki-first rule.
