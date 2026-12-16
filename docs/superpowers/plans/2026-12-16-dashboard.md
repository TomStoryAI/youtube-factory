# Local Stats Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `npm run dashboard` opens a small local page showing live YouTube channel/video stats, Instagram profile/Reel insights, and promo comment stats.

**Architecture:** A Node `http` server on `127.0.0.1:4317` serves one self-contained `page.html` and a JSON `GET /api/stats` endpoint (60 s in-memory cache, `?refresh=1` bypass). Three collectors (`youtube.ts`, `instagram.ts`, `promo.ts`) run independently in `collect.ts`; each section can fail without blanking the others. `instagram.ts` uses the Unified Login token in `.secrets/instagram-token.txt` against `graph.facebook.com/v27.0`; `youtube.ts` reuses `src/promo/auth.ts:ensureToken` and the existing `YouTubeClient.getCommentStats`.

**Tech Stack:** TypeScript ESM, Node 22 `http`, `tsx`, vitest, plain HTML/CSS/JS (no build step, no new dependencies).

**Spec:** `docs/superpowers/specs/2026-12-16-dashboard-design.md`

## Global Constraints

- Do not add runtime dependencies; frontend has no external CDN/script/font fetches.
- Server binds `127.0.0.1` only; default port `4317` (`--port` / `DASHBOARD_PORT` override).
- Never put a token, app secret, or auth URL in page HTML/JSON, thrown error messages, or logs. Strip `access_token`/token occurrences from API error text.
- Instagram API base: `https://graph.facebook.com/v27.0`, auth via `Authorization: Bearer <token>` header (not query param).
- Missing/empty `.secrets/instagram-token.txt` → readable error for the Instagram section only.
- Tests are colocated `src/**/*.test.ts` using vitest; inject `fetchImpl` into collectors.
- Commit after each task.

## Review Focus

- API error bodies or messages echoing the access token → token must be redacted before entering `warnings`/`errors`/JSON/logs.
- A Reel's `/insights` call failing or returning partial metrics → that row keeps media `like_count`/`comments_count`, insight fields become `null`, other rows still render, a warning is added.
- YouTube token missing/expired while promo history exists → promo section still returns comments from history with latest known stats (`live: false`), not `null`.
- `targets.json` missing an entry, missing file, or malformed JSON → promo rows still build with title = videoId and `https://www.youtube.com/watch?v=<videoId>`.
- Captions/titles from Instagram/YouTube containing HTML → page must render them as text (`textContent`), never via `innerHTML`.
- Port already in use → clear error naming the port/flag, process exits non-zero.

---

### Task 1: Stats types + promo history join

**Files:**
- Create: `src/stats/types.ts`
- Create: `src/stats/promo.ts`
- Test: `src/stats/promo.test.ts`

**Interfaces:**
- Produces (`src/stats/types.ts`):
  ```ts
  export interface YouTubeStats {
    channel: { id: string; title: string; subscribers: number; views: number; videos: number };
    videos: Array<{ videoId: string; title: string; publishedAt: string; views: number; likes: number; comments: number }>;
    warnings: string[];
  }
  export interface InstagramStats {
    profile: { username: string; followers: number; following: number; posts: number; biography: string; profilePictureUrl: string | null };
    reels: Array<{
      id: string; permalink: string; caption: string; publishedAt: string; thumbnailUrl: string | null;
      likes: number; comments: number;
      views: number | null; reach: number | null; saved: number | null; shares: number | null; interactions: number | null;
    }>;
    warnings: string[];
  }
  export interface PromoCommentStats {
    commentId: string; videoId: string; videoTitle: string; videoUrl: string;
    text: string; likes: number; replies: number; live: boolean;
  }
  export interface PromoStats { comments: PromoCommentStats[]; warnings: string[] }
  export interface DashboardErrors { youtube: string | null; instagram: string | null; promo: string | null }
  export interface DashboardData {
    generatedAt: string; cached: boolean;
    youtube: YouTubeStats | null; instagram: InstagramStats | null; promo: PromoStats | null;
    errors: DashboardErrors;
  }
  ```
- Produces (`src/stats/promo.ts`):
  ```ts
  export interface PromoTarget { videoId: string; title?: string; url?: string }
  export function buildPromoComments(history: HistoryRecord[], targets: PromoTarget[]): PromoCommentStats[]
  ```
  - Use `postedDecisions(history)` from `src/promo/history.ts`; one row per distinct `commentId` (latest record wins), text `finalText ?? proposedText`.
  - Latest `stats` record per `commentId` supplies `likes`/`replies` (`likeCount`/`replyCount`); default `0` when none.
  - `videoTitle` = matching target's `title` else `videoId`; `videoUrl` = matching target's `url` else `` `https://www.youtube.com/watch?v=${videoId}` ``.
  - `live` defaults `false`.

