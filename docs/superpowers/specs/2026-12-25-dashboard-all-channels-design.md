# Dashboard: all channels in one ranked list

**Goal:** open the dashboard and see every public YouTube video of every channel in one list,
sorted by views, to decide what to push. No top/flop labels, no scores.

- **UI:** tab "All channels", first and default. Columns: rank, video, channel, views, likes,
  comments, published. Existing channel tabs are unchanged.
- **API:** `GET /api/videos` (`?refresh=1` skips the 60 s cache), behind the same Host/Origin checks.
- **Collector:** `packages/platforms/stats/all-videos.ts`. Public videos only: scheduled, private and
  unlisted ones are left out. One failing channel becomes an error line and never hides the others.
- **Access:** read requests only. If `packages/platforms/.secrets/youtube-api-key.txt` exists, only
  that key is used (sent as a header, never in a URL). Otherwise each channel's own login is tried,
  then the shared one; the first that works reads all channels, because the data is public.
- **Not included:** Instagram, TikTok, watch time.

## Steps

1. `stats/youtube.ts`: accept an API key, report `isPublic`; redact `AIza…` keys (tests first).
2. `stats/all-videos.ts`: credential fallback, public filter, ranking by views (tests first).
3. `apps/dashboard/server.ts`: `GET /api/videos` with cache and in-flight dedupe (tests first).
4. `page.html` / `page.js`: "All channels" tab as the default view.
5. `npm run check`, then check the page in a browser with real data.
