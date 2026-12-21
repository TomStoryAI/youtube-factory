# YouTube Upload via Playwright (Chrome CDP)

Uploads `episodes/<id>-<slug>/final.mp4` and publishes it through YouTube Studio using
the logged-in Chrome profile — no API audit restrictions. Uses the dedicated pumper-papst
release profile (`%TEMP%\pumper-release-profile`), shared with the Instagram and TikTok
upload tools (not with `tools/gemini-cdp`).

## One-time setup

Chrome must be signed into the Google account that has access to the **Pumper Papst**
brand channel (`UCDYuYD2jEMrWHX7BQssVc0w`). The default profile is the dedicated
pumper-papst release profile (`%TEMP%\pumper-release-profile` on Windows, port `9231`;
declared in `channel.json` as `profileDir`/`cdpPort`). If the window is not running, the
tool starts it with `--remote-debugging-port=9231`.

Manual launch:

```powershell
& "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" `
  --remote-debugging-port=9231 `
  --user-data-dir="$env:TEMP\pumper-release-profile" `
  --no-first-run --no-default-browser-check https://studio.youtube.com/channel/UCDYuYD2jEMrWHX7BQssVc0w
```

A Chrome profile can only be opened by one Chrome process. Never point the release
tools at a port/profile held by another session (port `9222`/`%TEMP%\gemini-cdp-profile`
belongs to other channels); a stale Chrome from a finished session locks the profile and
must be closed (with the human's OK) before launching it again.

Environment overrides: `YT_CDP_PORT` (default `9231`), `YT_CDP_PROFILE`
(default `%TEMP%\pumper-release-profile`), `CHROME_PATH`.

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
npm run episode:release -- 003
# or: node tools/youtube-upload/upload.mjs 003 [--force]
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

## Post-release (playlist, pinned comment, Shorts cover)

After `work/release.json` exists, `post-release.mjs` does the Studio follow-up work:

```bash
node tools/youtube-upload/post-release.mjs 006 --dry-run
npm run episode:postrelease -- 006
```

Reads `episodes/<id>-<slug>/work/post-release.json`:

```json
{
  "playlist": "Die Fibel",
  "pinnedComment": "<Hook>\n<Pointe> 💪\nPredigt 005 (<Titel>): https://www.youtube.com/shorts/<id>",
  "cover": "episodes/006-gain-able/work/cover.jpg"
}
```

- `playlist` — resolved by name via `playlists.list?mine=true`, then added with
  `playlistItems.insert` (Data API, scope `youtube.force-ssl`). The channel's playlist is
  **Die Fibel** (there is no "Pumper Papst – Predigten").
- `pinnedComment` — posted as the channel via `commentThreads.insert`, then pinned in
  Studio (`/video/<videoId>/comments` → remove the "Antwortstatus: Unbeantwortet" chip →
  comment's "Aktionsmenü" → "Anpinnen"). The Data API cannot pin comments.
- `cover` — 1080×1920 JPEG/PNG, < 2 MB. Desktop Studio now supports Shorts covers:
  `/video/<videoId>/edit` → Thumbnail → "Datei hochladen" (hidden
  `input#file-loader[type=file]`, handed over via CDP `DOM.setFileInputFiles`) → save.
  Instead of a file, `"coverAuto": 1|2|3` picks one of Studio's 3 auto-generated frames
  ("Aus Video auswählen").

Options: `--dry-run` (no writes), `--playlist "<name>"`, `--comment "<text>"`,
`--cover <path>`, `--cover-auto <n>`, `--skip-playlist`, `--skip-comment`,
`--skip-cover`, `--no-pin`. Playlist membership and an identical existing comment are
detected and skipped, so the command is safe to re-run.

## Why not the YouTube Data API?

The existing OAuth token has `youtube.force-ssl`; `videos.insert` additionally needs
`youtube.upload`, and uploads from unaudited Google Cloud projects are locked private
by YouTube. Studio via the logged-in browser avoids both blockers. The Data API is
still used for read-only verification.
