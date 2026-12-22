# YouTube Factory — Shared Multi-Channel Dashboard — Design

**Date:** 2026-12-20
**Status:** Approved

## Intent and why

The human is building a portfolio of Shorts channels (currently `pumper-papst` and
`wissens-walter`). The dashboard that Pumper Papst already has (stats for YouTube,
Instagram, TikTok, unanswered comments with AI reply suggestions and posting, promo
comments) should not be built a second time for Wissens-Walter or for any future channel.

The main goal is a **generic YouTube Factory** at the top level of
`<repo>\` — a sibling folder next to the channel projects
(`youtube-factory/`). It owns the shared dashboard code once. Channels are inputs to
it: **every new channel gets a dashboard automatically** by dropping a new channel
project next to it with a `channel.json`.

## Goals

- New folder `<repo>\youtube-factory\` containing the dashboard
  server, the page, the stats collectors and the comment-reply logic — moved out of
  `pumper-papst`, so there is exactly one copy.
- Channel discovery by convention: every sibling folder of the factory that has a
  `channel.json` (at its root, or a single `channels/<slug>/channel.json`) is a channel.
  No registry file to maintain. A new sibling folder + `channel.json` → dashboard tab,
  data collection, comments and voice — no dashboard code.
- `npm run dashboard` in the factory starts one local server (`127.0.0.1:4317`) whose
  page has a channel switcher in the header (one tab per discovered channel). Each
  channel shows its own YouTube / Instagram / TikTok stats, unanswered comments, and —
  only if the channel uses it — promo comments.
- Pumper Papst keeps working exactly as today (same sections, same data, same voice for
  reply suggestions). Wissens-Walter gets the dashboard for its live YouTube channel;
  Instagram/TikTok show as "not connected yet" until those accounts exist. YouTube stats,
  comments and reply suggestions for Walter work read-only right away; posting YouTube
  replies as Wissens-Walter needs a one-time per-channel OAuth grant
  (`npm run youtube:auth -- wissens-walter`), because Google OAuth grants are bound to
  one brand channel.
- Existing pumper-papst CLI commands (`comments:*`, `promo:*`, `episode:success`) keep
  working against the shared modules.
- `npm run dashboard` also works from inside each channel project (delegates to the
  factory CLI, pre-selecting that channel).

## Non-goals

- Building the rest of the future factory (episode pipeline, image/voice tools, channel
  creation wizard). Only the dashboard is in this task.
- Moving Wissens-Walter's episode pipeline, or refactoring pumper-papst's promo tooling
  beyond import shims.
- Refreshing/creating Instagram or TikTok tokens, or creating accounts. (YouTube OAuth
  is the exception: the factory ships `youtube:auth -- <slug>` because per-channel
  grants are required for YouTube replies; the human still does the consent click.)
- Writing the learning-round wiki pipeline for WW (dashboard only writes the per-channel
  raw ledgers under that channel's `content/comments/`).
- Hosting, phones, other machines (stays local-only `127.0.0.1`).

## Anti-goals (failure even if it technically works)

- A second copy of the dashboard code in `wissens-walter` (or anywhere else).
- Hard-coded Pumper-Papst values in factory code (channel ID, TikTok account, voice
  prompt wording, promo section assumed).
- A token, client secret or auth URL in page HTML/JSON, logs, or git.
- Numbers shown for the wrong channel (e.g. Walter's tab showing Pumper's data).
- One broken/unconfigured platform blanks the whole channel's dashboard or crashes the
  server for the other channel.

## Constraints

- Node 22, TypeScript ESM, `tsx` CLI in `src/cli/`, modules in `src/<area>/` with
  colocated vitest tests, scripts named `<area>:<verb>` in `package.json`.
- No new runtime dependencies beyond what pumper-papst already uses (Node `http` server;
  plain HTML/CSS/JS frontend with no CDN; `playwright-core` only in `tiktok-reply.ts`).
- Factory `package.json` declares its own deps (`playwright-core`; dev: `tsx`,
  `typescript`, `vitest`, `@types/node`). `npm install` in the factory, or a directory
  junction to `../pumper-papst/node_modules` like `wissens-walter` does.
- Factory is not inside pumper-papst's git repo; it gets its own `.gitignore`
  (`node_modules/`, `.secrets/`, `.cache/`).

## Approaches considered

- **A (chosen): factory owns the shared dashboard; channels are discovered by convention.**
  Move the dashboard/stats/comments modules out of `pumper-papst/src` into
  `youtube-factory/src`, parameterize everything by channel, discover channels from
  sibling `channel.json` files, add a channel switcher to the page. Pumper-papst keeps
  re-export shims for the promo modules its CLI still imports, and its `comments:*` /
  `episode:success` CLIs import the moved modules.
- **B (rejected): factory folder that imports collectors from `../pumper-papst/src/...`.**
  Fastest to a working dashboard, but the generic factory would depend on one specific
  channel's repo; moving later is the same refactor as A.
- **C (rejected): copy the dashboard into each project.** Builds it twice — exactly what
  the human does not want.

## Design

### Top-level layout

```text
<repo>\
  youtube-factory\                  ← NEW, generic, channel-agnostic
    package.json                     scripts: dashboard, test
    tsconfig.json  vitest.config.ts  .gitignore
    .secrets\
      youtube-client.json            OAuth client (Desktop app) — for youtube:auth
      youtube-oauth.json             optional shared READ token (any valid token can
                                       read public channel/video/comment data)
    src\
      channels\                      discovery + channel.json parsing + capabilities
      paths.ts                       project-relative data paths (IG token, promo,
                                     tiktok history/config) — replaces pumper's
                                     instagram/paths.ts + promo/paths.ts usage in the
                                     moved collectors
      dashboard\                     server.ts, page.html (+ tests)
      cli\dashboard.ts               starts server, --port, --no-open, --channel
      cli\youtube-auth.ts            per-channel YouTube OAuth grant (npm run youtube:auth -- <slug>)
      stats\                         youtube, instagram, tiktok, tiktok-comments,
                                     comments, promo, collect, types (+ tests)
      comments\                      history, paths, reply, suggest, tiktok-reply (+ tests)
      youtube\                       client.ts (from promo/youtube.ts), auth.ts
      promo\                         paths.ts, history.ts (moved; store helpers)
    docs\superpowers\specs\2026-12-20-factory-dashboard-design.md
    README.md                        discovery rule, new-channel checklist, secrets
  pumper-papst\
    channel.json                     ← NEW (root channel.json)
    content\comments\voice.md        ← NEW (current reply-voice rules moved out of code)
    .secrets\youtube-oauth.json      stays — Pumper's own OAuth grant (writes)
    src\promo\{youtube,auth,paths,history}.ts   re-export shims to the factory
    src\stats\success.ts             stays; type import from factory
    … dashboard/stats/comments modules removed
  wissens-walter\
    channels\wissens-walter\channel.json   kept where it is (nested discovery)
    content\comments\voice.md        ← NEW: Walter's reply voice
    package.json                     + "dashboard" script delegating to the factory
    .secrets\youtube-oauth.json      added later via youtube:auth (not required for
                                       reading stats/comments)
