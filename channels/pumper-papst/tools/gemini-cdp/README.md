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

## Prüfskript: is a Gemini tab free, or open a new Chrome window?

```bash
node tools/gemini-cdp/check.mjs          # or: npm run gemini:check
node tools/gemini-cdp/check.mjs --ensure
```

`check.mjs` probes every CDP port (9222–9229) and every Gemini tab in it and
reports reachable / Gemini page / signed in / locked / busy / limit. Exit code
1 if no tab is free and no new window can be opened. `--ensure` reuses a free
tab, or — if the Gemini tab is busy — opens a **new Chrome window with its own
Gemini tab** in the same signed-in Chrome (`Target.createTarget` with
`newWindow: true`), or launches Chrome with the signed-in profile if it is not
running.

**Why not a second Chrome process?** A separate Chrome with a copied profile
does not stay signed in: Chrome locks the Cookies DB while running and even
after copying cookies over CDP, Google treats the cloned browser as signed out.
A new window in the signed-in Chrome is the reliable second worker.

`shotgen.mjs` and `gemini.mjs gen` do this automatically: each Gemini tab gets
its own lock (`%TEMP%\gemini-cdp-locks\<port>-<targetId>.lock`, stale locks
from dead pids are ignored) and its own download directory
(`%TEMP%\gemini-dcdl-<port>-<targetId>`), so two generations never fight over
the same tab or download file. A busy tab is detected by an active lock, the
"Antwort stoppen" button, or an unfinished Nano Banana veil (a finished
response with its option buttons counts as idle even when the veil hangs).
Windows/tabs created by the tools are closed again when the generation ends.

The interactive `gemini.mjs` commands (`newchat`, `type`, `send`, `waitimg`,
`download`, `state`, …) stay on the explicit port from `GEMINI_CDP_PORT`
(default 9222) and the first Gemini tab, so a multi-command sequence doesn't
hop between tabs.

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

Recommended one-shot command (auto-picks a free Chrome, locks it, converts to PNG):

```bash
node tools/gemini-cdp/gemini.mjs gen <prompt.txt> <out.png> [--ref <image>]...
```

It opens a new chat, uploads optional `--ref` images, types the prompt, waits
up to 15 min for the image, downloads it and saves a real PNG at `<out.png>`.
When the Gemini tab is busy it opens a new Chrome window automatically.

Manual primitives (explicit `GEMINI_CDP_PORT`, default 9222):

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
