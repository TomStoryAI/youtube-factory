---
type: Workflow Rule
title: Szenen-Baukasten (Überblick)
description: Nachschlageseite für scene.py — Teile, Zeittabellen, Figur, Gesicht, Bewegungen, Räume, Requisiten und Stimmen mit genauen Namen, damit der Code nicht gelesen werden muss.
tags: [pysio, animation, blender, api, nachschlagen]
sources:
  - id: moves
    resource: repo:channels/pysio/tools/blender/moves.py
  - id: acting
    resource: repo:channels/pysio/tools/blender/acting.py
  - id: rooms
    resource: repo:channels/pysio/tools/blender/rooms.py
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T11:10:12Z"
status: draft
---

# Scene kit: what scene.py can use

All files are in `channels/pysio/tools/blender/`. If this page and the code differ, the code is right: correct the page.
How to work with it: [Pysio animieren in Blender](blender-animation.md).

## How a scene is built

Shortened from scene 03 of episode 001:

```python
import acting as ac, props, props_bathroom as pb, props_playroom as pp, speech
from acting import Body
from moves import STAND_L, STAND_R, breath, mouth_at, shut
from parts import FULL, Part
from timing import tr

mats = pb.mats                                              # paints of the room; the bedroom needs none
pp.CAMS["now"] = props.VIEWS["now"] = pp.CAMS["bath"]       # the camera with which all places are computed
TALK = speech.line(__file__, "01-1", 1.0, [(0, .3, "a"), (.35, .6, "e")], "stand")      # line, start, guessed sounds, part

def stand(t, M):
    pb.bath_mat(ac.page("mat", -.4), M, "now")
    x, y, k = pp.place("now", -.66, .24)                    # metres on the floor -> picture point, pixels per metre
    s = .00166 * k                                          # his size in playroom and bathroom
    ac.ground(M, x, y, s)
    arms = [dict(side="L", a=STAND_L, where="mid0"), dict(side="R", a=STAND_R, where="mid0")]
    face = dict(eyes="shut" if shut(t, (1.2, 3.4)) else "open", gaze=tr(t, [(0, (0, -2)), (1, (9, -3))]), brows="up", mouth=mouth_at(t, TALK, "smile"))
    ac.front(M, Body((x, y - 18 * s), s), arms, .02 * breath(t), (0, 0), face, ((18, 0, 0), (-6, 0, 0)), (0, 1, 2, 3))

PARTS = {"stand": Part(4.0, stand, lambda t: "badezimmer", [(0, FULL), (4, (850, 700, 1.2))])}
```

- `Part(seconds, draw, view, camera, camera_from, under, still)`. `draw(t, M)` draws everything that moves; `t` starts at 0 in
  every part. `view(t)` names the room picture. `camera`: `[(time, (middle x, middle y, zoom))]` in a picture of 1920 × 1080.
  `under=lambda t: True`: he stands in front of the room's foreground. Without `view` the scene draws everything itself (the
  tree); then it needs `still(M)`, and a comment `# needs: file file` names other files its pictures depend on.
- `tr(t, [(time, value, kind), …])` reads a timing table. The value is a number or a tuple; `kind` says how this key is reached:
  `"io"` (soft, the default), `"out"`, `"in"`, `"pop"` (a little too far, settles), `"lin"`. Also `mix(a, b, k)` and `ease(x)`.

## Pysio (`acting.py` as `ac`, `poses.py` as `ps`)

