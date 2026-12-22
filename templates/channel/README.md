# __NAME__

This channel was generated from the YouTube Factory channel template.

## Quick start

Run commands inside the channel folder:

```bash
cd channels/__SLUG__
npm run dry-run                    # render the 4-second sample (no accounts needed)
npm run episode:new -- 001 "My first episode"
npm run typecheck
npm test
```

From the repo root, `npm run check` runs typecheck, lint, all tests and the wiki
check (including this channel's `docs/wiki/`).

## Edit the look

- `src/render/index.ts` — theme colours, font and caption position
  (`createRoot(theme)` from `@youtube-factory/pipeline/look`).
- `content/bible/look.md` — style suffix and visual notes.
- `content/voice.md` — voice and tone notes.
- `docs/wiki/` — channel wiki (keep it in sync with the notes).

The sample episode lives in `episodes/dry-run/`; keep it as a smoke test or replace
its captions and script text.

## Connect accounts

`channel.json` starts with every platform set to `todo`; no profile path is stored
(Chrome profiles default to `.chrome-profiles/<slug>` or `%TEMP%\gemini-cdp-profile`).

- `npm run channel:assets -- <slug> --force` regenerates avatar/banner from the
  channel name and neutral palette.
- `npm run channel:launch -- <slug> --site instagram|tiktok|youtube|brief` opens the
  right Chrome profile; `channel:check` shows login status.
- Upload tools run from the channel folder (`npm run episode:release -- <id>` etc.);
  see `packages/platforms/tools/*-upload/README.md`.

Shared knowledge and patterns across channels: [`wiki/index.md`](../../wiki/index.md).
