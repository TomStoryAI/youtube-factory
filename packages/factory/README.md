# YouTube Factory

Shared multi-channel dashboard for the Shorts channels in this repo under `channels/`
(currently `pumper-papst` and `wissens-walter`). The factory owns the dashboard server,
page, stats collectors and comment-reply logic **once**; every channel is just data
(config + optional voice + tokens in its own project folder).

## Layout

The factory is a package in the YouTube Factory monorepo; channels sit under `channels/`
and the shared knowledge lives in `wiki/`:

```text
<repo>\
  wiki/                      shared knowledge (OKF wiki)
  channels/
    pumper-papst/            channel project
    wissens-walter/          channel project
  packages/
    factory/                 this package
```

Inside the factory, every component is a top-level folder (no `src/` nesting):

```text
packages/factory/
  channels/      discovery + channel.json parsing + capabilities
  dashboard/     server.ts, page.html (+ tests)
  cli/           dashboard.ts (server + --channel), youtube-auth.ts (per-channel OAuth)
  stats/         youtube, instagram, tiktok, tiktok-comments, comments, promo, collect
  comments/      history, paths, reply, suggest, tiktok-reply
  youtube/       client.ts, auth.ts, oauth-grant.ts
  promo/         paths.ts, history.ts
  paths.ts       per-channel file paths (IG token, own YouTube token, voice.md)
  package.json  tsconfig.json  vitest.config.ts  README.md
  docs/superpowers/  spec + implementation plan
  .secrets/      shared YouTube read token + OAuth client (gitignored)
```

## Running the dashboard

```bash
npm run dashboard
# or from a channel project (from the repo root):
cd channels/pumper-papst && npm run dashboard
```

- Opens `http://127.0.0.1:4317` (local only). Flags: `--port <n>` (or `DASHBOARD_PORT`),
  `--no-open`, `--channel <slug>` (pre-selects a channel in the URL).
- The header has one tab per discovered channel; the selected channel lives in the URL
  as `?channel=<slug>`.
- `node_modules` in this folder is a directory junction to
  `../../channels/pumper-papst/node_modules`; `npm install` here also works.

## Channel discovery

Every folder under `channels/` (two levels up from this package) that contains channel
config is a channel:

1. `<project>/channel.json` → one channel (canonical layout: one channel per channel
   folder — recommended for every new channel).
2. Otherwise every `<project>/channels/*/channel.json` → one channel per config, all
   sharing that project's `content/`, `.secrets/` and `docs/wiki/` (studio layout used by
   `wissens-walter`).

Skipped: the factory itself, dot folders, `node_modules`, folders without configs. A
malformed config or a duplicate slug is skipped and listed in `errors` (surfaced in
`/api/channels`) — it never crashes startup or hides other channels.

## `channel.json` contract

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

`slug` defaults to the project folder name, `name` to the slug, `handle` to `""`.

| Section | Enabled when | Notes |
|---|---|---|
| YouTube stats + comments | `youtube.channelId` non-empty and `youtube.status !== "todo"` | reads with the channel's own token if present, else the factory shared read token |
| YouTube reply posting | YouTube enabled **and** `<project>/.secrets/youtube-oauth.json` exists | per-channel OAuth grant; without it Send is disabled with the `youtube:auth` hint |
| Instagram stats + comments + replies | `instagram.account` non-empty and `instagram.status !== "todo"` | token from `<project>/.secrets/instagram-token.txt` |
| TikTok stats + comments + replies | `tiktok.account` non-empty and `tiktok.status !== "todo"` | reads `<project>/content/tiktok/history.jsonl`; replies via the channel's CDP port (`TT_CDP_PORT` → `tiktok.cdpPort` → top-level `cdpPort` → `9222`) |
| Promo comments | `<project>/content/promo/config.json` exists | reads `content/promo/{history.jsonl,targets.json}` |
| Reply suggestions | for every enabled platform | voice from `<project>/content/comments/voice.md` (optional) |

Disabled platforms are not collected at all (no API calls, no tokens read) — their data
and errors are `null`, and the page shows "Not connected yet" / hides the promo section.

### New-channel checklist

1. Create a folder under `channels/` (e.g. `channels/mein-kanal/`).
2. Add `channel.json` with `slug`, `name`, `handle` and the platform blocks as they go
   live (`status: "todo"` for platforms that are not connected yet).
3. Optional: `content/comments/voice.md` with the channel's reply voice/examples.
4. Optional: `npm run youtube:auth -- <slug>` (in `youtube-factory`) for YouTube replies.
5. Start `npm run dashboard` — the new tab appears without code changes.

## Secrets model

- `<factory>/.secrets/youtube-oauth.json` — shared YouTube **read** token (any valid token
  can read public channel/video/comment data for any channel).
- `<factory>/.secrets/youtube-client.json` — OAuth desktop client used by `youtube:auth`.
- `<project>/.secrets/youtube-oauth.json` — channel's own OAuth grant; required to **post**
  YouTube replies as that channel. Resolution for reads: `YOUTUBE_TOKEN_FILE` env →
  channel's own file → factory shared file.
- `<project>/.secrets/instagram-token.txt` — Instagram token bound to that channel's account.
- `.secrets/` is gitignored everywhere; tokens never appear in HTML/JSON/logs/commits.

`npm run youtube:auth -- <slug>` in `youtube-factory` runs the loopback consent flow,
verifies via `channels.list?mine=true` that the granted channel matches
`channel.json` `youtube.channelId`, and only then writes
`<project>/.secrets/youtube-oauth.json`.

## Tests

```bash
npx tsc --noEmit
npx vitest run
```

Run both here and in each channel project, or `npm run check` at the monorepo root.
