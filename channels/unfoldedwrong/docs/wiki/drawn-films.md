---
type: Playbook
title: Making a drawn film
description: Steps and pitfalls for the drawn psychology films of Unfolded Wrong since 004.
tags: [production, animation, sound, upload]
sources:
  - id: film
    resource: repo:channels/unfoldedwrong/tools/film.mjs
  - id: drawings
    resource: repo:channels/unfoldedwrong/src/drawn/kit.tsx
  - id: score
    resource: repo:channels/unfoldedwrong/tools/audio/score.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-26T07:20:00Z"
status: active
---

# Making a drawn film

1. Trend check, then the thought and the published study behind it. Texts and beats go into `content/thoughts.json`.
2. Draw the film in `src/drawn/<Name>.tsx` with `Person`, `Say`, `Bubble`, `Source`; register it in `index.tsx` as `film<id>`.
3. `npm run film -- <id> --stills 0,1.5,3` for single pictures; look at them as one sheet.
4. Sound in `tools/audio/score.mjs`, then `npm run film -- <id>` (about a minute), `episode:timeline`, `episode:build`, `episode:release`.

## Pitfalls

- A beat shorter than about half a second stops `episode:timeline`; the return to the first picture belongs to the last beat.
- Loudness must reach -14 LUFS. If the check fails, make the score denser (the `tanh` factor), not only louder.
- In shock nobody blinks: a blink in the wrong picture ruins the hook.
- Look at the opening and the last picture in the finished file, not only at the middle.
- The channel has a daily upload limit. Upload the next film early.
