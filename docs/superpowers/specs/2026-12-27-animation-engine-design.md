# Animation engine per channel, 60 fps

**Date:** 2026-12-27 · **Status:** built; Blender parts not yet run with Blender

## Goal

Choose and change the kind of animation per channel with one setting. Every channel renders 60 real pictures per second.

## Setting

`channels/<slug>/animation.json`:

```json
{ "engine": "three", "fps": 60, "poses": 60, "episodes": { "001": "blender" } }
```

- `engine`: `remotion`, `blender-clips`, `blender`, `three` or `drawn`.
- `fps`: must be 60.
- `poses`: new drawings per second. 60 is smooth, 12 or 15 is a deliberate stop-motion look.
- `episodes`: other engine for single episodes, to try one or to keep old films buildable.

`npm run animation` shows all channels, `npm run animation -- <channel> <engine> [--episode 006] [--poses 12]` changes one. It refuses an engine whose files the channel does not have.

## Processing

1. `episode:animate -- <id>` starts the engine. It writes `build/public/clips/<id>/f_0000.jpg` or clips per shot. `remotion` needs no such step.
2. `episode:build -- <id>` checks that all pictures are there. Voiced channels get their captions on top, silent ones are encoded directly.
3. QA checks 60 fps in the file and in the pictures: a film whose pictures repeat in a pattern fails (`qa/motion.ts`). Channels with fewer poses skip that check.

## Scene time

Scenes count in 1/30 s as before. `render/scene-time.ts` replaces Remotion's `useCurrentFrame` and returns 0, 0.5, 1 ... Only `<Sequence>` and picture files use real frames; `shotTimes` rounds both ends of a shot, which also removes the empty picture that some cuts had.

## Not included

Pysio (own Blender pipeline, not on the shared one). Published films stay as they are.
