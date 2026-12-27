---
type: Look Bible
title: The cartoon kit
description: How the drawn look works, which file owns what, and what was learned while placing things.
tags: [look, remotion, kit]
sources:
  - id: spec
    resource: repo:docs/superpowers/specs/2026-12-24-stupidwhatif-design.md
  - id: things
    resource: repo:channels/stupidwhatif/src/cartoon/things.tsx
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-24T08:00:00Z"
status: draft
---

# The cartoon kit

The look is a 1970s safety manual: flat colours, thick ink, wobbling lines, a new drawing every second
frame. An episode is only data; the kit turns words into pictures. Word list: `docs/CATALOG.md`.

| File in `src/cartoon/` | Owns |
|---|---|
| `theme.ts` | the 13 colours, line thickness, fonts |
| `words.ts` | spots, poses, faces, moves, lights |
| `things.tsx`, `sets.tsx` | props and rooms |
| `Dave.tsx`, `Face.tsx` | Dave, and the one face everybody shares |
| `motion.ts` | entrances, travel, movement on the spot |
| `Cartoon.tsx` | puts one shot together |
| `schema.ts` | all checks and their messages |

## Placing things

- Dave is about 230 wide. Next to him, leave one column free for wide things (sofa, podium, bed).
- Tall things in front of a sign or label hide it; put doors on a `-back` spot and people beside them.
- `candle` light darkens the edges. Everything important belongs in the middle columns; let Dave hold the
  candle.
- `front: true` draws a thing in front of Dave, for hiding behind a sofa.
- The bottom of the frame stays empty on purpose. The captions go there.

## Loop

The last 0.8 seconds show frame 0 again. That is why nothing may enter at the start of shot 01.

## Speed

`episode:contact` renders 15 instead of 60 frames per second, so it needs about a quarter of the time. The film itself moves with
every frame; `poses: 15` in `animation.json` brings the stepped cartoon look back.

Keep shaking below about 6 turns per second (`Math.sin(frame * 1.2)`). Faster shaking is a blur at 60 fps.
