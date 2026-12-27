# @youtube-factory/platforms

Shared library for the YouTube Factory monorepo. Channel-agnostic logic used by the dashboard
app and by channel scripts: channel discovery/config, channel CLI and asset setup, YouTube/
Instagram/TikTok upload tools, platform stats collectors, open-comment collection, reply
posting and YouTube OAuth.

## Layout

Every component is a top-level folder (no `src/` nesting); modules are imported by subpath
(`@youtube-factory/platforms/<module>`, backed by the package `exports` map).

```text
packages/platforms/
  channels/      discovery + channel.json parsing + capabilities (config.ts)
  stats/         youtube, instagram, tiktok, tiktok-comments, comments, promo, collect, concurrency
  comments/      history, paths, reply, suggest, tiktok-reply
  youtube/       client.ts, auth.ts, oauth-grant.ts
  promo/         paths.ts, history.ts
  security/      redact.ts (token redaction for errors/logs)
  paths.ts       per-channel file paths + repoRoot()
  cli/           youtube-auth.ts (per-channel OAuth loopback flow)
  tools/         channel/ (registry, Chrome, setup, assets) + youtube|instagram|tiktok-upload/
  .secrets/      shared YouTube read token + OAuth client (gitignored)
```

The dashboard UI/server lives in `apps/dashboard` and depends on this package.

## Channel discovery

Every folder under `<repo-root>/channels/` (or `YOUTUBE_FACTORY_ROOT`) with channel config is a
channel:

1. `<project>/channel.json` → one channel (canonical layout).
2. Otherwise every `<project>/channels/*/channel.json` → one channel per config sharing the
   project's `content/`, `.secrets/` and `docs/wiki/`.

Skipped: `node_modules`, dot folders, folders without configs. A malformed config or duplicate
slug is skipped and listed in `errors` (surfaced by `/api/channels`) — it never crashes discovery.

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
| YouTube stats + comments | `youtube.channelId` non-empty and `youtube.status !== "todo"` | own token if present, else shared read token |
| YouTube reply posting | YouTube enabled **and** `<project>/.secrets/youtube-oauth.json` exists | per-channel OAuth grant; run `npm run youtube:auth -- <slug>` |
| Instagram stats + comments + replies | `instagram.account` and `status !== "todo"` | token from `<project>/.secrets/instagram-token.txt` |
| TikTok stats + comments + replies | `tiktok.account` and `status !== "todo"` | public video list from TikTok's embed page (newest 10) plus `content/tiktok/history.jsonl`; replies via the channel's CDP port, or that of `tiktok.chromeOf` |
| Promo comments | `content/promo/config.json` exists | reads `content/promo/{history.jsonl,targets.json}` (local data, gitignored) |
| Reply suggestions | every enabled platform | voice from `<project>/content/comments/voice.md` and the channel wiki's `factory/own-comments.md`; runs `deepseek -p` with model `deepseek-flash` (override: `COMMENTS_SUGGEST_MODEL`, `DEEPSEEK_CLI_PATH` or legacy `CLAUDE_CLI_PATH`; Windows default wrapper `~/.claude/deepseek.ps1`) |

Disabled platforms are not collected at all (no API calls, no tokens read) — their data and
errors are `null`.

## Secrets model

- `.secrets/youtube-oauth.json` — shared YouTube **read** token.
- `.secrets/youtube-client.json` — OAuth desktop client used by `youtube:auth`.
- `<project>/.secrets/youtube-oauth.json` — channel's own grant to **post** replies as that channel.
- `<project>/.secrets/instagram-token.txt` — Instagram token for that channel's account.
- `.secrets/` is gitignored everywhere; tokens are redacted from errors (`security/redact.ts`)
  and never appear in HTML/JSON/logs/commits.

## Scripts

```bash
npm run test -w @youtube-factory/platforms       # vitest
npm run typecheck -w @youtube-factory/platforms  # tsc --noEmit
npm run youtube:auth -w @youtube-factory/platforms -- <slug>
```
