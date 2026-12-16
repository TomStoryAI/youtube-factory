# Pumper Papst — Local Stats Dashboard — Design

**Date:** 2026-12-16
**Status:** Draft (awaiting approval)

## Intent and why

The human currently opens YouTube Studio and Instagram (and runs promo stats) to see how
Pumper Papst is doing. They want a small local dashboard with one page that shows the
YouTube and Instagram numbers without leaving the project.

Both data sources are now available on this machine:

- **YouTube:** `.secrets/youtube-oauth.json` (scope `youtube.force-ssl`), refreshed by
  `src/promo/auth.ts:ensureToken`. Channel ID `UCDYuYD2jEMrWHX7BQssVc0w`.
- **Instagram:** Unified Login System User token in `.secrets/instagram-token.txt`
  (generated in the Meta app dashboard on 2026-12-16, never expires). It works against
  `https://graph.facebook.com/v27.0` with `instagram_basic` and
  `instagram_manage_insights` granted; verified endpoints:
  - `GET /me/assigned_instagram_accounts?fields=id,username` → `17841440897653859`, `pumperpapst`
  - `GET /{ig-id}?fields=username,followers_count,follows_count,media_count,biography,profile_picture_url`
  - `GET /{ig-id}/media?fields=id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url&limit=50`
  - `GET /{media-id}/insights?metric=views,reach,saved,shares,total_interactions,likes,comments`
    (media insights are `period=lifetime`, one value each).

## Goals

- `npm run dashboard` starts a small local HTTP server on `127.0.0.1:4317` (override with
  `--port` or `DASHBOARD_PORT`) and opens the page in the default browser.
- One page showing:
  - **YouTube:** channel name, subscribers, total views, video count; list of the
    channel's uploads (newest first) with title, published date, views, likes, comments,
    link to the Short.
  - **Instagram:** `@pumperpapst`, followers, following, post count; list of Reels
    (newest first) with thumbnail, date, views, reach, likes, comments, shares, saves,
    total interactions, link to the Reel.
  - **Promo comments:** each posted promo comment (from `content/promo/history.jsonl`)
    with its text, target video (title resolved from `content/promo/targets.json` when
    present, otherwise the video ID), live like count and reply count.
  - "Last updated" timestamp, a Refresh button, and per-section error banners when one
    source fails (the other sections still render). Promo comments are an independent
    section: even when the YouTube API or token fails, the table still renders from
    history with its last-known stats and its own warning.
- Data is fetched live on each `/api/stats` request, with a short in-memory cache
  (60 s) so plain reloads do not hammer the APIs; Refresh bypasses the cache.
- Server-side only: credentials never reach the browser; server binds `127.0.0.1` only.
- Missing/invalid token or a failing API yields a readable warning in that section, never
  a crashed server or leaked token.
- Unit tests with mocked fetch for both stats collectors and the promo-comment join.

## Non-goals

- Hosting on Cloudflare, phones, or other machines (approach C was rejected).
- Historical charts, snapshot storage, or trend lines (can be added later).
- Posting, editing, viewing comments/DMs, or any write API.
- Replacing `promo:stats` history updates or `npm run episodes`.
- Instagram OAuth/refresh flows or supporting multiple accounts.
- Auto-refresh polling in the browser (manual Refresh button is enough).

## Anti-goals (failure even if it technically works)

- A token, app secret, or auth URL appears in page HTML/JSON, logs, or git.
- The server listens on a non-loopback interface.
- One failing API blanks the whole page instead of showing the other source.
- Numbers shown for the wrong account/channel (e.g. hard-coded stale values).

## Constraints

- Node 22, TypeScript ESM, `tsx` CLI in `src/cli/`, modules in `src/<area>/` with
  colocated vitest tests, scripts named `<area>:<verb>` in `package.json`.
- No new runtime dependencies (Node `http` server; plain HTML/CSS/JS frontend with no
  external CDN).
- Frontend follows the repo's existing conventions, is responsive, and reads cleanly in
  dark or light scheme (implementer loads the `dataviz` skill before building tiles).
