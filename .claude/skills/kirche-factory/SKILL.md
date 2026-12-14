---
name: kirche-factory
description: Use when producing a Kirche des Bizeps YouTube Short from script to a QA-passing MP4. Runs scaffold, plan, images, voice, captions, timeline, build, and upload with mandatory human gates.
---

# Kirche des Bizeps — Episode Factory

Run every command from the repo root. Before starting, read `bible/look.md`, the
episode script, and `docs/superpowers/specs/2026-12-10-kirche-factory-design.md`.

## Non-negotiable gates

G1 script/look · G2 images · G3 voice · G4 cut · G5 upload.

Stop at each gate and wait for an explicit human answer. Never generate images
before G1. Never claim a stage passed unless you ran its command and read the
output.

## Stage 0 — Scaffold

```bash
npm run episode:new -- <id> "<Titel>"
```

Show the created paths. If the episode already exists, stop and ask before using
`--force`. `--force` only creates missing files; it never deletes or overwrites.

## Stage 1 — Script and look (G1)

Fill both files:

- `scripts/<id>-<slug>.md` — production script; stage directions and shot notes allowed.
- `audio/<id>/vo/script.md` — spoken text only: one line per read line, no stage
  directions, no speaker labels. ElevenLabs reads this and captions align to it.

Show the script to the human. Stop and wait for **“script ok”**.

## Stage 2 — Shot plan

Write `episodes/<id>/plan.json` with 14–18 shots derived from the script and the
look bible. Every shot needs `id`, `beat`, `scriptLine`, `keywords`, `prompt`,
`refs`, `motion`, and optional `sfx`/`durationHint`. Every prompt must contain
the plan's `styleSuffix` verbatim.

Run until clean:

```bash
npm run episode:check -- <id>
```

Expected: `plan ok: <id> (<n> shots)` plus the table. Do not continue on failures.

## Stage 3 — Images (G2)

1. Manual mode is the default while `agy` is unverified:

   ```bash
   npm run episode:images -- <id> --manual
   ```

2. Open `shots/<id>/prompts.md`. Tell the human exactly which path each option
   must be saved to, and that the prompt already contains the style suffix.
3. When the human says the files are saved, rerun the same command and relay
   `missing: ...` until every option is present.
4. Build and open the contact sheet:

   ```bash
   npm run contact -- <id>
   ```

5. Inspect the images and write `episodes/<id>/shortlist.json` as
   `[{ "shot": "01", "pick": "01b", "reason": "..." }]`. Show the shortlist and
   wait for the human's picks.
6. Apply the picks:

   ```bash
   npm run pick -- <id> 01b 02a 03a ...
   ```

Auto mode is allowed only after the `agy` spike is recorded and the CLI is
signed in: `npm run episode:images -- <id>`.

## Stage 4 — Voice (G3)

The human saves the ElevenLabs download to `audio/<id>/vo/raw.mp3`. Then:

```bash
npm run episode:voice -- <id>
```

Show the measured before/after duration and the spoken script's first/last line.
Stop for approval. If it fails as too long, relay the measured value and the
`--atempo` suggestion; never speed it up silently.

## Stage 5 — Captions

```bash
npm run episode:captions -- <id>
```

Add `--force` only when regenerating. Report the word and page counts.

## Stage 6 — Timeline

```bash
npm run episode:timeline -- <id>
```

Add `--force` if `episodes/<id>/episode.json` already exists. Show the table and
the final end time. The human may edit `episode.json` afterwards.

## Stage 7 — Build

```bash
npm run episode:build -- <id>
```

Add `--force` to rebuild an existing final. Report each stage. On failure show
`[stage] failed` and the error tail, then stop.

## Stage 8 — Cut (G4)

Show the MP4 path and the QA result. Stop for approval or a change list.

## Stage 9 — Upload (G5)

```bash
npm run episode:upload -- <id> --force
```

`episode:new` already created `upload/<id>.md`, so the first refresh needs
`--force`. Fill the title options, description, hashtags, cover timestamps, and
recommended title in German. The human uploads manually in YouTube Studio; there
is no API upload.

## Rules

- One gate at a time; wait for the human.
- Use `--force` only when the human asked to regenerate that artifact.
- On any failure, show the failing stage and the output tail, then stop.
- No text in generated images; all text is added in Remotion.