- [ ] **Step 1: Write failing test** in `src/stats/promo.test.ts`:
  ```ts
  it('builds one promo row per posted comment with target title and latest stats', () => {
    const rows = buildPromoComments(history, [{ videoId: 'v1', title: 'Gym Clip', url: 'https://www.youtube.com/shorts/v1' }]);
    expect(rows).toEqual([
      { commentId: 'c1', videoId: 'v1', videoTitle: 'Gym Clip', videoUrl: 'https://www.youtube.com/shorts/v1',
        text: 'edited text', likes: 4, replies: 2, live: false },
      { commentId: 'c2', videoId: 'vGone', videoTitle: 'vGone', videoUrl: 'https://www.youtube.com/watch?v=vGone',
        text: 'fallback proposed', likes: 0, replies: 0, live: false },
    ]);
  });
  it('ignores decisions without a commentId', () => { /* rejected/unposted decisions do not appear */ });
  ```
  Fixture history: two decisions for `c1` (first `finalText: 'old'`, later `finalText: 'edited text'`), one for `c2` with only `proposedText: 'fallback proposed'`, one decision without `commentId`; stats records for `c1` at two timestamps (latest `likeCount: 4, replyCount: 2`).

- [ ] **Step 2: Run test to verify it fails**: `npx vitest run src/stats/promo.test.ts` → FAIL (module missing).

- [ ] **Step 3: Implement `types.ts` and `buildPromoComments`**. Keep `history`/`targets` data-driven; no file reading in this module.

- [ ] **Step 4: Run test to verify it passes**: `npx vitest run src/stats/promo.test.ts` → PASS.

- [ ] **Step 5: Commit**: `git add src/stats/types.ts src/stats/promo.ts src/stats/promo.test.ts && git commit -m "feat(stats): add dashboard types and promo comment join"`

---

### Task 2: YouTube stats collector

**Files:**
- Create: `src/stats/youtube.ts`
- Test: `src/stats/youtube.test.ts`

**Interfaces:**
- Consumes: `YouTubeStats` from `./types`; `FetchLike` from `../promo/youtube`.
- Produces:
  ```ts
  export const YOUTUBE_CHANNEL_ID = 'UCDYuYD2jEMrWHX7BQssVc0w';
  export async function collectYouTubeStats(input: {
    token: string; fetchImpl?: FetchLike; channelId?: string;
  }): Promise<YouTubeStats>
  ```
  Calls (chunk video IDs by 50):
  1. `GET https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=<channelId>` → first item; `snippet.title`, `statistics.subscriberCount|viewCount|videoCount`, `contentDetails.relatedPlaylists.uploads` (throw `YouTube API: no uploads playlist for channel <id>` if missing).
  2. `GET .../playlistItems?part=contentDetails&playlistId=<uploads>&maxResults=50` (follow `nextPageToken`) → `contentDetails.videoId`.
  3. `GET .../videos?part=snippet,statistics&id=<csv>` → `{ videoId: item.id, title, publishedAt, views: Number(viewCount ?? 0), likes: Number(likeCount ?? 0), comments: Number(commentCount ?? 0) }`.
  Sort videos by `publishedAt` descending; send `Authorization: Bearer <token>` header; errors throw `YouTube API <status>: <message>`.

- [ ] **Step 1: Write failing test** in `src/stats/youtube.test.ts`: mocked `fetchImpl` recording URLs, asserting channel call params include `id=UC...`, playlist pagination handled, and result equals:
  ```ts
  expect(stats.channel).toEqual({ id: 'UC1', title: 'Pumper Papst', subscribers: 12, views: 340, videos: 2 });
  expect(stats.videos.map(v => [v.videoId, v.views, v.likes, v.comments])).toEqual([
    ['vidNew', 100, 7, 1], ['vidOld', 240, 9, 3],
  ]);
  expect(stats.warnings).toEqual([]);
  ```
  Second test: non-OK channel response throws containing `YouTube API 401: bad token`.

- [ ] **Step 2: Run test to verify it fails**: `npx vitest run src/stats/youtube.test.ts` → FAIL.

- [ ] **Step 3: Implement `collectYouTubeStats`** with small `url()` and `apiError()` helpers mirroring `src/promo/youtube.ts`.

- [ ] **Step 4: Run tests**: `npx vitest run src/stats/youtube.test.ts` → PASS.

