# ADR-0009: Animation engine per channel, 60 fps everywhere

- **Status:** accepted
- **Date:** 2026-12-27
- **Context:** Every channel had its way of making pictures wired into its own scripts (Remotion
  scenes, Blender clips, Blender films, Three.js, drawn films). Changing the kind of animation of a
  channel meant rewriting its pipeline. All films ran at 30 fps, some with 12 or 15 poses per second.
- **Decision:** `channels/<slug>/animation.json` names the engine, 60 fps and the poses per second.
  `packages/pipeline/animation/config.ts` lists the engines and how each one is started.
  `episode:animate` makes the pictures, `episode:build` puts captions, sound and checks on top. Anything
  but 60 fps is refused. Scenes keep counting in 1/30 s and get fractional frames, so no scene had to be
  timed again. QA looks at the pictures and refuses films that repeat them.
- **Consequences:** An engine can be tried on one episode and then set for the whole channel. The
  frame rate has one source for TypeScript, Node and Python. Twice as many pictures: Remotion and
  Three.js films take about twice as long, Blender films up to five times (60 instead of 12 poses).
  Clips made for 30 fps must be rendered again. Changing the engine does not turn existing scenes into
  another kind; new films need their own scene file. Pysio is not on the shared pipeline and stays as it is.
- **Alternatives considered:** Interpolating 30 fps films to 60 (smears edges and text); a setting in
  `pipeline.config.ts` (Python cannot read it); converting all scene numbers to 1/60 s (hundreds of
  edits, every old timing at risk); one engine for all channels (removes what makes them different).
