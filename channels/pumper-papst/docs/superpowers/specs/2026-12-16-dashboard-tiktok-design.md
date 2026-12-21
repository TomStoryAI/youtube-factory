# Pumper Papst Dashboard — TikTok Section — Design

**Date:** 2026-12-16
**Status:** Approved

## Intent and why

The local dashboard (`npm run dashboard`) shows YouTube, Instagram and promo comments.
Pumper Papst now also posts every episode to TikTok (`content/tiktok/history.jsonl`), so
the human wants TikTok numbers on the same page instead of opening TikTok Studio.

No TikTok API token exists and the upload tool only logs in through Chrome CDP. The
public TikTok profile and video pages embed their stats as JSON in
`<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">`, which is fetchable without login
(verified live on 2026-12-16: `@pumperpapst`, 2 videos, video 001 stats present).

## Goals

- New **TikTok** section on the dashboard: profile stats (followers, following, likes,
  video count) and one row per published TikTok video with caption/link, published
  date, views, likes, comments, shares and saves.
- Videos are the `kind: "publish"` records in `content/tiktok/history.jsonl` (deduped by
  `videoId`, newest first); profile account from `content/tiktok/config.json`
  (`account`, default `pumperpapst`).
- Independent from the other sections: a failed TikTok fetch shows an error banner in
  that section only; a single failed video page keeps the row with a warning instead of
  failing the section.
- No tokens or secrets involved; no new dependencies; follows the existing collector
  pattern (`src/stats/*.ts`, injectable `fetchImpl`, colocated vitest tests).

## Non-goals

- TikTok Studio analytics (reach, watch time, etc.), comments/DM management, uploads.
- Discovering videos not present in `content/tiktok/history.jsonl`.
- Re-hauling the rest of the dashboard UI.

## Design

- `src/stats/types.ts`: add `TikTokStats` and `tiktok` to `DashboardData` /
  `DashboardErrors`.
- `src/stats/tiktok.ts`: `collectTikTokStats({ root?, fetchImpl?, account? })`.
  - Reads history (`content/tiktok/history.jsonl`) and config (`content/tiktok/config.json`).
  - Fetches `https://www.tiktok.com/@<account>` with a browser User-Agent, parses the
    rehydration JSON (`webapp.user-detail`).
  - For each published video, fetches its permalink (or
    `https://www.tiktok.com/@<account>/video/<id>`) and parses `webapp.video-detail`
    (`itemStruct.stats` / `video.cover` / `createTime`); per-video failure → null metrics
    + warning, row still rendered from history metadata.
- `src/stats/collect.ts`: run the TikTok collector in parallel with the others and map
  thrown errors to `errors.tiktok`.
- `src/dashboard/page.html`: add a TikTok section (tiles + table + empty state), load it
  in `render()`, include it in the fatal-error loop and footer.
- Tests: `src/stats/tiktok.test.ts` with mocked HTML responses; extend `collect.test.ts`,
  `server.test.ts`.