- [ ] **Step 5: Commit**: `git add src/stats/youtube.ts src/stats/youtube.test.ts && git commit -m "feat(stats): add YouTube stats collector"`

---

### Task 3: Instagram Unified Login collector

**Files:**
- Create: `src/stats/instagram.ts`
- Test: `src/stats/instagram.test.ts`
- Modify: `src/instagram/paths.ts` (add `unifiedTokenFile: '.secrets/instagram-token.txt'` to `InstagramPaths`; update `src/instagram/paths.test.ts` expected object)

**Interfaces:**
- Consumes: `InstagramStats` from `./types`; `FetchLike` from `../instagram/config`.
- Produces:
  ```ts
  export const GRAPH_FACEBOOK_BASE = 'https://graph.facebook.com/v27.0';
  export const DEFAULT_INSIGHTS_LIMIT = 20;
  export async function collectInstagramStats(input: {
    token: string; fetchImpl?: FetchLike; maxInsights?: number;
  }): Promise<InstagramStats>
  ```
  - Empty/whitespace token → throw `Error('Instagram token missing at .secrets/instagram-token.txt')`.
  - All requests: `Authorization: Bearer <token>`, no `access_token` query parameter.
  - `GET /me/assigned_instagram_accounts?fields=id,username` → first account (throw if none).
  - `GET /{igId}?fields=username,followers_count,follows_count,media_count,biography,profile_picture_url` → profile `{ username, followers, following, posts, biography, profilePictureUrl }`.
  - `GET /{igId}/media?fields=id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url&limit=50` → keep `media_product_type === 'REELS'`, map to Reel row (insight fields `null`, `likes`/`comments` from `like_count`/`comments_count`), sort `publishedAt` descending.
  - For first `maxInsights` Reels: `GET /{reelId}/insights?metric=views,reach,saved,shares,total_interactions` → map `data[].name` + `values[0].value` to `views`, `reach`, `saved`, `shares`, `interactions`. Failure: push warning `Reel <id>: <message>` and leave metric fields `null`.
  - API error message from `error.message`; redact the token in every thrown/warning message (`replaceAll(token, '[redacted]')`).

- [ ] **Step 1: Write failing tests** in `src/stats/instagram.test.ts`:
  - Happy path: mocked fetch asserts every request uses `Authorization: Bearer tok` and URLs never contain `access_token`; returns profile `{ username: 'pumperpapst', followers: 1, following: 0, posts: 3, ... }`; filters out non-REELS; merges insights `{ views: 189, reach: 175, saved: 0, shares: 10, interactions: 12 }`.
  - Insights failure: one Reel insights returns 400 → that row has `views: null` etc., `warnings` contains `Reel ` and other rows keep metrics.
  - Missing token: empty string rejects with `Instagram token missing`.
  - Token redaction: API 400 body `{error:{message:'bad EAAsecret123'}}` with token `EAAsecret123` → thrown message does not contain `EAAsecret123`.

- [ ] **Step 2: Run test to verify it fails**: `npx vitest run src/stats/instagram.test.ts` → FAIL.

- [ ] **Step 3: Implement `collectInstagramStats`** and the `paths.ts` addition (+ `paths.test.ts` update).

- [ ] **Step 4: Run tests**: `npx vitest run src/stats/instagram.test.ts src/instagram/paths.test.ts` → PASS.

- [ ] **Step 5: Commit**: `git add src/stats/instagram.ts src/stats/instagram.test.ts src/instagram/paths.ts src/instagram/paths.test.ts && git commit -m "feat(stats): add Instagram Unified Login stats collector"`

---

### Task 4: Promo live stats + dashboard orchestrator

**Files:**
- Modify: `src/stats/promo.ts`
- Create: `src/stats/collect.ts`
- Test: `src/stats/promo.test.ts` (extend), `src/stats/collect.test.ts`

**Interfaces:**
- Consumes: `buildPromoComments`, `YouTubeStats`, `InstagramStats`, `PromoStats`, `DashboardData`; `collectYouTubeStats`; `collectInstagramStats`; `createYouTubeClient`, `ensureToken`, `promoPaths`, `readHistory`; `instagramPaths`.
- Produces (`src/stats/promo.ts`):
  ```ts
  export interface PromoClient { getCommentStats(token: string, commentId: string): Promise<{ likeCount: number; replyCount: number }> }
  export async function collectPromoStats(input: {
    history: HistoryRecord[]; targets: PromoTarget[]; token: string | null; client?: PromoClient;
  }): Promise<PromoStats>
  ```
  - Build base rows with `buildPromoComments`. If `token` is null/empty: return `{ comments: base, warnings: [] }` (all `live: false`).
  - With token: `Promise.allSettled` over rows calling `client.getCommentStats(token, commentId)` (default `createYouTubeClient()`) in parallel. Fulfilled → overwrite counts, `live: true`. Rejected → keep history counts, `live: false`, push warning `Promo comment <commentId>: <message>`.

