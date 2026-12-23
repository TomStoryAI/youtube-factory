# Render Bots and the trend check: design

**Date:** 2026-12-23 · **Status:** approved by the human in chat ("ok") · **Scope:** new channel
`channels/renderbots/`, its first episode, and a trend check for every channel

## Why

The human wants a second tech channel close to Deep Build Lab, about animation with AI bots, live as
soon as possible. Both channels should start each episode from what gets views now. The subject of a
channel never changes because of a trend.

## Decided by the human

- **Renamed to Clanker Studio (@clankerstudio) on 2026-12-23, chosen by the human.** Original plan:
- Name Render Bots, handle `@renderbots` if YouTube still has it, language English.
- First video compares Blender and Sculta.
- Two approvals for this episode instead of five: (1) script with moving preview and voice,
  (2) the finished video before it goes public.

## Facts that shape the video

- Sculta (formerly Forma) models; it does not animate. So the test is about building, and Blender
  animates the winner's model. That is the twist, and it is said openly.
- The test is ours: same model, same task (`tools/bench/task.md`), three runs per tool, every part
  measured from the exported file (`tools/bench/check-glb.mjs`). Install sizes come from the Sculta
  project and are named as such.

## Approaches

1. **Real models from the test, animated in Blender (chosen).** The picture is the proof.
2. Drawn scenes in Remotion like Deep Build Lab: quicker, but a 3D channel has to show 3D.
3. AI video generator: rerolls, no exact loop, and not what the test produced.

## How it is built (agent's calls)

- Exact coordinates in the task let one motion script (`tools/blender/marbles.py`) drive either
  tool's model. The motion repeats after 30 frames, so a few seconds of rendering fill any length.
- Rendering only through `channels/pysio/tools/blender/guard.py`.
- Remotion adds text, numbers and captions in the channel folder. `packages/pipeline` stays as it is.
- Trend check: `packages/platforms/trends/scan.mjs`, public pages, no login, searches per channel in
  `content/trends.json`. It is the first stage of the `episode-factory` skill.

## Not part of this

Instagram and TikTok accounts, changes to Deep Build Lab's running episode 002, long videos.
