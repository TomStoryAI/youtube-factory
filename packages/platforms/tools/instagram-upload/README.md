# Instagram Reel Release via Playwright (Chrome CDP)

Uploads `episodes/<id>-<slug>/final.mp4` as an Instagram Reel through the logged-in
Instagram web composer — same Chrome profile as `packages/platforms/tools/youtube-upload` and
`packages/pipeline/tools/gemini-cdp`.

## One-time setup

Chrome must be logged in to `@pumperpapst` (use the profile below). The tool reuses
the CDP Chrome on port `9222` and starts it with the Gemini profile if needed.

Manual launch (if not running):

```powershell
& "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" `
  --remote-debugging-port=9222 `
  --user-data-dir="$env:TEMP\gemini-cdp-profile" `
  --no-first-run --no-default-browser-check https://www.instagram.com/pumperpapst/
```

Environment overrides: `IG_CDP_PORT` (default `9222`), `IG_CDP_PROFILE`,
`IG_ACCOUNT` (default `pumperpapst`), `CHROME_PATH`.

## Caption

Add a `## Instagram Reel` section to the episode's `upload.md`:

```markdown
## Instagram Reel

**Caption:**
> Hook line.
> Predigt 00X des Pumper Papstes.
> #bodybuilding #gymtok #gymhumor
```

## Run

```bash
cd channels/<slug>
node ../../packages/platforms/tools/instagram-upload/upload.mjs 001 --dry-run
npm run episode:instagram:web -- 001
```

What it does:

1. Refuses to post an episode that already has a publish record in
   `content/instagram/history.jsonl` (unless `--force`).
2. Films above 45 MB go out as a smaller copy (`build/instagram/<id>.mp4`): Instagram kept files below
   50 MB in 1080p and stored bigger ones in 720p. After posting, the tool prints the size Instagram stores.
3. Opens the Instagram composer, hands the MP4 to Chrome via CDP
   `DOM.setFileInputFiles`, advances through crop/edit.
4. Fills the caption from `upload.md`, turns **KI-Label hinzufügen** on, makes
   sure **Auf Facebook teilen** stays off.
5. Clicks Teilen and waits for Instagram's real share confirmation (transcoding
   can take a few minutes — do not reload the page).
6. Verifies the new Reel link on the profile and appends the publish record to
   `content/instagram/history.jsonl`.

If the CDP Chrome is not logged in, the tool fails with a clear error; log in in
that Chrome window and rerun.
