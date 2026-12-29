# Task as sent to the AI (round 0)

Animate one marble rolling down one ramp.

- Three.js, one file: `tools/three/e001.js`. Export `const seconds = 6` and
  `film(scene, camera, { seconds })`; it builds the scene once and returns `(t) => { ... }`, which sets everything for the time t.
- The picture depends on t alone. Same t, same picture, in any order. No `Math.random()`, no clocks.
- Tall picture, 1080x1920, 60 pictures per second. The end runs into the beginning.
- Everything comes from code: no downloaded pictures, models or fonts, no text in the picture.
- `import * as THREE from 'three'` works. Glow, tone and motion blur are added afterwards by the renderer.
- Look at it with: `node ../../packages/pipeline/animation/three/render.mjs 001 stills 0,1,2,3,4,5` (writes `build/001-stills.jpg`).

# Rounds 1 to 10

Exactly one word: more

Nothing else is said, and no answer is repeated or left out. Each round is a new file (e002.js, e003.js, ...), so every step stays.

# What happened (2026-12-27)

Stopped after three rounds of "more": round 3 closes the loop by itself, and each round took longer (7, 15, 19, 24 minutes). In a video say "three times", never "ten".
One AI (Opus 5.6), one run. It could look at its own still pictures, never at the movement.

| Round | What it made |
|---|---|
| 0 | glass marble on one wooden ramp |
| 1 | endless spiral tower with a gap to jump |
| 2 | blocks fly up, form the track just in time and fall away |
| 3 | the camera flies into the marble, where the same scene is running |

`preview.mjs` cuts the silent preview. Version 1 showed only the word "more" and nobody could tell who says it to whom (human, 2026-12-27); now the request and every "more" are typed into a chat box. The end of the preview is our edit: the second dive into the marble fades to round 0. The AI did not build that.