- Produces (`src/stats/collect.ts`):
  ```ts
  export interface CollectDashboardOptions {
    root?: string; fetchImpl?: FetchLike; now?: () => Date; youtubeChannelId?: string;
    getYouTubeToken?: () => Promise<string>;
    readInstagramToken?: () => string;
  }
  export async function collectDashboard(options?: CollectDashboardOptions): Promise<DashboardData>
  ```
  - Defaults: `getYouTubeToken = () => ensureToken(promoPaths(root).tokenFile)`; `readInstagramToken = () => readFileSync(instagramPaths(root).unifiedTokenFile, 'utf8').trim()`; history from `readHistory(promoPaths(root).history)`; targets JSON from `promoPaths(root).targets` (missing/malformed file → `[]`).
  - Resolve the YouTube token once; YouTube, Instagram, and Promo run in parallel and independently. A thrown error sets that section to `null` and `errors.<section>` to `message` (redacting any token if known). Promo gets `token` when available, else `null` and still returns history rows.
  - `generatedAt: now().toISOString()`, `cached: false`.

- [ ] **Step 1: Write failing tests**:
  - `promo.test.ts`: `collectPromoStats` with a fake client returning `{likeCount: 9, replyCount: 3}` → `live: true`, counts updated; fake client rejecting → row keeps history counts, `live: false`, `warnings[0]` contains `Promo comment c1`; `token: null` → all `live: false`, `warnings: []`.
  - `collect.test.ts`: inject fakes for collectors? Use real `fetchImpl` routing YouTube/Graph URLs, OR test via `fetchImpl` returning failures per host. Assert: YouTube returns 401 while Instagram succeeds → `youtube === null`, `errors.youtube` contains `401`, `instagram` populated, `promo` non-null with history rows `live: false`. Missing Instagram token file (inject `readInstagramToken: () => ''` or nonexistent root) → `errors.instagram` contains `Instagram token missing`, `promo`/`youtube` unaffected. Assert `JSON.stringify(data)` never contains token strings.

- [ ] **Step 2: Run tests to verify they fail**: `npx vitest run src/stats/promo.test.ts src/stats/collect.test.ts` → FAIL.

- [ ] **Step 3: Implement `collectPromoStats` and `collectDashboard`** using `Promise.allSettled` and `safeMessage(error, tokens)` redaction helper. Use `tmp` fixtures or fake fetch/collectors to keep tests offline.

- [ ] **Step 4: Run tests**: `npx vitest run src/stats` → PASS (all stats tests).

- [ ] **Step 5: Commit**: `git add src/stats && git commit -m "feat(stats): add promo live stats and dashboard collector"`

---

### Task 5: Dashboard server + page

**Files:**
- Create: `src/dashboard/server.ts`
- Create: `src/dashboard/page.html`
- Test: `src/dashboard/server.test.ts`

**Interfaces:**
- Consumes: `DashboardData` from `../stats/types`, `collectDashboard` from `../stats/collect`.
- Produces:
  ```ts
  export interface DashboardServerOptions {
    collect?: () => Promise<DashboardData>;
    cacheTtlMs?: number; // default 60_000
    now?: () => number;  // default Date.now
    pageHtml?: string;   // default read from ./page.html next to server.ts
  }
  export function createDashboardServer(options?: DashboardServerOptions): import('node:http').Server
  ```
  - `GET /` (and `/index.html`) → `200`, `Content-Type: text/html; charset=utf-8`, page HTML.
  - `GET /api/stats` → `200`, `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`. First call runs `collect()`, stores `{ data, expiresAt: now() + cacheTtlMs }`. Within TTL without `refresh=1` → return `{ ...cachedData, cached: true }` without calling `collect`. With `refresh=1` → run `collect()` and replace cache (`cached: false`). Collector throw → `500 { error: message }` (redact `EAA...` patterns defensively).
  - Other paths → `404`; non-`GET` → `405`.
  - Bind happens in CLI, not server.

