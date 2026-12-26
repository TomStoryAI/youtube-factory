# Channel analytics: where viewers leave

Date: 2026-12-26

**Goal.** The research step before an episode must know which of our own videos worked and at which
second people left. Request of the human: pull this by API, securely, for all channels.

**Access.** One Google login per channel, also for channels without a folder in `channels/`. Tokens are
filed by channel ID in `packages/platforms/.secrets/analytics/`. Scopes: `yt-analytics.readonly` and
`youtube.readonly`, separate from the login that may write comments. PKCE, loopback callback, and the
folder is limited to the current Windows user before anything is saved.

**Data.** Per video: views, engaged views, average share watched, likes, shares, subscribers gained and
the retention curve (100 points, and its rank among similar-length videos). The curve is joined with `work/captions.json`
through the video ID in `work/release.json`, so each drop shows the words spoken at that moment.

**Dashboard.** `/api/insights` serves the newest saved round (up to six hours old, or a new one on Refresh)
to the Insights page: channel comparison, retention curves with the spoken words, reviews, daily views,
traffic sources and countries of the last 28 days. It stays on 127.0.0.1 behind the same host and origin
checks as the other endpoints. The list of all videos falls back to these read-only logins.

**Limits.** The API has no "swiped away" number; engaged views divided by views stands in for it. Analytics
numbers can lag a few days behind the public counter. Curves are read for the 50 most viewed videos.

**Commands.** `npm run analytics:connect`, then `npm run analytics`. The report stays in
`packages/platforms/.cache/analytics/` (not committed).
