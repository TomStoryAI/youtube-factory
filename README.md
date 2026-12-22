# YouTube Factory

[![CI](https://github.com/TomStoryAI/youtube-factory/actions/workflows/ci.yml/badge.svg)](https://github.com/TomStoryAI/youtube-factory/actions/workflows/ci.yml)
[![CodeQL](https://github.com/TomStoryAI/youtube-factory/actions/workflows/codeql.yml/badge.svg)](https://github.com/TomStoryAI/youtube-factory/actions/workflows/codeql.yml)
[![Secret Scan](https://github.com/TomStoryAI/youtube-factory/actions/workflows/gitleaks.yml/badge.svg)](https://github.com/TomStoryAI/youtube-factory/actions/workflows/gitleaks.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A production monorepo for producing, publishing and analysing YouTube Shorts across several
channels — and a working example of **agentic engineering**: specs → plans → TDD, a shared
wiki as long-term agent memory, skills, hooks, CI gates and mandatory human approval gates.

## Create your channel

Everything in this section works in a fresh clone without any account or paid service until
you connect platforms for publishing.

**Tools you need:**

- **Node 22** (see `.nvmrc`) and **npm 10+**
- **ffmpeg** and **ffprobe** on `PATH` (used by the sample render and every episode build)
- **Google Chrome** only later, for connecting upload accounts
- No account and no paid service are needed for install, creating a channel, the sample render,
  type checking or tests.

### 1. Install

```bash
npm ci
```

### 2. Create a channel and preview it

```bash
npm run channel:new -- my-channel "My Channel" --language en --handle @mychannel
npm install
cd channels/my-channel
npm run dry-run
```

`channel:new` copies the neutral `templates/channel/` scaffold, writes `channel.json` (every
platform starts as `todo`), creates the channel wiki and renders neutral avatar and banner
images. The `--language` and `--handle` options are optional; the slug must be lowercase
letters, digits and single hyphens.

`npm install` registers the new workspace. `npm run dry-run` renders a 4-second sample from
`episodes/dry-run/` to `build/renders/dry-run/dry-run.mp4` and runs QA on it.

### 3. Edit the look and make an episode

Inside the new channel folder:

```bash
npm run episode:new -- 001 "My first episode"
npm run typecheck
npm test
```

From the repo root, `npm run check` runs typecheck, lint, all tests and the wiki check
(including the new channel's `docs/wiki/`).

Edit these files to make the channel your own:

- `src/render/index.ts` — theme colours, font and caption position
  (`createRoot(theme)` from `@youtube-factory/pipeline/look`).
- `content/bible/look.md` — style suffix copied into new episode scripts and visual notes.
- `content/voice.md` — narrator tone, language and pacing notes.
- `docs/wiki/index.md` — channel wiki; keep it in sync with the notes.
- `episodes/dry-run/` — the 4-second sample; keep it as a smoke test or edit its captions.

After changing the theme, regenerate the neutral channel art from inside the channel folder:

```bash
npm run channel:assets -- my-channel --force
```

The complete production flow — script, images, voice, cut and upload with human gates
**G1–G5** — is described in the channel-neutral skill
[`.claude/skills/episode-factory/SKILL.md`](.claude/skills/episode-factory/SKILL.md).

### 4. Connect accounts (optional — only needed for publishing)

Accounts are created by you in the browser; platform sign-up is free and nothing in this repo
creates accounts or solves captchas. Run these inside the channel folder:

```bash
npm run channel:launch -- my-channel --site instagram   # instagram|tiktok|youtube|brief
npm run channel:setup -- my-channel --platform instagram # optional human-in-the-loop wizard
npm run channel:check -- my-channel
```

`channel.json` stores the channel's own `channelId`, handles, CDP ports and profile settings;
the profile defaults to `.chrome-profiles/<slug>` (YouTube uses the shared Google profile
unless configured otherwise). No absolute profile paths are written. Upload tools run from the
channel folder and read that folder's `channel.json`:

```bash
npm run episode:release -- <id>          # YouTube
npm run episode:instagram:web -- <id>    # Instagram Reel
npm run episode:tiktok -- <id>           # TikTok
```

See `packages/platforms/tools/channel/README.md` and the upload READMEs under
`packages/platforms/tools/*-upload/README.md` for login details and flags.

### What needs accounts or paid services

| Step | Accounts / paid services |
|---|---|
| Install, `channel:new`, `dry-run`, typecheck, tests, `episode:new`, `episode:timeline`, `episode:build`, `episode:upload` | None — only Node 22, npm, ffmpeg and ffprobe. Remotion renders locally. |
| Captions (`episode:captions`) | None — the local Whisper binary and model are downloaded once into `.cache/whisper` (network access needed). |
| Images (`episode:images`) | Default runs the local `agy` CLI; pass `--manual` to place images yourself. Manual mode needs no account or paid service. |
| Voice (`episode:voice`) | Bring your own recording or use an external text-to-speech service (for example ElevenLabs — an account and credits may cost money). `episode:voice` only normalizes audio locally with ffmpeg. |
| Uploads (`episode:release`, `episode:instagram:web`, `episode:tiktok`) | Free YouTube, Instagram and TikTok accounts plus logged-in Chrome profiles; no paid API is required. |
| Dashboard reply suggestions (`npm run dashboard`) | Optional — suggestions call the local `claude` CLI, which needs a Claude account/plan. The rest of the dashboard runs locally without accounts. |

## What is in here

The existing channels under `channels/` are **worked examples** for the shared pipeline. Their
creative content — names, characters, scripts, wikis and artwork — may not be reused; start a
new channel from the neutral template with `channel:new` instead (see
[License & content](#license--content)).

| Workspace | What it does |
|---|---|
| `templates/channel` | Neutral channel template copied by `channel:new` (config, default look, wiki, 4-second sample) |
| `apps/dashboard` | Local multi-channel dashboard (`127.0.0.1:4317`): stats, comments, reply drafting, promo tracking |
| `packages/platforms` | Shared platform library: channel discovery and channel/upload tools, YouTube/Instagram/TikTok collectors, comment replies, OAuth |
| `packages/pipeline` | Shared episode pipeline: schema, plan, timeline, audio, captions, QA and generic CLIs, driven by each channel's `pipeline.config.ts` |
| `channels/pumper-papst` | Example channel — Bibelparodie-Gym-Shorts (DE): Remotion look, humor wiki, promo/Instagram/stats features, channel config |
| `channels/wissens-walter` | Example channel — Knowledge Shorts (DE): Remotion look, channel wiki, channel config |
| `channels/deepbuildlab` | Example channel — Deep Build Lab (EN, in setup): evidence-based tech Shorts with Remotion scenes and shot sheets |
| `channels/pysio` | Example channel — Pysio, 2D cartoon kids series (content/design only) |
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

## Commands

| Command | Purpose |
|---|---|
| `npm run channel:new -- <slug> "<Name>"` | create a new channel from `templates/channel/` |
| `npm run test:new-channel` | end-to-end smoke test: create a temporary channel, typecheck, test, `episode:new`, dry-run, then remove it |
| `npm run check` | typecheck + lint + tests + wiki check (what CI runs on Linux and Windows) |
| `npm run typecheck` | `tsc --noEmit` in every workspace |
| `npm run lint` / `npm run format` | Biome check / format |
| `npm run test` | hook tests (`.claude/hooks`) + vitest in every workspace |
| `npm run wiki:check` | OKF-v0.3 validation for `wiki/` and every channel wiki |
| `npm run dashboard` | start the local dashboard app (`http://127.0.0.1:4317`; flags: `npm run dashboard -- --no-open --port 4317`) |
| `cd channels/<slug> && npm run …` | channel pipeline scripts (episodes, samples, assets, release, upload, …) |

Credentials are optional for running tests and the dashboard: channels without tokens simply
show as "Not connected yet". Tokens live in gitignored `.secrets/` folders (see `SECURITY.md`).

## How this repo is worked on by agents

- **Wiki first:** `wiki/index.md` is the memory; agents read the index, then only the pages a task
  needs (`wiki/context-und-token-sparen.md`). New learnings go back into the wiki, not into prompts.
- **Spec → plan → TDD:** non-trivial work starts with a design in `docs/superpowers/specs/` and a
  task plan in `docs/superpowers/plans/`, implemented test-first.
- **Skills & rules:** `.claude/skills/episode-factory/` is the channel-neutral production flow;
  channel-specific skills add their own rules. `.claude/rules/` holds scoped rules (secrets, wiki
  format, channel layout, git push).
- **Hooks:** `.claude/hooks/security-audit-gate.mjs` blocks `git push` until a security review is
  recorded for the current `HEAD`; the command parser is covered by tests.
- **Human gates:** production stops for explicit human approval at G1 script/look, G2 images,
  G3 voice, G4 cut and G5 upload.
- **CI & security:** GitHub Actions runs typecheck, lint, tests and wiki checks on Ubuntu and
  Windows (plus a separate Linux job for `test:new-channel`); CodeQL, gitleaks and Dependabot guard
  the supply chain.

## Documentation

- [`docs/architecture/overview.md`](docs/architecture/overview.md) — components, data flows, repo tour
- [`docs/architecture/non-functional.md`](docs/architecture/non-functional.md) — as-built NFRs, constraints, known gaps
- [`docs/architecture/security-model.md`](docs/architecture/security-model.md) — trust boundaries, tokens, threat model
- [`docs/architecture/decisions/`](docs/architecture/decisions/) — retrospective ADRs
- [`wiki/index.md`](wiki/index.md) — shared domain knowledge (German)
- [`templates/channel/README.md`](templates/channel/README.md) — what a new channel contains
- [`AGENTS.md`](AGENTS.md) — canonical agent guide · [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md)

## License & content

Code in this repository is licensed under the [MIT License](LICENSE). Channel names, characters,
scripts, wikis, channel artwork and other creative content remain © TomStoryAI, all rights
reserved. Third-party audio assets are CC0 / public domain and documented per folder in
`SOURCES.md`; external web reference images are not part of the repository.
