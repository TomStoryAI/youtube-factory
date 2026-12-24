# Architecture Overview

## System context

YouTube Factory is a **local-first** monorepo that runs on one operator's machine. There is no
hosted backend and no database: state lives in files inside the repo (channel configs, episode
folders, append-only JSONL ledgers) and platform credentials stay in gitignored `.secrets/`
folders. A local HTTP dashboard talks to the public platform APIs on the operator's behalf.

```mermaid
flowchart TB
  subgraph Operator["Operator machine (Windows 11 / Node 22)"]
    UI[Browser<br/>127.0.0.1:4317]
    DASH[apps/dashboard<br/>HTTP server + CLI]
    FACT[packages/platforms<br/>collectors, comments, OAuth]
    CH[pumper-papst<br/>wissens-walter<br/>deepbuildlab]
    WIKI[wiki/ + channels/&lt;slug&gt;/docs/wiki<br/>OKF-v0.3 bundles]
    AGENT[Claude Code / agents<br/>.claude hooks · rules · skills]
    SEC[.secrets/ (gitignored)<br/>.chrome-profiles/ (gitignored)]
  end
  subgraph External["External services"]
    YT[YouTube Data API + OAuth]
    IG[Instagram Graph API]
    TT[TikTok web + Studio via CDP]
    GEM[Gemini via CDP browser profile]
    ELEVEN[ElevenLabs / Whisper local]
  end
  UI -->|GET/POST same-origin| DASH
  DASH --> FACT
  FACT --> YT & IG & TT
  CH -->|imports shared modules| FACT
  CH --> GEM & ELEVEN
  CH -->|upload tools via CDP| YT & IG & TT
  DASH --> SEC
  CH --> SEC
  AGENT --> WIKI
  AGENT --> CH & DASH & FACT
```

## Components

| Component | Location | Responsibility |
|---|---|---|
| Dashboard app | `apps/dashboard` | HTTP server on `127.0.0.1:4317`, API routes, vanilla JS UI, CLI (`start`, `--port`, `--channel`, `--no-open`), tests |
| Platforms library | `packages/platforms` | Channel discovery/config, channel CLI + upload/CDP tools (YouTube, Instagram, TikTok), stats collectors (YouTube, Instagram, TikTok, promo), comment collection/suggestions/replies, redaction, OAuth CLI |
| Episode pipeline | `packages/pipeline` | Shared schema/plan/timeline/scaffold, audio mix, captions/Whisper alignment, QA (spec + loop seam), upload sheets, default neutral look (`look/`), generic CLIs and helper tools; parameterised by each channel's `pipeline.config.ts` |
| Channel template & generator | `templates/channel`, `packages/platforms/tools/channel` | `npm run channel:new -- <slug> "<Name>"` copies the neutral template (config, default look, channel wiki, 4-second dry-run sample), writes `channel.json`, generates neutral avatar/banner and refuses existing folders |
| Example channel projects | `channels/<slug>` | Content & look bible, episodes (`script.md`, `spoken.md`, `work/`), channel renderer (`src/render`), `pipeline.config.ts` (format limits + brand templates), channel-specific features (promo, instagram auth, stats, evidence, scenes), channel wiki; creative content is not reusable |
| Shared wiki | `wiki/` | OKF-v0.3 knowledge bundle shared by all channels (hooks, production, release, platforms, formats) |
| Agent tooling | `.claude/` | Rules (scoped), channel-neutral skill (`episode-factory`) plus channel-specific skills, PreToolUse hook (security audit gate), settings |
| Docs | `docs/` | `architecture/` (this), `superpowers/` (specs + plans for repo-wide changes) |

Inside `packages/platforms` every component is a top-level folder and modules are imported via the
package subpath export (`@youtube-factory/platforms/<module>`):

```text
packages/platforms/
  channels/   discover.ts, config.ts, types.ts
  stats/      youtube, instagram, tiktok, tiktok-comments, comments, promo, collect, concurrency
  comments/   history, paths, reply, suggest, tiktok-reply
  youtube/    client (Data API), auth (OAuth tokens), oauth-grant (loopback flow helpers)
  promo/      paths, history
  security/   redact
  paths.ts    per-channel paths + repoRoot()
  cli/        youtube-auth.ts
  tools/      channel/ + youtube-upload/, instagram-upload/, tiktok-upload/
```

## Runtime flows

### 1. Dashboard stats & comments

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as apps/dashboard server
  participant F as packages/platforms
  participant P as Platform APIs
  B->>S: GET /api/stats?channel=<slug>
  S->>S: validate Host/Origin · check 60 s cache
  alt cache miss (or refresh=1)
    S->>F: collectDashboard(channel)
    F->>P: YouTube / Instagram / TikTok / promo reads (parallel, bounded)
    P-->>F: JSON payloads
    F-->>S: DashboardData { youtube, instagram, tiktok, comments, promo, errors }
    S->>S: cache result; dedupe concurrent collects per slug
  end
  S-->>B: JSON (tokens redacted from error strings)
```

- Disabled platforms (status `todo` or empty id) are not collected; their sections are `null`.
- Each collector catches its own failures into an error string; one broken platform never hides
  the others.
- The page is split into `page.html`, `page.css`, `page.js` served same-origin under a strict CSP.

### 2. Reply suggestions and posting

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Dashboard server
  participant F as packages/platforms
  participant C as DeepSeek CLI
  participant P as Platform API
  B->>S: POST /api/comments/suggest { channel, regenerate }
  S->>F: suggestComments(...) — serialized per channel
  F->>C: deepseek -p (deepseek-flash, tool-less, JSON schema, timeout 120 s)
  F-->>S: suggestions + cost (appended to cost.jsonl, cached in suggestions.json)
  B->>S: POST /api/comments/reply { channel, platform, id, text, suggestion }
  S->>F: postCommentReply(...)
  F->>P: verify comment belongs to own channel → reply (YouTube OAuth / IG Graph / TikTok CDP)
  F-->>S: replyId + action (sent/edited) → appendReplyHistory
```

