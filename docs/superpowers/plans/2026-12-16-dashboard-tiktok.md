# Dashboard TikTok Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a TikTok section (profile stats + per-video stats) to the local stats dashboard, sourced from public TikTok pages and `content/tiktok/history.jsonl`.

**Architecture:** A new fetch-based collector `src/stats/tiktok.ts` follows the Instagram collector pattern: injectable `fetchImpl`, HTML rehydration-JSON parsing, per-video failure tolerance. `collect.ts` runs it in parallel with YouTube/Instagram/promo. `page.html` gains a fourth section.

**Tech Stack:** TypeScript ESM, Node 22 `fetch`, vitest, plain HTML/CSS/JS.

**Spec:** `docs/superpowers/specs/2026-12-16-dashboard-tiktok-design.md`

## Global Constraints

- No new dependencies; no tokens or secrets involved.
- Frontend renders all untrusted text via `textContent`, never `innerHTML`.
- A failing section never blanks the others; a failing TikTok video page keeps its row with null metrics and a warning.
- Tests use injected `fetchImpl`; never hit the network in tests.

## Review Focus

- History file missing or empty → TikTok section still renders profile and an empty state, no error.
- History has `publish-intent` without `publish`, or duplicate publishes for one videoId → only published records, deduped.
- TikTok page returns HTTP error, non-JSON HTML, or `itemStruct` missing (deleted/private video) → section error (profile) or row with null stats + warning (video).
- `stats` numeric values arrive as strings (`collectCount: "0"`) or missing → parsed to numbers or null.
- Caption/desc containing HTML/unicode → rendered as text.

---

### Task 1: TikTok types + collector

**Files:**
- Modify: `src/stats/types.ts`
- Create: `src/stats/tiktok.ts`
- Test: `src/stats/tiktok.test.ts`

**Interfaces:**
- Produces in `src/stats/types.ts`:
  ```ts
  export interface TikTokVideoStats {
    videoId: string;
    episodeId: string | null;
    permalink: string;
    caption: string;
    publishedAt: string | null;
    thumbnailUrl: string | null;
    views: number | null;
    likes: number | null;
    comments: number | null;
    shares: number | null;
    saves: number | null;
  }
  export interface TikTokStats {
    profile: {
      username: string; nickname: string; followers: number; following: number;
      likes: number; videos: number; biography: string; avatarUrl: string | null;
    };
    videos: TikTokVideoStats[];
    warnings: string[];
  }
  ```
  Extend `DashboardErrors` with `tiktok: string | null` and `DashboardData` with `tiktok: TikTokStats | null`.
- Produces in `src/stats/tiktok.ts`:
  ```ts
  export async function collectTikTokStats(input: {
    root?: string; fetchImpl?: FetchLike; account?: string;
  }): Promise<TikTokStats>
  ```
  - Reads `<root>/content/tiktok/history.jsonl` (if root given; default repo paths via `process.cwd()`? Use root ?? '.' like promoPaths convention — check `src/promo/paths.ts` and follow it). Filter `kind === 'publish'` with string `videoId`; keep latest per videoId.
  - Account: `input.account`, else `TT_ACCOUNT`, else `content/tiktok/config.json.account`, else `'pumperpapst'`.
  - Fetch `https://www.tiktok.com/@<account>` and each video page with browser User-Agent header; extract JSON of `<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">...</script>`; profile from `__DEFAULT_SCOPE__['webapp.user-detail'].userInfo`; video from `__DEFAULT_SCOPE__['webapp.video-detail'].itemInfo.itemStruct`.
  - Profile fetch failure throws (section error). Per-video failure pushes `TikTok video <id>: <message>` warning and keeps row with history caption/permalink, null stats. Sort videos newest first (publishedAt desc, unknown last).
  - Tests cover: happy parse (stats strings, cover, createTime ISO), dedupe/skip intents, missing history → empty videos, per-video failure warning, non-JSON page error.

- [ ] **Step 1: Write failing `src/stats/tiktok.test.ts`** with a fixture root (mkdtemp, `content/tiktok/history.jsonl` + `config.json`), HTML helper embedding rehydration JSON, mocked `fetchImpl` asserting User-Agent and URLs.
- [ ] **Step 2: Run `npx vitest run src/stats/tiktok.test.ts`** → FAIL (module missing).
- [ ] **Step 3: Add types and implement `collectTikTokStats`.**
- [ ] **Step 4: Run `npx vitest run src/stats/tiktok.test.ts`** → PASS.
- [ ] **Step 5: Commit.**

### Task 2: Wire into collector + server types

**Files:**
- Modify: `src/stats/collect.ts`
- Test: `src/stats/collect.test.ts`
- Test: `src/dashboard/server.test.ts` (sample fixture `tiktok`/`errors.tiktok`)

**Interfaces:**
- Consumes `collectTikTokStats` from `./tiktok`.
- Adds `options.tiktokRoot?`? No — reuse `root` (collect.ts already takes `root` used for promo paths). Run `tiktokTask = collectTikTokStats({ root, fetchImpl })`, include in `Promise.allSettled`, return `tiktok` + `errors.tiktok`.
- Update existing collect tests to include a TikTok fixture/response (unexpected fetch would otherwise reject tiktok and add warnings; assert existing expectations unchanged and tiktok either populated or errors.tiktok set).

- [ ] **Step 1: Update `collect.test.ts` and `server.test.ts` fixtures for new fields, add assertion that TikTok collector runs in parallel and failure is isolated.**
- [ ] **Step 2: Run tests → FAIL.**
- [ ] **Step 3: Implement wiring in `collect.ts`.**
- [ ] **Step 4: Run `npx vitest run` → PASS.**
- [ ] **Step 5: Commit.**

### Task 3: Dashboard page section

**Files:**
- Modify: `src/dashboard/page.html`

- Add `--tiktok` color var (light `#1fb6c9`, dark `#25d4e8`), `.dot--tiktok`, `<section id="tiktok">` with heading/meta/body between Instagram and Promo.
- `renderTikTok(data, error)`: meta `@username`; warnings; tiles Followers/Following/Likes/Videos; table with video link (thumbnail or placeholder + first-line caption), Published, Views, Likes, Comments, Shares, Saves; empty state `No TikToks yet`.
- Add `renderTikTok(data.tiktok, errors.tiktok)` in `render()`, `'tiktok'` in fatal fallback list, update footer text.
- Frontend formatting: reuse `num()` which shows `–` for null (TikTok metrics are nullable).
- [ ] **Step 1: Edit `page.html`.**
- [ ] **Step 2: Run `npx vitest run` and typecheck (`npx tsc --noEmit` if configured).**
- [ ] **Step 3: Commit.**

### Task 4: Run dashboard

- [ ] Start `npm run dashboard -- --no-open` or background and verify `/api/stats` returns tiktok data against live pages; report URL.

## Self-Review

Spec coverage: profile/videos/warnings, history+config, error isolation, UI section, tests — covered. Review Focus items each pinned to Task 1 tests. Types consistent (`TikTokStats`, `DashboardErrors.tiktok`).
