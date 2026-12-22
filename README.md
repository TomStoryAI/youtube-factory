# YouTube Factory

[![CI](https://github.com/TomStoryAI/youtube-factory/actions/workflows/ci.yml/badge.svg)](https://github.com/TomStoryAI/youtube-factory/actions/workflows/ci.yml)
[![CodeQL](https://github.com/TomStoryAI/youtube-factory/actions/workflows/codeql.yml/badge.svg)](https://github.com/TomStoryAI/youtube-factory/actions/workflows/codeql.yml)
[![Secret Scan](https://github.com/TomStoryAI/youtube-factory/actions/workflows/gitleaks.yml/badge.svg)](https://github.com/TomStoryAI/youtube-factory/actions/workflows/gitleaks.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A production monorepo for producing, publishing and analysing YouTube Shorts across several
channels — and a working example of **agentic engineering**: specs → plans → TDD, a shared
wiki as long-term agent memory, skills, hooks, CI gates and mandatory human approval gates.

## What is in here

| Workspace | What it does |
|---|---|
| `apps/dashboard` | Local multi-channel dashboard (`127.0.0.1:4317`): stats, comments, reply drafting, promo tracking |
| `packages/platforms` | Shared platform library: channel discovery and channel/upload tools, YouTube/Instagram/TikTok collectors, comment replies, OAuth |
| `packages/pipeline` | Shared episode pipeline: schema, plan, timeline, audio, captions, QA and generic CLIs, driven by each channel's `pipeline.config.ts` |
| `channels/pumper-papst` | Bibelparodie-Gym-Shorts (DE) — Remotion look, humor wiki, promo/Instagram/stats features, channel config |
| `channels/wissens-walter` | Knowledge Shorts (DE) — Remotion look, channel wiki, channel config |
| `channels/deepbuildlab` | Deep Build Lab (EN, in setup) — evidence-based tech Shorts with Remotion scenes and shot sheets |
| `channels/pysio` | Pysio — 2D cartoon kids series (content/design only) |
| `wiki/` | Shared knowledge as an OKF-v0.3 bundle: hooks, production, release, platforms, formats |
| `docs/architecture/` | Architecture overview, non-functional requirements, security model, ADRs |
| `docs/superpowers/` | Design specs and implementation plans for repo-wide changes |
| `.claude/` | Agent tooling: hooks (security audit gate), rules, skills, settings |

```mermaid
flowchart LR
  subgraph Channels["channels/<slug>"]
    C1[pumper-papst]
    C2[wissens-walter]
    C3[deepbuildlab]
  end
  subgraph Shared["Shared code"]
    F[packages/platforms]
    P[packages/pipeline]
    D[apps/dashboard]
  end
  YT[YouTube Data API<br/>OAuth]
  IG[Instagram Graph API]
  TT[TikTok web / CDP]
  W[wiki/ OKF bundle]
  Channels -->|channel.json, content, episodes, docs/wiki| F
  Channels -->|pipeline.config.ts + scripts| P
  F --> YT & IG & TT
  D -->|stats, comments, replies| F
  D -->|127.0.0.1| U[Browser UI]
  WikiPages[Agents & maintainers] --> W
  W -.shared learnings.-> Channels
```

## Quickstart

```bash
npm install        # one root install (npm workspaces, Node 22)
npm run check      # typecheck + lint + all tests + hook tests + wiki check
npm run dashboard  # http://127.0.0.1:4317 (flags: npm run dashboard -- --no-open --port 4317)
```

Credentials are optional for running tests and the dashboard: channels without tokens simply
show as "Not connected yet". Tokens live in gitignored `.secrets/` folders (see `SECURITY.md`).

## Commands

| Command | Purpose |
|---|---|
| `npm run check` | typecheck + lint + tests + wiki check (what CI runs on Linux and Windows) |
| `npm run typecheck` | `tsc --noEmit` in every workspace |
| `npm run lint` / `npm run format` | Biome check / format |
| `npm run test` | hook tests (`.claude/hooks`) + vitest in every workspace |
| `npm run wiki:check` | OKF-v0.3 validation for `wiki/` and every channel wiki |
| `npm run dashboard` | start the local dashboard app |
| `cd channels/<slug> && npm run …` | channel pipeline scripts (episodes, episodes assets, release, …) |

## How this repo is worked on by agents

- **Wiki first:** `wiki/index.md` is the memory; agents read the index, then only the pages a task
  needs (`wiki/context-und-token-sparen.md`). New learnings go back into the wiki, not into prompts.
- **Spec → plan → TDD:** non-trivial work starts with a design in `docs/superpowers/specs/` and a
  task plan in `docs/superpowers/plans/`, implemented test-first.
- **Skills & rules:** `.claude/skills/` holds repeatable workflows (episode production, promo
  comments); `.claude/rules/` holds scoped rules (secrets, wiki format, channel layout, git push).
- **Hooks:** `.claude/hooks/security-audit-gate.mjs` blocks `git push` until a security review is
  recorded for the current `HEAD`; the command parser is covered by tests.
- **Human gates:** production stops for explicit human approval at G1 script/look, G2 images,
  G3 voice, G4 cut and G5 upload.
- **CI & security:** GitHub Actions runs typecheck, lint, tests and wiki checks on Ubuntu and
  Windows; CodeQL, gitleaks and Dependabot guard the supply chain.

## Documentation

- [`docs/architecture/overview.md`](docs/architecture/overview.md) — components, data flows, repo tour
- [`docs/architecture/non-functional.md`](docs/architecture/non-functional.md) — as-built NFRs, constraints, known gaps
- [`docs/architecture/security-model.md`](docs/architecture/security-model.md) — trust boundaries, tokens, threat model
- [`docs/architecture/decisions/`](docs/architecture/decisions/) — retrospective ADRs
- [`wiki/index.md`](wiki/index.md) — shared domain knowledge (German)
- [`AGENTS.md`](AGENTS.md) — canonical agent guide · [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md)

## License & content

Code in this repository is licensed under the [MIT License](LICENSE). Channel names, characters,
scripts, wikis, channel artwork and other creative content remain © TomStoryAI, all rights
reserved. Third-party audio assets are CC0 / public domain and documented per folder in
`SOURCES.md`; external web reference images are not part of the repository.
