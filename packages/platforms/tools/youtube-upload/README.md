# YouTube Upload via Playwright (Chrome CDP)

Uploads `episodes/<id>-<slug>/final.mp4` and publishes it through YouTube Studio using
the logged-in Chrome profile — no API audit restrictions, same browser profile as
`packages/pipeline/tools/gemini-cdp`.

## One-time setup

Chrome must be signed into the Google account that has access to the **Pumper Papst**
brand channel (`UCDYuYD2jEMrWHX7BQssVc0w`). The default profile is the same one used for
Gemini (`%TEMP%\gemini-cdp-profile` on Windows). If the window is not running, the tool
starts it with `--remote-debugging-port=9222`.

Manual launch:

```powershell
& "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" `
  --remote-debugging-port=9222 `
  --user-data-dir="$env:TEMP\gemini-cdp-profile" `
  --no-first-run --no-default-browser-check https://studio.youtube.com/channel/UCDYuYD2jEMrWHX7BQssVc0w
```

Environment overrides: `YT_CDP_PORT` (default `9222`), `YT_CDP_PROFILE`,
`CHROME_PATH`.

## Prepare metadata

Create `episodes/<id>-<slug>/work/upload.json` from the filled `upload.md`:

```json
{
  "title": "… | Predigt 003",
  "description": "…",
  "tags": ["Pumper Papst", "Broses"],
  "category": "Comedy",
  "language": "Deutsch",
  "madeForKids": false,
  "paidPromotion": false,
  "alteredContent": true,
  "visibility": "public"
}
```

Supported visibility: `public`, `unlisted`, `private`, `scheduled`. Category is verified against the
Studio default (channel default: Comedy); `language` is selected in the Videosprache
dropdown; `alteredContent: true` sets the AI disclosure to "Ja".

### Schedule a launch

```json
"visibility": "scheduled",
"publishAt": "2026-12-25T19:00:00+01:00"
```

`publishAt` needs an offset and must be at least 30 minutes away. On the "Sichtbarkeit" step the tool
opens "Veröffentlichungszeitpunkt festlegen", types date and time, reads date, time and time zone back
and clicks only if all three match; otherwise the upload stays a private draft in Studio. Studio uses
the computer's time zone and shows its offset in the hint next to "Zeitzone". If Studio shows a
different offset than the launch day has (around a clock change), the tool stops; set the time in Studio.

A scheduled video is private until launch, so the tool checks the Studio list ("Geplant") instead of
oEmbed and exits with code 1 if it cannot confirm it. `release.json` gets `visibility: "scheduled"`,
`publishAt` and `studioRow`. `post-release.mjs` refuses to write before `publishAt`.

## Run

```bash
cd channels/<slug>
npm run episode:release -- 003
# or: node ../../packages/platforms/tools/youtube-upload/upload.mjs 003 [--force]
```

What it does:

1. Navigates to the channel's Studio upload page and verifies the channel ID.
2. Hands the file to Chrome via CDP `DOM.setFileInputFiles` (Playwright's own
   `setInputFiles` refuses files > 50 MB over CDP).
3. Fills title, description, audience, advanced options (tags, paid promotion, AI
   disclosure, language, category).
4. Waits for upload/processing and the Vorabprüfung, advances to Sichtbarkeit and
   publishes/saves.
5. Verifies via oEmbed and (if `.secrets/youtube-oauth.json` exists) the YouTube Data
   API, then writes `work/release.json`.

If `work/release.json` already exists the tool refuses to upload again unless
`--force` is passed (prevents duplicate uploads).

## Post-release (playlist, pinned comment, cover)

After the upload, `post-release.mjs` adds the video to a playlist, posts the pinned
comment (usually linking another episode) and sets the Shorts cover in Studio:

```bash
cd channels/<slug>
npm run episode:postrelease -- <id> --dry-run   # plan only, no writes
npm run episode:postrelease -- <id>             # apply
```

Per-episode config `episodes/<id>-<slug>/work/post-release.json` (all fields optional):

```json
{
  "playlist": "Wissens-Walter – Der wahre Grund",
  "pinnedComment": "<hook line>\n<punchline>\nFolge 003 (<title>): https://www.youtube.com/shorts/<videoId>",
  "cover": "episodes/<id>-<slug>/work/cover.jpg",
  "coverAuto": 1
}
```

It reads `work/release.json` for the `videoId`, the channel's YouTube session from
`channel.json` (CDP port + Chrome profile) and `.secrets/youtube-oauth.json`. The
comment is posted via the Data API and pinned in Studio (the API cannot pin); an
identical comment and an existing playlist entry are skipped. The cover is a
custom file (< 2 MB, JPEG/PNG) or one of Studio's three auto-generated frames.

## Why not the YouTube Data API?

The existing OAuth token has `youtube.force-ssl`; `videos.insert` additionally needs
`youtube.upload`, and uploads from unaudited Google Cloud projects are locked private
by YouTube. Studio via the logged-in browser avoids both blockers. The Data API is
still used for read-only verification.
