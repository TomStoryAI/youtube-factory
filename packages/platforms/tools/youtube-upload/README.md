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

Supported visibility: `public`, `unlisted`, `private`. Category is verified against the
Studio default (channel default: Comedy); `language` is selected in the Videosprache
dropdown; `alteredContent: true` sets the AI disclosure to "Ja".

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

## Why not the YouTube Data API?

The existing OAuth token has `youtube.force-ssl`; `videos.insert` additionally needs
`youtube.upload`, and uploads from unaudited Google Cloud projects are locked private
by YouTube. Studio via the logged-in browser avoids both blockers. The Data API is
still used for read-only verification.
