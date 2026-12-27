# @youtube-factory/dashboard

Local multi-channel dashboard app for the YouTube Factory monorepo. It serves a single
page on `http://127.0.0.1:4317` (localhost only) and reads channel data through
`@youtube-factory/platforms`.

## Run

From the repo root:

```bash
npm run dashboard
# or: npm run start -w @youtube-factory/dashboard -- --port 4317 --no-open --channel pumper-papst
```

From a channel project (`cd channels/<slug>`): `npm run dashboard`.

The page opens on **Insights**: the private YouTube Analytics numbers of every connected channel, with the
retention curve, the words spoken where viewers left, daily views, traffic sources and countries. It needs
`npm run analytics:connect` once per channel, reads only, and keeps a saved round for six hours (**Refresh**
reads again).

**All channels** lists every public YouTube video, most viewed first. It reads with
`packages/platforms/.secrets/youtube-api-key.txt` if that file exists (public data only), otherwise
with the first channel login that works.

## Files

- `server.ts` — HTTP server, API routes (`/api/channels`, `/api/insights`, `/api/videos`, `/api/stats`,
  `/api/comments/suggest`, `/api/comments/reply`) and request hardening.
- `cli.ts` — argument parsing, browser launch, graceful shutdown.
- `insights.js` — the Insights page: tables and SVG charts, no library.
- `page.html`, `page.css`, `page.js` — the dashboard UI (no bundler, strict CSP).
- `*.test.ts` — unit and integration tests (`npm test -w @youtube-factory/dashboard`).

See `docs/architecture/overview.md` for the data flow and security model.
