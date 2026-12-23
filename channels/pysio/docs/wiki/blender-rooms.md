---
type: Workflow Rule
title: Räume bauen für Pysio
description: Nur nötig, wenn ein neues Zimmer entsteht oder ein vorhandenes neu gerendert wird — wie das 3D-Set zum gemalten Bild wird, welche Dateien ein Raum braucht, Fehlerbilder.
tags: [pysio, blender, räume, set]
sources:
  - id: rooms
    resource: repo:channels/pysio/tools/blender/rooms.py
  - id: house
    resource: repo:channels/pysio/content/bible/tree-house.md
  - id: request
    resource: chat:2026-12-22
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T09:12:37Z"
status: draft
---

# How a room is made

Only needed for a new room or to render an old one again. Scenes in rooms we have need the [scene kit](scene-kit.md) only.

The empty room is a small 3D set that is rendered **once** as a still, painted picture with a mask for the window. Everything
that moves or lies around is drawn (`props_*.py`), and so is the view out of the window. All files: `channels/pysio/tools/blender/`.

| Room | Set | Pictures in `channels/pysio/sets/` | Drawn things |
|---|---|---|---|
| Bathroom (simplest, take it as the pattern) | `set_bathroom.py` | `badezimmer/`: `room.png`, `window.png`, `cams.json` | `props_bathroom.py` |
| Playroom | `set_playroom.py`, camera path `glide_playroom.py`, `plate_playroom.py` | `spielzimmer/`, `spielzimmer/glide/` | `props_playroom.py` |
| Bedroom and stairs | `set_bedroom.py`, saved as a `.blend` by `scene_bedroom.py`; `plate_move.py`, `plate_nopillow.py`, `plate.py`, `masks.py`, `masks_ready.py` | `schlafzimmer/`, `schlafzimmer/glide/` | `props.py`, `acting.py` |

The call of every script is in its first lines. Start it through the guard, never `blender.exe` directly:

```powershell
& $py guard.py blender -b --factory-startup -P set_bathroom.py -- ..\..\sets\badezimmer
```

`sets/` is not in git. `sets/layers-*` can be deleted at any time; the pictures above can only be made again with these scripts.

## A new room, in this order

1. Read the room in `content/bible/tree-house.md`. The kitchen has no reference picture, only the description there.
2. Write `set_<room>.py` after the pattern of `set_bathroom.py`: walls, window, fixed furniture, one camera. Judge it empty first and
   show it to the user.
3. Write `props_<room>.py`: paints in `mats(M)`, movable and loose things, `furnish(M, view)` for what never moves.
4. Add the room to `rooms.py`: the function that builds its layers (pattern: `bathroom`), its name in `build()`, its files in `sources()`,
   its window in `window()`. Layers: `back` (outside), `room`, `near` (small things nearer to us than he is), `front` (covers him).
5. Decide the camera before the acting. A gliding camera needs one room picture for every picture of the film (`RATE` in `parts.py`; if it changes, render the paths of both rooms again); one still picture
   with `camera` in `Part` is enough for a short scene.
6. Add view names and floor coordinates to the [scene kit](scene-kit.md) page.

## How the painted look works

1. **Three flat tones.** Light only decides between shadow, base and light colour. Noise makes the borders brushy and lets the
   colour pool like watercolour.
2. **Ink from two extra render passes.** `InkID` gives every part its own number, `InkN` holds the surface direction. The compositor
   draws a line wherever they change: thick for contours, thin for board joints, medium for corners.
3. **Wood grain is drawn, not photographed:** contour lines of a stretched noise field, knots included.
4. **Page:** the picture is shifted by a pixel or two so that no line is perfectly straight, then come ragged border and paper grain.

Mesh builder, paints, ink and paper are in `paintkit.py`.

## Faults we had, and the fix

| What you see | Cause | Fix |
|---|---|---|
| A contour is missing in places | Two neighbours got similar random ink numbers | `hero=True` and fixed numbers |
| Garland or wool turns black | Every needle gets an outline | Lower `ink` and `contour` in the material |
| Snow seen inside the stairwell | The outside set reached into the shaft | Keep outside pieces left of x = 1.5 |
| All parts of a moving 3D figure lie at the origin | Blender 4.4+ needs an action *slot* before keyframes count | `keys()` in `pysio_rig.py` sets it |