- Page requirements (load the `dataviz` skill before styling; implement after server tests pass):
  - Self-contained HTML: inline `<style>` and `<script>`, no external URLs for CSS/JS/fonts, `<meta name="viewport">`.
  - Header: title "Pumper Papst Dashboard", `#updated` timestamp, `#refresh` button.
  - Sections `#youtube`, `#instagram`, `#promo`: each renders loading → data or error banner. YouTube: channel tiles (subscribers, views, videos) + video table (title link, date, views, likes, comments). Instagram: profile tiles (followers, following, posts) + Reels table (thumbnail, date, views, reach, likes, comments, shares, saves, interactions; `–` for nulls; link to permalink). Promo: table (comment text, linked target video title, likes, replies; show "last known" indicator when `live` false) + section warnings.
  - Use `de-DE` number formatting (`Intl.NumberFormat('de-DE')`); dates via `Intl.DateTimeFormat('de-DE')`.
  - All API strings inserted with `textContent`/DOM creation, never `innerHTML`.
  - Refresh button calls `fetch('/api/stats?refresh=1', { cache: 'no-store' })`, disables while loading, re-enables after; initial load uses `/api/stats`.
  - Empty states: "No videos yet", "No Reels yet", "No promo comments posted yet".
  - Responsive down to phone width; readable in dark and light via `prefers-color-scheme`.

- [ ] **Step 1: Write failing server tests** in `src/dashboard/server.test.ts` (listen on port 0 `127.0.0.1`, fetch):
  - `GET /` returns 200 HTML containing `<!doctype html` and `/api/stats`.
  - `/api/stats` returns injected data with `cached: false`; second call marks `cached: true` and collector call count stays 1; after advancing fake `now`, collector called again; `?refresh=1` bypasses cache; `Cache-Control: no-store` set.
  - Collector rejecting with `Error('boom EAAsecret')` → 500 JSON error contains `boom` and not `EAAsecret`.
  - Unknown path → 404; POST `/api/stats` → 405.

- [ ] **Step 2: Run test to verify it fails**: `npx vitest run src/dashboard/server.test.ts` → FAIL.

- [ ] **Step 3: Implement `server.ts`**, then add `page.html` (invoke `dataviz` skill first for tile/table styling; keep external requests out).

- [ ] **Step 4: Run tests**: `npx vitest run src/dashboard/server.test.ts` → PASS.

- [ ] **Step 5: Commit**: `git add src/dashboard && git commit -m "feat(dashboard): add local server and stats page"`

---

### Task 6: `npm run dashboard` CLI + live smoke check

**Files:**
- Create: `src/cli/dashboard.ts`
- Modify: `package.json` (add `"dashboard": "tsx src/cli/dashboard.ts"` next to other scripts)

**Interfaces:**
- Consumes: `createDashboardServer` from `../dashboard/server`.
- CLI behavior:
  - Parse `--port <n>` (or `DASHBOARD_PORT`), default `4317`; reject non-integers/out-of-range with exit 1. Parse `--no-open`.
  - `server.listen(port, '127.0.0.1')`; on `error` with `EADDRINUSE` print `Port <port> is already in use. Pass --port <n> to choose another.` and exit 1.
  - Print `Dashboard: http://127.0.0.1:<port>`.
  - Unless `--no-open`: open browser (`win32`: `cmd /c start "" <url>`; `darwin`: `open <url>`; else `xdg-open <url>`), ignoring spawn errors.
  - `SIGINT`/`SIGTERM` → close server and exit 0.

- [ ] **Step 1: Implement `src/cli/dashboard.ts`** and add the `package.json` script.
- [ ] **Step 2: Smoke test live** (both API tokens are already in `.secrets/`):
  Run in background/another shell: `npm run dashboard -- --no-open` then `curl -s http://127.0.0.1:4317/api/stats` and `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4317/`.
  Expected: HTML 200; JSON contains `youtube.channel.title`, `instagram.profile.username === "pumperpapst"`, at least 3 `instagram.reels` with numeric `views`, `promo` object; response text contains no `EAA` token. Stop the server afterwards.
- [ ] **Step 3: Run full suite + typecheck**: `npm test` and `npx tsc --noEmit` → all tests pass, no type errors.
- [ ] **Step 4: Commit**: `git add src/cli/dashboard.ts package.json && git commit -m "feat(dashboard): add npm run dashboard command"`

---

## Review Focus coverage

- Token redaction: Task 3 (collector error), Task 4 (orchestrator JSON), Task 5 (server 500).
- Per-Reel insights failure: Task 3.
- Promo survives YouTube failure: Task 4.
- Missing target/titles fallback: Task 1 fixtures.
- HTML injection safety: Task 5 page requirement (`textContent` only).
- Port-in-use error: Task 6 CLI step.