- Secrets stay in `.secrets/` (gitignored). Token file paths:
  `.secrets/instagram-token.txt`, `.secrets/youtube-oauth.json`.

## Approaches considered

- **A (chosen): local live dashboard.** `npm run dashboard` runs a Node HTTP server on
  `127.0.0.1`; page fetches `/api/stats` live, Refresh bypasses the cache. No extra
  infrastructure, data always fresh when opened.
- **B (rejected): static HTML snapshot built by a command.** Simpler, but stale until the
  command is rerun and the file must be regenerated after every post.
- **C (rejected): Cloudflare Worker.** Available remotely, but adds deploy/secrets
  plumbing and is overkill for a small local dashboard.

Why A: keeps everything local, no new dependencies, one command to open fresh numbers,
and the same collectors can later feed B/C if needed.

## Design

### Modules and commands

| Command | Module | Purpose |
|---|---|---|
| `npm run dashboard` | `src/cli/dashboard.ts` | Starts the local server, prints the URL, opens the browser. Options: `--port <n>`, `--no-open`. |
| — | `src/dashboard/server.ts` | Node `http` server: `GET /` serves the page, `GET /api/stats` returns JSON, `GET /api/stats?refresh=1` bypasses cache. 60 s in-memory cache. |
| — | `src/dashboard/page.html` | Single-file UI (HTML/CSS/JS), no build step, fetches `/api/stats`. |
| — | `src/stats/types.ts` | Shared result types (`DashboardData`, channel/video/Reel/promo rows, warnings). |
| — | `src/stats/youtube.ts` | YouTube Data API v3 collector (injectable `fetch`). |
| — | `src/stats/instagram.ts` | Unified Login Graph API collector (injectable `fetch`). |
| — | `src/stats/promo.ts` | Reads `content/promo/history.jsonl` for posted comments and joins titles from `content/promo/targets.json`; pure latest-stats join. Live like/reply counts come from the YouTube collector using the existing `YouTubeClient.getCommentStats`. |
| — | `src/stats/collect.ts` | Runs the three parts (youtube, instagram, promo) in parallel and independently, converts thrown errors into per-section warnings (`errors.youtube`, `errors.instagram`, `errors.promo`). |

Existing files touched: `package.json` (add `"dashboard": "tsx src/cli/dashboard.ts"`),
`src/instagram/paths.ts` (add `unifiedTokenFile: '.secrets/instagram-token.txt'`).

### YouTube collector

- Token from `ensureToken('.secrets/youtube-oauth.json')` (reuses `src/promo/auth.ts`).
- Channel: `GET /channels?part=snippet,statistics&id=UCDYuYD2jEMrWHX7BQssVc0w` →
  `title`, `subscriberCount`, `viewCount`, `videoCount`; `contentDetails.relatedPlaylists.uploads`.
- Uploads: `GET /playlistItems?part=contentDetails&playlistId=<uploads>&maxResults=50`
  (paginate once or up to 50) → video IDs; `GET /videos?part=snippet,statistics&id=...`
  → title, publishedAt, viewCount, likeCount, commentCount, sorted newest first.
- Promo comments: `postedDecisions` from promo history (latest decision per commentId
  with `finalText ?? proposedText`). The promo collector builds the base rows
  (`commentId`, `videoId`, `videoTitle`, `videoUrl`, `text`, latest known `likes`/`replies`
  from the newest `stats` record in history) independent of YouTube. When the YouTube
  token is available, the YouTube collector fetches live
  `createYouTubeClient().getCommentStats(token, id)` per comment in parallel and
  overwrites the counts; any failed fetch keeps the history count and adds a promo
  warning. `videoTitle`/`videoUrl` come from `targets.json` by `videoId` when found,
  otherwise `videoTitle` = videoId and `videoUrl` = `https://www.youtube.com/watch?v=<videoId>`.
  If the YouTube token or channel call fails, promo still renders from history.

### Instagram collector

- Reads `.secrets/instagram-token.txt`, trimmed; missing/empty → throws a clear setup
  error naming the path (shown as the Instagram section warning).