- Suggestions use the channel voice (`content/comments/voice.md`), the channel wiki voice/rules
  and examples from the channel's `docs/wiki/factory/own-comments.md`.
- The suggestion call runs the DeepSeek CLI (`deepseek -p`, default model `deepseek-flash`;
  override via `COMMENTS_SUGGEST_MODEL` / `DEEPSEEK_CLI_PATH`).
- Reply posting requires the channel's own token (YouTube) or account token (Instagram) or a
  logged-in Chrome profile on the channel CDP port (TikTok).
- Rejected suggestions are appended to the history ledger for feedback.

### 3. Episode production pipeline (per channel)

```text
episode:new (scaffold) → script/look/characters [G1] → prompts & images [G2] → voice [G3]
→ captions (Whisper + script alignment) → timeline (cuts anchored to spoken words)
→ build (Remotion render + ffmpeg mix) → QA (ffprobe/loudnorm/loop) [G4]
→ upload (YouTube / Instagram / TikTok tools) [G5] → post-release stats
```

- Every channel has the same stage CLI shape; the scripts point to the generic CLIs in
  `packages/pipeline/cli/*` and run from the channel folder, which supplies `pipeline.config.ts`.
- New channels start from `templates/channel/` and the shared neutral look
  `@youtube-factory/pipeline/look`; existing example channels keep their own Remotion looks.
  `npm run test:new-channel` verifies the generator end to end (create, typecheck, test,
  `episode:new`, `dry-run`) in a temporary folder and removes only that folder.
- Format parameters (duration caps, shot counts, loop-back, motions, scenes on/off, Whisper
  language) and brand copy (scaffold + upload sheet templates) live in
  `channels/<slug>/pipeline.config.ts`.
- Human gates G1–G5 are enforced by the skills/rules (channel-neutral
  `.claude/skills/episode-factory/SKILL.md` plus channel-specific rules), not by code.

### 4. Release & platform automation

- YouTube: Data API upload via OAuth token + resumable upload; channel's own OAuth grant.
- Instagram: Graph API (`media` container → publish) or web UI automation via Playwright/CDP.
- TikTok: web Studio via Playwright/CDP on a dedicated Chrome profile + CDP port.
- Release tools read `channel.json` for profiles/ports/accounts; ledgers record publish intents
  and results in `content/<platform>/history.jsonl` (local-only).

### 5. Knowledge loop (agent memory)

- `wiki/index.md` → shared pages (German, OKF-v0.3) with frontmatter, trust tiers and `log.md`.
- `channels/<slug>/docs/wiki/` → channel-specific bundles (voice, look, rules, episodes, decisions).
- `npm run wiki:check` validates structure, links and `repo:` sources for `wiki/` and every
  channel wiki.
- Learnings flow back from production into the wiki; skills point to the wiki instead of
  duplicating knowledge.

## Key data contracts

| File | Scope | Purpose |
|---|---|---|
| `channel.json` | channel | slug/name/handle, platform activation (`youtube.channelId`, `instagram.account`, `tiktok.account`, status), CDP ports, assets |
| `pipeline.config.ts` | channel | pipeline format limits/feature flags and brand templates (scaffold, upload sheet) |
| `content/bible/look.md`, `content/voice.md` | channel | visual and voice bible |
| `content/library/audio/` | channel | music/SFX masters + `SOURCES.md` licensing provenance |
| `episodes/<id>-<slug>/` | episode | human files (`script.md`, `spoken.md`, `prompts.md`, `upload.md`) + `work/` machine files (`plan.json`, `episode.json`, `captions.json`, media) |
| `content/comments/voice.md` | channel | reply voice for suggestions |
| `content/promo/config.json` | channel | promo queries, limits, blocklists, approval flag |
| `content/*/history.jsonl`, `cost.jsonl` | channel/global | local-only operational ledgers (gitignored) |

## Where to change what

| I want to… | Touch |
|---|---|
| add a channel | `npm run channel:new -- <slug> "<Name>"` (from root), then edit the generated look under `channels/<slug>/` |
| change what new channels get | `templates/channel/` and `packages/platforms/tools/channel/new-channel.mjs` |
| change the default look for new channels | `packages/pipeline/look/` |
| change dashboard API/UI | `apps/dashboard/server.ts`, `page.{html,css,js}` + tests |
| add/modify a platform collector | `packages/platforms/stats/` (+ tests) |
| change comment reply behavior | `packages/platforms/comments/` |
| adjust OAuth flow | `packages/platforms/cli/youtube-auth.ts`, `packages/platforms/youtube/` |
| change a channel or upload tool | `packages/platforms/tools/` |
| change a channel's look | `channels/<slug>/src/render/` |
| change an episode format limit or brand copy | `channels/<slug>/pipeline.config.ts` |
| change shared pipeline behaviour | `packages/pipeline/` (+ tests) |
| record a learning | `wiki/<page>.md` + `wiki/log.md` or channel wiki |
| change agent rules/skills/hooks | `.claude/` (+ `npm run test:hooks`) |