| Name | What it does |
|---|---|
| `Body(base, s, lean=0.0, sq=0.0)` | Where he is: picture point of his base, size, lean in radians, squash |
| `Body.held(side, xy, point, bend, soft=False)` | Arm whose wrist is at a picture point, for things he holds. `bend` ±1: side of the elbow |
| `ac.front(M, body, arms, head, shift, face, feet, buttons, swing, z, seed, turn, thin, zover, scarf, chest)` | He from the front. `turn`: he turns to the right (minus: left), radians, up to about .7 while he sits or stands; `swing`: scarf; `chest`: upper ball, arms and head shift along |
| `ac.turned(M, body, phi, swing, out, head, shift, face, feet, scarf, z, seed, bob, look, hold, ahead)` | He at any angle: `phi` 0 to us, + right, π from behind (radians); `look` the same for his head. `waddle` and `climb` use it |
| `ps.mitten(P, M, w, point, size, roll, front, side, parts)` | A mitten alone; `parts="thumb"` draws the thumb over a thing he holds (carrot in scene 04) |
| `ac.sleeper(M, head, dy, face)` | He lies in bed |
| `ac.ground(M, x, y, s, k=1.0)` | His shadow; smaller `k` while he is in the air |
| `ac.blanket(M, outline, folds, hem=None, z=2.0)` | Blanket from an outline |
| `ac.carrot(P, M)`, `ac.hidden_carrot(M, at, s)` | The whole carrot; the one that peeks out from under the pillow |
| `ac.bubble(M, kind, k, t)`, `ac.burst(M, c, r, k)` | Thought bubble, `kind` `"carrot"` or `"playroom"`, `k` 0 to 1; the bubble pops |
| `ac.page(name, z, seed=1)` | New sheet to draw on. Higher `z` lies on top: shadow −.03, he 0 to 2.15, blanket 2.0, mitten over it 3.0, bubble 3.0 and more |

- **Arm:** `dict(side, a, where, roll, grip)`. `grip=1`: the hand is closed round something. `side="L"` is left in the picture. `a` is `(elbow x, y, wrist x, y, direction of
  the mitten x, y)`. `where`: `"back"`, `"mid0"` (comes out from behind the chest, the usual one), `"mid"`, `"front"` (over the scarf),
  `"over"` (over the blanket). How the mitten is rolled follows from the direction of its fingers (`ps.natural`); give `roll`
  (−1 to 1, 0: thumb to us) only if he holds something. Never set the thumb by hand per moment: that made it flip over.
  `"back"` is behind all of him, the best place for arms that only hang down while he sits up.
- **Feet:** `((x, y, turn), (x, y, turn))`, left and right; standing `((18, 0, 0), (-6, 0, 0))`. A third entry, 0 to 1, puts both stretched out before him (he
  sits). **Buttons:** `(0, 1, 2, 3)`; leave out what the blanket covers.
- **Face:** `eyes` open, shut, happy · `gaze` (x, y), up to about ±10 · `wide` 1.0 to 1.16 · `brows` calm, up, worried, sleep ·
  `mouth` smile, laugh, hmm, oh, worried, yawn, sleep or `("talk", half width, half height)` · `nose=0.0` draws the carrot in his face, the
  number is how much it wiggles; without `nose` there is none. Between two: `brows=("calm", "up", .4)`, the same for `mouth`.

## Moves (`moves.py`)

| Name | What it does |
|---|---|
| `breath(t, every=2.6)`, `shut(t, times, long=.10)` | Breathing, −1 to 1; is he blinking? |
| `mouth_at(t, talk, still)`, `nod(t, talk)` | Mouth while he speaks, else `still`; a little nod on every syllable |
| `pats(times, there, away)` | Keys for patting something |
| `hump(x, a, b)`, `three(a, b, c, k)` | A soft bump between a and b; a mix over three poses |
| `Way(view, points, size, at, step=.32, time=.5)` | Way over the floor, points in metres; `size` counts at the picture point `at`. Has `.seconds`, `.steps`, `.at(q)`, `.px(xy)`, `.size(xy)`; in playroom and bathroom set `.k = .00166` |
| `waddle(M, way, t, begin=0.0, end=None, seed=15, gaze=None, blinks=(1.15,), mouth="smile", brows="up")` | He walks and looks where he goes, he turns by himself. `begin`, `end`: 0.0 he stands facing us before or after, `None` he comes from or leaves the picture. Always without nose |
| `linger(t, begin, end, more)` | Time for `waddle()` that runs slower between `begin` and `end`, `more` seconds longer in all; add `more` to the length of the part |
| `Hop(a, b, start, land, size_a, size_b, high=540)` | Hop down from a seat: `.base(t)`, `.size(t)`, `.squash(t)`, `.dip(t)`, `.swing(t)`, `.feet(t)`, `.arms(t)`, `.fly(t)` |
| `climb(M, q, treads, rail)` | `q` steps up the stairs, from behind; on every step he reaches forward to the rail and pulls himself up. The tables `TREAD` and `RAIL` are in `moves.py` too |

