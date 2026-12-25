# TikTok Release via Playwright (Chrome CDP)

Uploads `episodes/<id>-<slug>/final.mp4` to TikTok through TikTok Studio Web in
the logged-in Chrome profile — same profile as `packages/platforms/tools/youtube-upload`,
`packages/platforms/tools/instagram-upload` and `packages/pipeline/tools/gemini-cdp`.

## One-time setup

Chrome must be logged in to the Pumper Papst TikTok account. The tool reuses the
CDP Chrome on port `9222` (profile `%TEMP%\gemini-cdp-profile`). Log in once:

```bash
npm run episode:tiktok -- --login
```

This opens `https://www.tiktok.com/login` in the CDP Chrome and waits until the
login is complete (QR code with the TikTok app, "Weiter mit Google", or
phone/email). If you create the account, pick handle `pumperpapst` and store it
(optional) in `content/tiktok/config.json`:

```json
{ "account": "pumperpapst" }
```

Environment overrides: `TT_CDP_PORT` (default `9222`), `TT_CDP_PROFILE`,
`TT_ACCOUNT`, `CHROME_PATH`.

## Caption

The tool reads the `## TikTok` section of `episodes/<id>-<slug>/upload.md`
(lines starting with `>`). If no `## TikTok` section exists, it falls back to
`## Instagram Reel`. Captions are limited to 2200 characters.

```markdown
## TikTok

**Caption:**
> Das gelobte Land ist ein Gym. 🥩 Gott sprach: Iss Rind. Viel Rind.
> Predigt 002 des Pumper Papstes. Wheymen.
> #bodybuilding #gymtok #gymhumor #bibel #kreatin #gains #meme #fitnesshumor
```

## Run

```bash
cd channels/<slug>
node ../../packages/platforms/tools/tiktok-upload/upload.mjs 001 --dry-run
npm run episode:tiktok -- 001
# let TikTok publish it later (ISO time with offset, 5-minute steps, at least 30 minutes ahead)
node ../../packages/platforms/tools/tiktok-upload/upload.mjs 001 --at 2026-12-27T19:00:00+01:00
```

What it does:

1. Refuses to post an episode that already has a publish record (or unresolved
   publish attempt) in `content/tiktok/history.jsonl` unless `--force`.
2. Opens TikTok Studio Web, hands the MP4 to Chrome via CDP
   `DOM.setFileInputFiles` and waits until the upload is complete (TikTok
   auto-fills the description with the filename until then).
3. Fills the caption, expands **Mehr anzeigen**, turns **KI-generierter Inhalt**
   on (confirming **Aktivieren**), and clicks **Veröffentlichen**.
4. Waits for TikTok to land on the content list, resolves the video permalink,
   verifies it via oEmbed, and appends the publish record to
   `content/tiktok/history.jsonl`.

If the CDP Chrome is not logged in, the tool fails with a clear error; run
`npm run episode:tiktok -- --login` and rerun.