- Resolves account ID + username from `/me/assigned_instagram_accounts?fields=id,username`
  (first account; error if none).
- Profile: `GET /{ig-id}?fields=username,followers_count,follows_count,media_count,biography,profile_picture_url`.
- Media: `GET /{ig-id}/media?...&limit=50`, keep `media_product_type === 'REELS'` (and
  other media if present, labelled by type), sorted newest first.
- Per Reel insights (`metric=views,reach,saved,shares,total_interactions,likes,comments`,
  `period=lifetime`): called for each Reel (up to 20 newest), in parallel with small
  concurrency; a failed insights call yields `null` metrics for that Reel plus a warning,
  not a failed section.
- API errors surface the Graph error message (never the token; strip `access_token` from
  any message).

### Dashboard data shape (`GET /api/stats`)

```jsonc
{
  "generatedAt": "2026-12-16T...Z",
  "cached": false,
  "youtube": {
    "channel": { "id": "...", "title": "...", "subscribers": 0, "views": 0, "videos": 0 },
    "videos": [{ "videoId": "...", "title": "...", "publishedAt": "...", "views": 0, "likes": 0, "comments": 0 }],
    "warnings": []
  },
  "instagram": {
    "profile": { "username": "pumperpapst", "followers": 1, "following": 0, "posts": 3 },
    "reels": [{ "id": "...", "permalink": "...", "caption": "...", "publishedAt": "...", "thumbnailUrl": "...",
                "likes": 8, "comments": 0, "views": 189, "reach": 175, "saved": 0, "shares": 10, "interactions": 12 }],
    "warnings": []
  },
  "promo": {
    "comments": [{ "commentId": "...", "videoId": "...", "videoTitle": "...", "videoUrl": "...",
                   "text": "...", "likes": 0, "replies": 0, "live": true }],
    "warnings": []
  },
  "errors": { "youtube": null, "instagram": null, "promo": null }
}
```

A section that fails entirely is `null` with its error message in
`errors.<section>`, so the page can render the other sections. `promo` is still
populated from history when YouTube fails (`promo.comments[].live` is `false` in that
case). No token ever appears in the JSON.

### Page

- Single self-contained `page.html`: header with title, last-updated time, Refresh
  button; sections for YouTube, Instagram, Promo comments; stat tiles on top of each
  section; tables below with linked titles; loading and error states.
- Formatted with `de-DE` number formatting; links open in new tab.
- Empty states: "No videos yet", "No Reels yet", "No promo comments posted yet".

### CLI

- `src/cli/dashboard.ts`: parse `--port` (default `4317`, also `DASHBOARD_PORT`),
  `--no-open`. Start server on `127.0.0.1`, print `Dashboard: http://127.0.0.1:4317`,
  open browser (`cmd /c start "" <url>` on Windows, `open` on macOS, `xdg-open` elsewhere)
  unless `--no-open`. Handle `SIGINT`/`SIGTERM` cleanly. Port in use → clear error.

### Tests

- `src/stats/instagram.test.ts`: mocked fetch covering profile/media/insights parse,
  insights failure tolerance, missing token error, token never in thrown messages.
- `src/stats/youtube.test.ts`: mocked fetch covering channel, uploads, videos, promo
  comment stats and fallback.
- `src/stats/promo.test.ts`: latest posted decision per comment, title resolution from
  `targets.json` with videoId fallback, latest history stats record, promo rows survive
  a YouTube failure.
- `src/dashboard/server.test.ts`: `/` serves HTML, `/api/stats` returns JSON from an
  injected collector, cache hit within 60 s, `refresh=1` bypasses cache, partial errors
  preserved, no cache-control leaking.

## What's left to the builder

- Exact CSS/visual design of the page (within the repo's style, using the `dataviz`
  skill for tiles/tables).
- Whether to show Instagram media other than Reels (design keeps them labelled if
  present; simplest is to show all media with a type column).
- Refresh concurrency/caching details beyond the 60 s rule.
