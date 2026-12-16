# Dashboard — 3-Column Layout + Unanswered Comments — Design

**Date:** 2026-12-16
**Status:** Approved

## Intent and why

The dashboard should show YouTube, TikTok and Instagram side by side in three columns
instead of stacked full-width tables, and tell the human at a glance whether comments on
the Pumper Papst channels are still waiting for a reply.

## Goals

- **3 columns:** YouTube, TikTok and Instagram in a 3-column grid on desktop (single
  column below ~1050px). Each platform becomes compact video cards (thumbnail, title,
  date, inline metrics) instead of wide tables; Promo comments stays full-width below.
- **Unanswered comments section** at the top:
  - YouTube: own uploads' comment threads from the YouTube Data API; a comment is open
    when it is not our own comment and no reply is from our channel
    (`ownChannelId`), same rule as `npm run comments:list`.
  - Instagram: comments on our media via the Instagram Graph API; a comment is open when
    it is not by our username and none of its replies is by our username.
  - Lists open comments (platform badge, author, text, like count, date, link to the
    comment/video) and shows a count per platform. No replying from the dashboard.
  - **TikTok warning:** TikTok exposes no public comment API here, so the section shows a
    visible warning "TikTok comments are not checked (no API) — check TikTok Studio
    manually" instead of silently reporting zero.

## Non-goals

- Replying, hiding, or moderating comments from the dashboard.
- TikTok comment fetching (CDP scraping / official app), activity notifications,
  historical charts.
- Changing the Promo comments section.

## Design

- `src/stats/types.ts`: `OpenComment`, `CommentsPlatformStats`, `CommentsStats`
  (youtube/instagram `{ comments, warning }`, tiktok `{ comments: null, warning }`);
  add `comments: CommentsStats | null` to `DashboardData` and `errors.comments`.
- `src/stats/comments.ts`: `collectComments({ youtubeToken, instagramToken, fetchImpl,
  channelId?, youtubeClient? })` → `CommentsStats`. Never throws for a source failure:
  per-source warnings instead. YouTube uses `createYouTubeClient` (`getUploadsVideoIds`,
  `getVideos`, `listVideoComments`); Instagram resolves `me/assigned_instagram_accounts`,
  reads media with comments, reads `/{comment-id}/replies`, skips media with
  `comments_count === 0`. Sorted newest first.
- `src/stats/collect.ts`: run comments in parallel with the other collectors using the
  already-resolved tokens; map an unexpected throw to `errors.comments`.
- `src/dashboard/page.html`: new comments section + `.platforms` 3-column grid; rework
  YouTube/Instagram renderers and TikTok renderer to compact cards; render comments
  section with per-platform summary, warnings and open comment list.
- Tests: `src/stats/comments.test.ts` with mocked fetch (YouTube open/answered/own,
  Instagram open/answered/own, missing tokens, TikTok warning); update collect/server
  test fixtures.
