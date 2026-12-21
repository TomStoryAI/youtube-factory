# Dashboard Columns + Unanswered Comments Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Three-column YouTube/TikTok/Instagram dashboard plus an unanswered-comments section (YouTube + Instagram live, TikTok warning).

**Architecture:** New `src/stats/comments.ts` collector reuses `createYouTubeClient` and the Graph API (injectable fetch), returns per-platform open comments + warnings and a fixed TikTok warning. Wired into `collect.ts`. `page.html` gets a `.platforms` CSS grid with compact video cards and a comments section on top.

**Tech Stack:** TypeScript ESM, vitest, plain HTML/CSS/JS.

**Spec:** `docs/superpowers/specs/2026-12-16-dashboard-columns-comments-design.md`

## Global Constraints

- No new dependencies, no tokens in JSON/HTML/logs (redact tokens in warnings).
- Untrusted text rendered via `textContent` only.
- One failing platform/source never blanks the rest; TikTok warning is always visible.
- No network in tests; inject `fetchImpl`.

## Review Focus

- YouTube: own comment or thread with a reply by own channel → not open; reply by another viewer → still open.
- Instagram: own comment skipped; reply by own username → answered; other-user reply → still open; media with `comments_count: 0` not fetched.
- Missing YouTube/Instagram token → per-platform warning, other platform still listed, TikTok warning still shown.
- A single media/video API failure → warning for that item, other items still listed.
- Text containing HTML → rendered as text.

---

### Task 1: Comments collector + types

**Files:**
- Modify: `src/stats/types.ts`
- Create: `src/stats/comments.ts`
- Test: `src/stats/comments.test.ts`

**Interfaces:**
```ts
export interface OpenComment {
  id: string; platform: 'youtube' | 'instagram'; author: string; text: string;
  publishedAt: string; likeCount: number;
  videoTitle: string; videoUrl: string; commentUrl: string;
}
export interface CommentsPlatformStats { comments: OpenComment[]; warning: string | null }
export interface CommentsStats {
  youtube: CommentsPlatformStats; instagram: CommentsPlatformStats;
  tiktok: { comments: null; warning: string };
}
```
`collectComments(input: { youtubeToken: string | null; instagramToken: string | null; fetchImpl?: FetchLike; channelId?: string; youtubeClient?: Pick<YouTubeClient, 'getUploadsVideoIds' | 'getVideos' | 'listVideoComments'> }): Promise<CommentsStats>`
- YouTube rule matches `comments:list`: open = `authorChannelId !== channelId` and no reply `authorChannelId === channelId`. commentUrl `https://www.youtube.com/watch?v=<videoId>&lc=<commentId>`.
- Instagram: resolve account via `/me/assigned_instagram_accounts?fields=id,username`; media `/media?fields=id,permalink,caption,timestamp,comments_count&limit=50`; for `comments_count > 0` fetch `/comments?fields=id,text,username,timestamp,like_count&limit=50`, per comment fetch `/<id>/replies?fields=id,username,text,timestamp&limit=50`; open when `username !== own` and no reply username === own. commentUrl = media permalink.
- Both sorted newest first; errors become per-platform `warning`, never thrown.

- [ ] **Step 1: Write failing `comments.test.ts`** covering the Review Focus cases.
- [ ] **Step 2: Run `npx vitest run src/stats/comments.test.ts`** → FAIL.
- [ ] **Step 3: Add types, implement `collectComments`.**
- [ ] **Step 4: Run test** → PASS.

### Task 2: Wire into collect + tests

- Modify `src/stats/collect.ts`: add `commentsTask = collectComments({ youtubeToken, instagramToken, fetchImpl })`, include in `Promise.allSettled`, return `comments` + `errors.comments`.
- Update `src/dashboard/server.test.ts` sample (`comments: null`, `errors.comments: null`).
- Extend `src/stats/collect.test.ts` with a collection test asserting comments present and TikTok warning.
- [ ] Write/update tests → run → FAIL/PASS with implementation → full `npx vitest run` and `npx tsc --noEmit`.

### Task 3: Page layout + renders

- Modify `src/dashboard/page.html`: comments section above `.platforms`; grid `repeat(3, minmax(0,1fr))` -> 1 col below 1050px; compact card lists for YouTube/Instagram/TikTok; `renderComments` with platform counts, warnings, combined open comment list; TikTok warning shown.
- [ ] Edit, verify with full tests + live server API.

### Task 4: Run dashboard

- Restart/start dashboard and verify `/api/stats` comments data + page.
