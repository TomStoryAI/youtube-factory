# __NAME__

This channel was generated from the YouTube Factory channel template.

## Requirements

- Node 22 and npm 10+; `ffmpeg` and `ffprobe` on `PATH` (used by the sample render and builds).
- No account and no paid service are needed for `dry-run`, typecheck or tests.
- Later stages need external inputs: images come from the local `agy` CLI or your own files
  (`episode:images -- <id> --manual`), voice comes from your own recording or a text-to-speech
  service such as ElevenLabs (account/credits may cost money), captions download local Whisper
  once (network access), and publishing needs free YouTube/Instagram/TikTok accounts plus
  logged-in Chrome profiles.

## Quick start

Run commands inside the channel folder:

```bash
npm run dry-run                    # render the 4-second sample (no accounts needed)
npm run episode:new -- 001 "My first episode"
npm run typecheck
npm test
```

From the repo root, `npm run check` runs typecheck, lint, all tests and the wiki
check (including this channel's `docs/wiki/`).

## Production flow

Follow the channel-neutral skill [`episode-factory`](../../.claude/skills/episode-factory/SKILL.md):
scaffold with `episode:new`, then script, images, voice, captions, timeline, build and upload.
It stops for an explicit human answer at gates **G1–G5**. Read `content/bible/look.md`,
`content/voice.md` and `docs/wiki/index.md` before writing an episode.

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
Create the accounts yourself in the browser — sign-up is free and no tool here automates it.

- `npm run channel:assets -- __SLUG__ --force` regenerates avatar/banner from the
  channel name and neutral palette.
- `npm run channel:launch -- __SLUG__ --site instagram|tiktok|youtube|brief` opens the
  right Chrome profile; `npm run channel:check -- __SLUG__` shows login status.
- `npm run channel:setup -- __SLUG__ --platform youtube|instagram|tiktok` runs the optional
  human-in-the-loop connection wizard.
- Upload tools run from the channel folder (`npm run episode:release -- <id>`,
  `npm run episode:instagram:web -- <id>`, `npm run episode:tiktok -- <id>`);
  see `../../packages/platforms/tools/*-upload/README.md` and
  `../../packages/platforms/tools/channel/README.md`.

Shared knowledge and patterns across channels: [`wiki/index.md`](../../wiki/index.md).
