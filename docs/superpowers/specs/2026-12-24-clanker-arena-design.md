# Clanker Studio arena: design for episodes 002 to 005

**Date:** 2026-12-24 · **Status:** proposed, waiting for G1 · **Scope:** `channels/renderbots/`

The human asked for an episode for today and one each for December 25, 26 and 27, topics chosen by the agent.

## Idea

Three bots (Haiku, Sonnet, Opus) get one physics task as text and answer once, without testing.
Blender's physics decides. Marble races and "Claude made this in Blender" clips lead the trend check of
2026-12-24; the arena joins both and stays inside the channel's fixed subject.

| Episode | Day | Task | Result |
|---|---|---|---|
| 002 | Dec 24 | Slowest marble run that still arrives | Sonnet 30.0 s, Opus 29.1 s, Haiku stuck |
| 003 | Dec 25 | Tallest tower of 24 presents on a tilting table | Sonnet 6.0 m, Opus 4.5 m, Haiku 3.0 m left |
| 004 | Dec 26 | Predict where a marble lands | Opus and Sonnet under 2 cm, Haiku up to 39 cm |
| 005 | Dec 27 | Up to 100 dominoes, one push | Opus 3 of 3 perfect, Sonnet 2 of 3, Haiku only 25 |

## How it is built

1. `tools/arena/<task>.md` is the task, `ask.mjs` collects the answers, `<task>_sim.py` runs them.
2. `tools/blender/race.py` films the recorded movement; tower, prediction and dominoes get their own film
   script with the same colours, light and camera distance. Rendering only through the overload guard.
3. Remotion adds headlines, clocks and captions in `src/render/scenes/eNNN.tsx`. `packages/pipeline` stays as it is.
4. Order: one episode finished before the next one is rendered.
