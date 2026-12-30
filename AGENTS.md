# AGENTS.md — YouTube Factory Monorepo

Canonical guide for AI coding agents in this repository. Tool-specific files (e.g.
`CLAUDE.md`) import this document.

## What this repo is

A production monorepo for producing, publishing and analysing YouTube Shorts across several
channels (pumper-papst, wissens-walter, deepbuildlab) — built agent-first: specs → plans → TDD,
a shared OKF wiki as long-term memory, skills, hooks and human approval gates.

## Highest order: the manager

Read `.claude/rules/manager.md` first, in every session: who you are here, the council of advisers, and the loop of bet, measure
and decide. It covers every channel except `pysio` and `deepbuildlab`.

## Repo map

```text
apps/dashboard/        Local dashboard app (server, page.html/css/js, CLI, tests)
packages/platforms/      Shared library: channel discovery, channel/upload tools, stats, comments, OAuth
packages/pipeline/     Shared episode pipeline: schema, plan, timeline, animation engines, audio, captions, QA, CLIs, tools
channels/<slug>/       Channel projects (content, episodes, wikis, renderer, channel features)
wiki/                  Shared OKF-v0.3 knowledge (hooks, production, release, formats)
docs/architecture/     Architecture, non-functional requirements, security model, ADRs
docs/superpowers/      Design specs and implementation plans for repo-wide changes
.claude/               Hooks (security audit gate), rules, skills, settings
```

## Commands (repo root)

```bash
npm install            # single root install (npm workspaces)
npm run check          # typecheck + lint + tests (workspaces + hook tests) + wiki:check
npm run typecheck      # tsc --noEmit in every workspace
npm run lint           # Biome check
npm run format         # Biome format --write
npm run test           # hook tests + vitest in every workspace
npm run wiki:check     # OKF-v0.3 validation for wiki/ and every channel wiki
npm run animation      # animation engine per channel: table, or -- <channel> <engine> to change it
npm run viral -- renderbots 034 go  # the film pipeline: does the next of 14 steps (skill: viral-film)
npm run better -- renderbots  # are we getting better, and do our forecasts beat a guess
npm run formula -- renderbots  # the number we optimise (stay x watched), what it promises, how far it holds
npm run senses -- renderbots 034  # look and sound judged blind, against films the owner likes and hates
npm run jury -- renderbots 034  # Gemini ranks two-second openings blind among films we have numbers for
npm run lab -- renderbots   # which measured properties of our films go together with people staying
npm run rivals -- renderbots  # films that ran far above their own channel's normal
npm run loop           # settles the bet of every film and prints the next orders
npm run stay -- renderbots  # who stayed and who swiped away, read from Studio within hours
npm run council -- f   # asks Gemini and ChatGPT the question in file f
npm run comments:connect    # where each channel can reply; -- <channel> opens the missing sign-ins
npm run dashboard      # local dashboard on http://127.0.0.1:4317 (flags after --)
```

Channel scripts run in the channel folder: `cd channels/<slug> && npm run …` (they call shared
CLIs/tools in `packages/pipeline` and load that channel's `pipeline.config.ts`).
Never run `npm install` inside a workspace; dependencies live in the root lockfile.

## Wiki first (save context)

The wiki is the repo's memory. Before reading code or long docs:

1. Open `wiki/index.md` — the shared map (hooks, production, release, platforms, formats).
2. Read only the pages you need (Grep/Read excerpts, not whole files): see
   `wiki/context-und-token-sparen.md`.
3. Channel-specific knowledge: `channels/<slug>/docs/wiki/index.md` and `channels/<slug>/content/`.

## Writing learnings back

- Shared learning → `wiki/<page>.md` + entry in `wiki/log.md`.
- Channel-specific → `channels/<slug>/docs/wiki/` + that bundle's `log.md`.
- Never duplicate learnings in skills or prompts — skills point to the wiki.
- Patch existing pages selectively; OKF-v0.3 rules: `.claude/rules/wiki.md`; run
  `npm run wiki:check` after wiki changes.

## Working rules

- Channel folders: `.claude/rules/channels.md`; shared packages: `.claude/rules/factory.md`.
- Secrets and local data: `.claude/rules/secrets.md`. Never commit `.secrets/`, tokens,
  ledgers, third-party snapshots or raw media; keep them local and gitignored.
- Production has **human gates** (G1 script/look, G2 images, G3 voice, G4 cut, G5 upload). Stop
  and wait for an explicit human answer at each gate; never claim a stage passed without running
  its command and reading the output. On the channels of the manager (`.claude/rules/manager.md`) the manager decides at the gates.
- Non-trivial changes: write or update a spec in `docs/superpowers/specs/` and a plan in
  `docs/superpowers/plans/`; implement test-first (`TDD`), keep `npm run check` green per commit.
- Every channel renders 60 fps with the engine in its `animation.json`; scenes import `useCurrentFrame` from
  `@youtube-factory/pipeline/render/scene-time`, never from `remotion`. Details: `wiki/animation-engine.md`.
- Never start `blender.exe` directly: use `channels/pysio/tools/blender/guard.py` (or `kit.py`), which limits
  how much runs at once. Unlimited parallel renders crashed the whole computer on 2026-12-22.
- Architecture decisions are recorded as ADRs in `docs/architecture/decisions/`.
- Before `git push`: follow `.claude/rules/git-push.md` (security review + audit gate).
- Finished episodes go to `main`: after an episode is built (code, plan, scripts, docs/wiki
  committed), push the result to `main` — never leave finished episode work only on a side branch
  or worktree.

## Commits

Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`), focused changes,
no secrets or generated artefacts. Keep commit messages in the imperative.
