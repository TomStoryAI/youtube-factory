---
name: pysio-szene
description: Use when making or changing anything in a Pysio film (channels/pysio) - a scene, a movement, a room, a prop, voices, or the whole episode. Covers script, key pictures, quick preview, finished clip and film with the scene kit.
---

# Pysio: one scene, step by step

The user judges with their eyes. Show early, show small, render the fine version last.

Read first: `channels/pysio/docs/wiki/new-episode.md`. It says what else to read for which step. For acting that is
`blender-animation.md` (commands, rules, faults) and `scene-kit.md` (moves, poses, rooms, props: look there, not in the code).
All knowledge lives in that wiki, not in this skill; write new learnings back there.

## Where things are

`channels/pysio/episodes/<nr>/scenes/<scene>/`: `script.md` (text and timing, the only source), `scene.py` (acting),
`voice/<lang>/`, `pictures/`, `preview.mp4`, `clip.mp4`, `old/`. Rooms: `channels/pysio/sets/`. Moves he can do
everywhere: `tools/blender/moves.py`. Run from `channels/pysio/tools/blender`, in PowerShell:
`& ..\..\.cache\venv\Scripts\python.exe kit.py ...` (`kit.py -h` lists the commands).
Every command works on episode 001 unless `--episode <nr>` is given.

## Order, with the user's OK at every gate

1. **Script**: `script.md` of the scene is right (PL and DE have the same lines).
2. **Key pictures** → `pictures/uebersicht.jpg`. **Gate: user OK.** No movement before that.
3. **Acting** in `scene.py`. Use `moves.py`; a move that a second scene needs goes there. Fast moves: `kit.py stills`.
4. `guard.py check -b --factory-startup -P test_moves.py -- <scene.py>`, `test_drawn.py` the same way, and `test_kit.py`.
5. **`kit.py preview <scene>`** and open it for the user. **Gate: user OK.** Repeat 3 to 5 as often as needed.
6. **`kit.py clip <scene>`**, look at sheets of it, then `kit.py film`. Open it for the user.
7. **Voices**: recordings named after their line (`04-1.mp3`) into `voice/<lang>/`, `kit.py voice <scene>`,
   `kit.py clip <scene> --voice pl`. Paid generation only after the user has agreed to the cost.

## Never

- Start `blender.exe` directly, or raise the limits in `guard.py`: too many Blenders at once crashed the user's computer.
- Change the approved figure, or use a 3D figure, or image or video generators for Pysio.
- Render a fine clip for something the user has not seen in the preview.
- Place a floor toy by hand in one picture, cut between two similar views of one room, let feet slide or pupils leave the eyes.
- Delete `old/` or `voice/`. (`build/` and `sets/layers-*` can always be made again.)
