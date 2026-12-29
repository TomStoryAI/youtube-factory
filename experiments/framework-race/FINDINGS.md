# Findings: one drop, eight tools (2026-12-27)

One AI (Opus 5.6), the same brief (`BRIEF.md`), one try per tool. All pictures come from code, none from Blender, models or image files.

## What may be said in a video

- The brief names no tree, flower or fish; it only asks for "a small living world" growing out of water.
- 5 of 8 grew a tree: Three.js, Canvas 2D, p5.js, PixiJS, GSAP. 6 of 8 added water lilies or a lotus: those five and Babylon.js. 4 of 8 added fish: Babylon.js, Canvas 2D, PixiJS, GSAP.
- Remotion built an island with a lighthouse. The shader was the only one without any plant: a fractal over tentacles.
- Every picture of all eight clips is new at 60 fps, with no jump in the motion check.

## What may not be said

- No speed ranking: every scene is different, capture differs, and a gallery was playing during part of round 1. `liveFps` in `results/` is wrong.
- No token ranking: one try each. PixiJS lost work to a harness bug, the shader agent blocked the others for about 9 minutes.
- "Water and night" is not the AI's idea, the brief asked for dark water.

## What the 3D clips teach (Three.js, Babylon.js, shader)

- **One warm light in the dark** and its mirror image in the water carry the picture. It works from the first frame.
- **Splash:** all three made a stiff crown of spikes. It reads at once, but as glass or amber, not water. Nothing is simulated.
- **Second 2 to 3 is empty** in all three: small object, dark frame, right where viewers leave. The world has to start growing during the splash.
- **Second 5 to 7 hardly changes.** The finished world needs an event of its own or a shorter stay.
- **Framing:** Three.js cuts off the crown and the moon, Babylon.js its fish. The shader keeps the main thing whole.
- **Mass is cheap:** 24,000 blossoms and 44,000 blades of grass by instancing.
- **Shaders:** the look is the most original, but one version compiled for about 9 minutes, and the world phase needs about 180 ms per picture.
- Agents judged stills only. Watch the clips before using them.
