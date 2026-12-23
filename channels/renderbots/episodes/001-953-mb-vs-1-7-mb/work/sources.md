# Sources — Episode 001

## Our test (2026-12-23)

- Claude Opus 5.6, medium effort, Claude Code 2.1.357. Task: `tools/bench/task.md`. Data: `work/evidence/runs.json`.
- Three runs per tool, one of each at a time, no other rendering on the computer.
- **Round 1 was repeated for both tools** because one of our own renders was running during it. The
  dropped times were 128 s (Blender) and 55 s (Sculta); both had passed 44/44.
- 44 checks: 11 parts, each for name, closed solid, size and place (within 3 cm), volume (within 3 %).
- Median time: Blender 70 s, Sculta 45 s. Median build script: 7.5 KB and 1.7 KB.
- Cost was about the same: $0.35 and $0.36 per run. Sculta got its guide to read; Blender did not need one.
- Blender was started through our overload guard, which can add a short wait before each start.

## Sizes, measured here

- Blender 4.5.9 for Windows, unpacked folder: 939.6 MB.
- Sculta 0.4.7, engine file `sculta.wasm`: 1,702,671 bytes (1.7 MB). Whole npm package: 2.04 MB. It also needs Node.js.

## Not animated

- https://sculta3d.com/sculta-vs-blender/ names animation as a reason to use Blender instead.
- The same authors offer a separate tool for rigging and animation (BoneDry). We did not test it.

## What Sculta is

- "Made for AI bots": the readme of the npm package `sculta-3d` 0.4.7 calls it a 3D modeling engine
  "built for AI agents".