Arm positions, each with `_L` and `_R`: `REST` (sitting), `BEFORE` (one hand passes here on the way to his face and back, with
`where="front"`), `SIDE` (both arms pass here on the way up or down), `UP`, `OUT`, `CHEEK`, `OPEN` (empty
mittens), `SHRUG`, `BEG` (asks us), `STAND`, `FLY`. Single ones: `OFF_LC`, `OFF_RC` (beside the cheeks), `NEAR_N`, `NOSE` (nose
spot), `CHIN`, `POINT_UP`.

Sits on the floor: `seated(M, px, py, s, k, arms)` in `props_bubbles.py`. Hops onto the bed, lifts the pillow, holds the carrot: scene
04 of episode 001.

## Rooms (`rooms.py`)

| View | Shows | Places on the floor |
|---|---|---|
| `schlafzimmer/000` to `schlafzimmer/120` | Bedroom; the camera glides from the whole room to the bed (`glide.LAST`) | `props.on_floor(view, x, y)` and back `props.floor_at(view, px, py)` with view `"room"` (000) or `"bed"` (120) |
| `schlafzimmer/leer` | At the bed, without pillow and carrot: the scene draws them | as above |
| `treppe`, `treppe_zu` | Stairs up; `treppe_zu` once he is behind the post | `TREAD` |
| `spielzimmer/000` to `spielzimmer/221` | Playroom; `glide_playroom.STOP`: wide 0, medium 72, low 120, under 156, think 180 | `pp.place("now", x, y, z)` |
| `badezimmer` | Bathroom | `pp.place("now", x, y, z)` |

- Things that glide along with the bedroom camera: best `glide.Spot(x, y, z)` in metres with `.at(i)` and `.scale(i)` (pixels per metre); for drawn
  outlines `glide.Point(room, bed)` and `glide.Line(room, bed)`, both with `.at(i)`.
- Playroom: `glide_playroom.along(a, b, k)` is the picture number between two stops. Before drawing, set `pp.CAMS["now"]` and
  `props.VIEWS["now"]` to `glide_playroom.CAMS[i]` (`look()` and `run()` in scene 02 of episode 001).
- What he walks behind or moves is not in the room picture, the scene draws it: fire engine and green cube in the playroom;
  mat, duck and drop in the bathroom.

## Props

Drawn with `with P.move((0, 0), (x, y), scale=…): name(P, M)`; the scale is metres per unit times pixels per metre.

- `props.py`: `brick`, `ride_on_car`, `dino`, `fire_engine` (tiny), `playroom` (picture for a bubble).
- `props_playroom.py`: `fire_engine` (big, can be lifted), `dino` (blinks), `ball`, `teddy`, `rings`, `horse`, `train`, `little_car`, `cube`,
  `tower`, `basket`, `rug`, `board_game`, `shelf_toys`, `floor_toys`; paints: `mats`.
- `props_bathroom.py`: `tub`, `tap`, `basin`, `mirror`, `towel`, `duck`, `bath_mat` (can be lifted), `dripping`, `bed_dream`; paints: `mats`.
- `props_bubbles.py`: `cloud(M, k, t, rx, ry, inside, at, tail)` is a thought bubble with any picture inside; `small` (little Pysio in
  it), `juice`, `potty`, `bathroom`.
- **A new prop:** `P.fill(smooth(points, True), M["paint"])` and `P.stroke(points, width, closed=True)`; paints come from
  `wash(name, base, layers)`, all in `inkdraw.py`. Take a prop of similar size as a pattern. The file must be called
  `props_<something>.py`, then `kit.py` notices changes in it.

## Voices (`speech.py`)

`speech.line(__file__, "08-2", start, guess, part)` for Pysio, `speech.narrator("02-1", part, start)` for the narrator; the name is the
line in `script.md`. The guess is `[(from, to, sound)]` in seconds after `start`, sounds `a e i o u m`. Without a recording the
mouth follows the guess, with one and `--voice pl` it follows the voice. Recordings are `voice/<lang>/08-2.mp3`; if ElevenLabs also
delivers the time of every letter, save that as `08-2.align.json` beside it, then the mouth is more exact.

## Old files, not needed for a scene

`scene_drawn.py`, `scene_tree.py`, `scene_camera.py`, `render_scene.py`, `render_drawn.py`, `motion_test.py` are from before the kit (now
scenes 00 and 01 of episode 001). `pysio_rig.py`, `rig_test.py`, `look_test.py`, `test_scene.py`, `render.py`, `render_frames.py` belong to the
rejected 3D figure.
