---
name: episode-factory
description: Use when producing an episode in any channel under channels/<slug>, or when asked what the next video should be about. Checks current trends first, then runs scaffold, plan, images, voice, captions, timeline, build and upload with mandatory human gates G1-G5.
---

# Episode Factory

Run every command in the channel folder `channels/<slug>/`. Before starting, read that channel's:

- `content/bible/look.md` — style suffix and visual rules
- `content/voice.md` — tone, language and pacing notes
- `docs/wiki/index.md` — channel rules (read only the linked pages you need)

Shared cross-channel knowledge is in `wiki/index.md` at the repo root; open the index first and
read only the pages a task needs.

Episodes live in `episodes/<id>-<slug>/`: human files at the top (`script.md`, `spoken.md`,
`prompts.md`, `upload.md`, `final.mp4`) and machine files under `work/`. `npm run episodes` shows
all episodes and the next step. Respect the channel's `pipeline.config.ts` limits (duration, shot
counts, motions, prompt mode).

## Non-negotiable gates

G1 script/look, G2 images, G3 voice, G4 cut, G5 upload.

At every gate, **stop and wait for an explicit human answer** before continuing. Never generate
images (or character references) before G1 approval. Never claim a stage passed without running
its command and reading the output. Pass `--force` only when the human asks to regenerate an
artifact.

## Trend check — before every new episode

Skip channels with `youtube.status: "retired"` in their `channel.json`: propose and plan no new episodes for them
unless the human asks.

First look at our own videos, in every channel. The command is in the repo root and covers all channels:

```bash
npm --prefix ../.. run analytics
```

- **Reviews due come first.** For every episode of this channel listed there, do Stage 7 before
  planning a new one.
- Name the channel's best and weakest video, and for each the second and the spoken words where most
  viewers left. Compare `rank at 5s` (50 is the middle), not only the raw drop.
- Say what the next episode keeps and what it changes because of that. One change per episode, so
  the next numbers can show whether it worked.
- Keep the figures in the chat; the repo is public. How to read them: `wiki/eigene-zahlen.md`.
- If it reports a missing or expired login, ask the human to run
  `npm --prefix ../.. run analytics:connect`.

Then check the trends before scaffolding or writing a script, in any channel that has
`content/trends.json`:

```bash
npm run trends
```

1. Read the ranked list. `views per day` shows what is moving now. "Not read" means unknown, never
   zero views.
2. Look for the pattern behind the winners: the promise in the first line, the length, what is
   seen in the first second. Borrow the pattern, never the script, title or pictures.
3. Recommend three topics and name your favourite. For each: the working title, the hook for the
   first two seconds, what is seen and said in seconds 3-8, two or three linked videos with their views as evidence, and what we would
   build or measure ourselves.
4. **The channel's subject stays fixed.** It is the `subject` line in `content/trends.json`. Drop
   any idea outside it, however many views it gets. Only the human changes that line.
5. Stop and wait until the human picks a topic. Skip this stop only when they already named the
   topic; then use the list to sharpen the hook.

How to read the numbers: `wiki/trend-check.md`.

## Stage 0 — Scaffold

```bash
npm run episode:new -- <id> "<Title>"
```

Show the created paths. If the episode exists, ask before `--force`; `--force` only fills
missing files and never deletes or overwrites.

## Stage 1 — Script, look and references (G1)

Fill `episodes/<id>-<slug>/script.md` and `spoken.md` (spoken text only: one line per sentence,
no stage directions), write the shot plan in `work/plan.json`, and prepare any character
references under `content/bible/`. Generate the prompt sheet and validate the plan:

```bash
npm run episode:prompts -- <id>
npm run episode:check -- <id>
```

Show the script, look and references. Stop and wait for an explicit human answer at **G1**. Do
not continue to images before that answer.

## Stage 2 — Images (G2)

Generate or place the raw shot images, review them on the contact sheet and apply human picks:

```bash
npm run episode:images -- <id>          # configured provider; add --manual to place files yourself
npm run contact -- <id>                 # work/shots/contact.html
npm run pick -- <id> 01a 02a ...
```

Show the contact sheet or picks and stop for an explicit human answer at **G2** before voice.

## Stage 3 — Voice (G3)

Put the raw voice track at the path in `work/plan.json` (`audio.vo`, default
`episodes/<id>-<slug>/work/audio/vo/raw.mp3`) — from your own recording or a text-to-speech
service — then normalize it:

```bash
npm run episode:voice -- <id> --force
```

Show before/after durations and the first/last spoken lines. Stop and wait for an explicit
human answer at **G3**.

## Stage 4 — Captions, timeline and build

```bash
npm run episode:captions -- <id>
npm run episode:timeline -- <id>
npm run episode:build -- <id>
npm run qa -- <id>
```

Report each stage. If a stage fails, show the failed stage and the output tail, then stop.

## Stage 5 — Cut (G4)

Show `episodes/<id>-<slug>/final.mp4` and the QA result. Stop and wait for an explicit human
answer (approval or change list) at **G4**.

## Stage 6 — Upload (G5)

1. Fill `episodes/<id>-<slug>/upload.md` (title, description, captions, settings) and, for
   YouTube, `episodes/<id>-<slug>/work/upload.json` as described in the upload tool READMEs.
   Refresh the sheet with `npm run episode:upload -- <id> --force` if needed.
   Every YouTube film needs a cover, `work/thumbnail.jpg`: rules and commands in `wiki/vorschaubild.md`. Compare it with
   the channel's best cover at thumbnail size. After the film is public run `npm run episode:release -- --covers`.
2. Check the account and profile in `channel.json` with `npm run channel:check -- <slug>`, and
   show dry-runs for Instagram and TikTok:

```bash
npm run episode:instagram:web -- <id> --dry-run
npm run episode:tiktok -- <id> --dry-run
```

3. Stop and wait for an explicit human answer at **G5** before any upload or comment post. Only
   after that answer run:

```bash
npm run episode:release -- <id>
npm run episode:instagram:web -- <id>
npm run episode:tiktok -- <id>
```

Report status and the full link for every platform, including failures and retry commands.
Never run a login, account setup or upload without the human's explicit instruction.

## Stage 7 — Review (72 hours after release)

`npm --prefix ../.. run analytics` lists released episodes without a review under "Reviews due".
For each one write `work/review.md` with three lines, without figures because the repo is public:

- **Held:** what kept viewers, or "too few viewers" below 100 engaged views.
- **Lost:** the second, the spoken words and the picture where most viewers left.
- **Next:** the one thing the next episode changes because of it.

If the episode has `work/success.md`, tell the human in chat which goals it met. A lesson that
appears in two or more reviews goes into the channel wiki.

## Rules

- One gate at a time; wait for the human.
- Prefer the channel wiki and the shared wiki over repeating instructions. Record new learnings in
  `channels/<slug>/docs/wiki/` (+ its `log.md`) or `wiki/` (+ `wiki/log.md`).
- Never commit `.secrets/`, tokens, browser profiles, raw images or final videos.
