# Gemini Web via Chrome CDP

Fallback image generator for the Pumper Papst factory when `agy` image
generation fails (HTTP 500) or is not available. It drives a logged-in Chrome
window on the Gemini web app through the DevTools protocol.

## One-time setup

1. Launch Chrome with a debugging port and a dedicated profile (one-time
   Google login in that window):

   ```powershell
   & "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" `
     --remote-debugging-port=9222 `
     --user-data-dir="$env:TEMP\gemini-cdp-profile" `
     --no-first-run --no-default-browser-check https://gemini.google.com/app
   ```

2. Sign in to Google in that Chrome window. Keep the window open while
   generating. The scripts find the Gemini page on `http://127.0.0.1:9222`.

## Generate a shot (plan prompt + refs)

```bash
node tools/gemini-cdp/shotgen.mjs <episodeId> <shotId> <option>
# e.g. node tools/gemini-cdp/shotgen.mjs 002 07 a
```

- Reads `episodes/<id>-<slug>/work/plan.json`, takes `shot.prompt` (or the
  prompt paragraph from `episodes/<id>-<slug>/prompts.md` when present, which
  is the editable source), uploads the shot's refs and saves a real PNG to
  `episodes/<id>-<slug>/work/shots/raw/<shotId><option>.png`.
- `SHOT_REFS_MAX` defaults to `1` (front ref only) because 5 refs make Gemini
  very slow. Set `SHOT_REFS_MAX=0` to upload all refs of the shot.
- Detects "Limit erreicht" and fails fast instead of waiting out the timeout.
- Skips if the destination already exists; move rejected files to
  `episodes/<id>-<slug>/work/shots/raw/rejected/` before regenerating the same
  option.

Node 22+ (global `WebSocket`) and the repo's `sharp` dependency are required.

## Ad-hoc image prompts (character refs, channel art)

Write the prompt to a text file and use `gemini.mjs`:

```powershell
node tools/gemini-cdp/gemini.mjs newchat
node tools/gemini-cdp/gemini.mjs typefile C:\path\prompt.txt
node tools/gemini-cdp/gemini.mjs click "Nachricht senden"
node tools/gemini-cdp/gemini.mjs waitimg 1 240
node tools/gemini-cdp/gemini.mjs download "C:\path\out-raw.png"
```

`gemini.mjs` downloads whatever Gemini's original-size download returns
(usually JPEG bytes); convert/resize with `sharp` afterwards. Use Windows
backslash paths for `download` on Windows. `upload <path>` attaches one image
to the current chat before typing. `type <index>` reads prompts from
`GEMINI_SHEET` or `content/bible/moses/character-sheet-prompts.md`.

## Quota

Gemini web shows a reset time such as `Limit erreicht. Wird am 15:18
zurückgesetzt`. Do not retry while limited — set a background watcher or wait
until the reset, then resume.