```

### Channel discovery (`src/channels/discover.ts`)

- Factory root = `import.meta.dirname` chain (the `youtube-factory` folder). Parent =
  its parent (`<repo>`). Injectable via `--channels-dir`/option for
  tests.
- For every direct child directory of the parent, skipping the factory itself, dot
  directories (`.chrome-profiles`) and `node_modules`:
  1. `<project>/channel.json` exists → one channel (canonical layout: one channel per
     sibling project).
  2. otherwise every `<project>/channels/*/channel.json` found → one channel per
     config, each with `projectRoot` = the project folder (they share that project's
     `content/`, `.secrets/`, `docs/wiki/` — the layout Wissens-Walter's
     `tools/channel` studio tooling assumes). This also means WW's `channel:new`
     creating a second nested config never makes the project disappear from the
     dashboard.
  3. otherwise not a channel project → skipped.
- A config that is not valid JSON or lacks a usable structure is skipped and reported
  in `errors` (logged at startup; surfaced in `/api/channels`), never crashes startup.
- Slug = `channel.json.slug` or the folder name; must be unique (duplicate → later one
  skipped with an error). Sorted by display name.
- Each resolved channel (`ChannelInfo`) carries:
  `{ slug, name, handle, projectRoot (absolute), channelConfigDir, config, capabilities }`.
  README recommends the canonical layout (new channel = new sibling project folder
  with its own `channel.json`).

### `channel.json` contract

Reuses the shape Wissens-Walter's tooling already writes:

```jsonc
{
  "slug": "pumper-papst",
  "name": "Pumper Papst",
  "handle": "@pumperpapst",
  "youtube":   { "channelId": "UCDYuYD2jEMrWHX7BQssVc0w", "status": "done" },
  "instagram": { "account": "pumperpapst", "status": "done" },
  "tiktok":    { "account": "pumperpapst", "status": "done" }
}
```

Capability rules (derived in `src/channels/config.ts`):

| Section | Enabled when | Notes |
|---|---|---|
| YouTube stats + comments | `youtube.channelId` non-empty and `youtube.status !== "todo"` | reads with the channel's own token if present, else the factory's shared read token |
| YouTube reply posting | YouTube enabled **and** `<project>/.secrets/youtube-oauth.json` exists | OAuth grants are per brand channel; without an own token Send is disabled with a hint to run `youtube:auth` |
| Instagram stats + comments + replies | `instagram.account` non-empty and `instagram.status !== "todo"` | token from `<project>/.secrets/instagram-token.txt` |
| TikTok stats + comments + replies | `tiktok.account` non-empty and `tiktok.status !== "todo"` | reads `<project>/content/tiktok/history.jsonl`; public web scrape; replies via channel's CDP port |
| Promo comments | `<project>/content/promo/config.json` exists | reads `content/promo/{history.jsonl,targets.json}` |
| Reply suggestions | for every enabled platform | voice: `<project>/content/comments/voice.md` (optional) |

- Wissens-Walter's existing `channel.json` (nested under `channels/wissens-walter/`)
  already has YouTube `done`, Instagram/TikTok `todo` → YouTube enabled, IG/TikTok show
  the "not connected yet" placeholder.
- Pumper Papst gets a new root `channel.json` with all three platforms `done`.
- Disabled platforms are **not collected at all** (no failed API calls, no tokens read).
  Their data fields in `DashboardData` are `null` and their `errors.*` are `null`; the
  page shows a muted "not connected yet" note using capabilities from `/api/channels`.
  The promo section is hidden when the capability is off.
- New channel checklist (README): create sibling folder, add `channel.json`
  (slug/name/handle + platform blocks as they go live), optionally
  `content/comments/voice.md`; start the factory dashboard → tab appears.

### Secrets model

- **YouTube tokens are per brand channel.** A Google OAuth grant (`youtube.force-ssl`)
  is bound to the one brand channel chosen at consent — pumper's token is Pumper Papst,
  and `comments.insert` only works for that channel. Any valid token can *read* public
  channel/video/comment data for any channel.
  - Resolution order for a channel's reads: `<project>/.secrets/youtube-oauth.json`
    (channel's own grant) → `<factory>/.secrets/youtube-oauth.json` (shared read token,
    set up once by copying pumper's file; keeps new channels readable before they have
    their own grant) → env `YOUTUBE_TOKEN_FILE` override wins over both (new, small).
  - Writing (reply posting) uses only the channel's own token and is a capability
    (`youtubeReplies`), off when the project has no `.secrets/youtube-oauth.json`.
  - Pumper-Papst keeps its existing `.secrets/youtube-oauth.json` → all its features
    work unchanged. Wissens-Walter reads with the shared token; replies enabled after
    a one-time `npm run youtube:auth -- wissens-walter`.
- **`npm run youtube:auth -- <slug>`** (factory CLI, adapted from `promo-auth.ts`):
  reads the OAuth client from factory `.secrets/youtube-client.json`, runs the same
  loopback consent flow and prints the URL for the human, then verifies via
  `channels.list?mine=true` that the granted channel matches the channel's
  `youtube.channelId` (warns/refuses on mismatch) and writes
  `<project>/.secrets/youtube-oauth.json`. Pumper's own `promo:auth` stays untouched
  and continues to write pumper's file.
- **Per channel** (`<project>/.secrets/`): `instagram-token.txt` (Unified Login System
  User token bound to that channel's IG account). Pumper already has it; WW will add it
  when its IG account exists.
- Tokens never leave the server; every error/warning is redacted against the tokens
  actually used for that channel (plus the `EAA…` pattern already redacted).

### Modules moved from `pumper-papst` to `youtube-factory`

| From `pumper-papst/src/` | To `youtube-factory/src/` |
|---|---|
| `dashboard/server.ts`, `page.html`, `server.test.ts` | same paths |
| `cli/dashboard.ts`, `cli/dashboard.test.ts` | same paths |
| `stats/{collect,comments,instagram,promo,tiktok,tiktok-comments,types,youtube}.ts` + their tests | same paths |
| `comments/{history,paths,reply,suggest,tiktok-reply}.ts` + tests | same paths |
| `promo/youtube.ts` | `youtube/client.ts` |
| `promo/auth.ts` (+ test) | `youtube/auth.ts` |
| `promo/paths.ts` (+ test), `promo/history.ts` | `promo/paths.ts`, `promo/history.ts` |

Internal imports are rewritten to the new paths (e.g. `../youtube/client`). In
`pumper-papst`, `src/promo/youtube.ts`, `auth.ts`, `paths.ts`, `history.ts` become
one-line re-export shims (`export * from '../../../youtube-factory/src/...'`) so
`promo-*` and `comments-list/reply` CLIs work unchanged.

`pumper-papst/src/stats/success.ts` (+ test) stays in pumper-papst; it only imports the
`DashboardData` type from the factory path.

### Collector changes (make it channel-agnostic)

- `stats/youtube.ts`: delete the hard-coded `YOUTUBE_CHANNEL_ID`; `channelId` is
  required input.
- `stats/comments.ts`: same — no default channel id. Instagram/TikTok sub-collectors
  run only when enabled; TikTok receives the channel's account explicitly.
- `stats/tiktok.ts` / `tiktok-comments.ts`: remove the `'pumperpapst'` default account;
  account comes from channel config (fallback `<project>/content/tiktok/config.json`).
- `stats/collect.ts`: takes a resolved channel context
  (`{ projectRoot, config, capabilities, sharedSecretsDir }`) — or a convenience
  `collectForProject(projectRoot)` that loads `<project>/channel.json` (or the single
  nested config). Runs only enabled collectors; promo only when enabled. Same
  `DashboardData` shape (no breaking change for the page). YouTube read token resolved
  as own → shared (see Secrets model); a missing shared token only surfaces as the
  YouTube section error/warning, other sections still render.
- `comments/reply.ts`: YouTube ownership check uses the channel's
  `youtube.channelId` (not promo config); posting **requires the channel's own**
  `.secrets/youtube-oauth.json` — with only the shared read token the endpoint returns
  a clear 400 ("YouTube replies for <name> need their own token — run
  youtube:auth -- <slug>") without calling the API; Instagram token from channel
  project `.secrets`; TikTok reply CDP port = `TT_CDP_PORT` env → `tiktok.cdpPort` →
  channel `cdpPort` → `9222`.
- `comments/suggest.ts`: remove the hard-coded Pumper-Papst instructions. Base prompt
  is generic and uses the channel's display name (“Du bist die Stimme des Kanals
  <name> …”, same format rules: 1–2 sentences, ≤200 chars, TikTok ≤150, react to the
  comment/video, no emojis/links/self-promo/insults, JSON schema unchanged). If
  `<project>/content/comments/voice.md` exists it is appended to the system prompt.
  `docs/wiki/voice|rules|factory/own-comments.md` under the channel project are still
  appended when present (unchanged behaviour for pumper). Cache/history/cost stay per
  channel at `<project>/content/comments/`.
  - `pumper-papst/content/comments/voice.md` gets the current hard-coded text
    (Pumper Papst, trockener Prediger-Ton) so its suggestions stay identical.
  - `wissens-walter/content/comments/voice.md` gets a first-draft Walter voice
    (trocken-humorvoll, warm, Besserwisser den man mag, 1–2 sentences, no emojis) —
    derived from WW's `content/voice.md` / `docs/format-strategy.md`, with 2–3 example
    replies.

### Server API (`src/dashboard/server.ts`)

- `createDashboardServer(options)` takes an injected channel list (default: discovery),
  per-channel collectors (default `collectForProject`), per-channel caches (60 s each),
  injectable suggest/reply for tests.
- `GET /` → `page.html`.
- `GET /api/channels` → `{ channels: [{ slug, name, handle, platforms: { youtube, youtubeReplies, instagram, tiktok, promo } }], errors: [...] }`. No secrets.
- `GET /api/stats?channel=<slug>[&refresh=1]` → that channel's `DashboardData`.
  Missing/unknown channel → 404 `{ error: "unknown channel: <slug>" }`.
- `POST /api/comments/suggest` body `{ channel, regenerate? }` → suggestions for that
  channel (voice, cache, cost per channel). Missing channel → 400; unknown → 404.
- `POST /api/comments/reply` body `{ channel, platform, id, text, suggestion }` →
  same guards as today (comment must be open in that channel's current collection; POST
  checks: loopback host, origin match, JSON content-type, 64 KB body limit; tokens
  redacted).
- `GET /api/stats` and POST routes without `channel` are rejected (400/404), never
  guessed.

### Page (`src/dashboard/page.html`)

- Header: eyebrow `YouTube Factory`, title = active channel's name (+ "Dashboard").
  Below the header: a channel tab bar, one tab per discovered channel (active state),
  hidden when only one channel.
- Selected channel lives in the URL (`?channel=<slug>`, `history.replaceState`) so
  reload/share keeps it; initial selection = URL → `--channel` from CLI → first tab.
- Switching tabs clears rendered sections, loads `/api/stats?channel=<slug>`; all
  POSTs include `channel`. Refresh refreshes the active channel.
- Sections per capabilities: YouTube / Instagram / TikTok enabled → as today; disabled
  → compact muted "Not connected yet" body; promo disabled → section hidden. Comment
  chips show enabled platforms; disabled ones read "not connected".
- When `youtubeReplies` is off, YouTube comment cards render the suggestion box as
  usual but Send is disabled with the hint `YouTube replies need a Wissens-Walter token
  — run: npm run youtube:auth -- <slug>`.
- Everything else (tiles, cards, tables, reply box, banners, de-DE formatting)
  unchanged.

### CLI (`src/cli/dashboard.ts`, `src/cli/youtube-auth.ts`)

- Dashboard args: `--port <n>` (default 4317, `DASHBOARD_PORT`), `--no-open`,
  `--channel <slug>` (initial channel; unknown slug → error exit 1). Existing
  port-in-use behavior kept.
- Each channel project's `npm run dashboard` runs
  `tsx ../youtube-factory/src/cli/dashboard.ts --channel <slug>` (added for
  wissens-walter, repointed for pumper-papst).
- `npm run youtube:auth -- <slug>` in the factory: human-in-the-loop OAuth consent
  (prints URL, loopback callback on a random port, same flow as `promo-auth.ts`),
  verifies the granted channel, writes `<project>/.secrets/youtube-oauth.json` for the
  channel (see Secrets model). Refuses an unknown channel.

### pumper-papst changes

- Add root `channel.json`, `content/comments/voice.md`.
- Remove moved files; replace `src/promo/{youtube,auth,paths,history}.ts` with
  re-export shims (keep their tests where they live or move with the modules — builder
  call: move the tests next to the moved modules).
- Update imports in `src/cli/comments-history.ts` and `src/cli/episode-success.ts`
  (`collectForProject(process.cwd())`); `stats/success.ts` type import.
- `package.json`: `dashboard` script points at the factory CLI with
  `--channel pumper-papst`.
- Verify `npx tsc --noEmit` and the full vitest suite still pass in pumper-papst.

### wissens-walter changes

- Add `content/comments/voice.md` (Walter voice for reply suggestions).
- `package.json`: add `dashboard` script delegating to the factory CLI.
- Nothing else: `channel.json`, `tools/channel/` and the episode pipeline stay as is.

### Tests (factory, vitest)

- `channels/discover.test.ts`: temp dirs — root `channel.json`, nested
  `channels/<slug>/channel.json`, non-channel folders, factory itself and dot dirs
  ignored, invalid JSON skipped with error, duplicate slug handling, sorted output.
- `channels/config.test.ts`: capability rules per platform, disabled when `todo` or
  missing id; `youtubeReplies` only with the project's own token file.
- `stats/collect.test.ts`: only enabled platforms collected; disabled ones `null` with
  `errors` null; promo skipped without config; no hard-coded channel fallbacks; token
  resolution own → shared → env override.
- `comments/suggest.test.ts`: generic base prompt (no "Pumper Papst" in code); channel
  `voice.md` appended; wiki files appended when present; per-channel cache/history paths.
- `comments/reply.test.ts`: YouTube reply refused with the hint when the channel only
  has the shared read token; works with own token and channel's channelId.
- `dashboard/server.test.ts`: `/api/channels`, per-channel `/api/stats` + separate
  caches + refresh, unknown channel 404, suggest/reply need `channel` and use that
  channel's root, POST security checks and redaction preserved.
- `cli/dashboard.test.ts`: port-in-use error kept; unknown `--channel` exits 1.
- `cli/youtube-auth.test.ts`: unknown channel refused; mismatch between granted
  channel and `channel.json` youtube.channelId refused (mocked exchange/API).
- Moved tests (youtube, instagram, tiktok, tiktok-comments, comments, promo, reply,
  history, auth, paths) adapted to removed constants/required channel ids.
- Manual: `npm run dashboard` in factory → pumper tab shows live data as before; WW tab
  shows YouTube stats/comments + "not connected" for IG/TikTok, no promo, YouTube Send
  disabled with the youtube:auth hint; a throwaway third folder with `channel.json`
  shows up as a tab without code changes.
- Human step after the build (not automated): run `npm run youtube:auth -- wissens-walter`
  once if Walter should post YouTube replies from the dashboard.

## What's left to the builder

- Exact discovery error wording / logging.
- Whether pumper's moved module tests live in the factory (recommended) or stay as
  thin shims — no behaviour difference.
- Visual details of the tab bar (within the existing page style).
- Whether to `npm install` in the factory or junction `node_modules` to
  `../pumper-papst/node_modules`.
- Draft wording of `wissens-walter/content/comments/voice.md`.
- Order of implementation (suggested: copy/move modules + fix imports + tests green →
  channel config/discovery → collector parameterization → server → page → CLIs →
  project wiring → end-to-end manual check).
