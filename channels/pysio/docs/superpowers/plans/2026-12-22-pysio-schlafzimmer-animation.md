# Pysio — episode 001, drawn animation: state and next step

Handover, 2026-12-22. How to work: `docs/wiki/new-episode.md`.

## Newest state (2026-12-22, afternoon): the whole episode, silent

All six scenes are animated (`episodes/001-…/scenes/00` to `05`): tree, bedroom, playroom, bathroom, carrot found, ending.
Each has a finished `clip.mp4`; `kit.py film` joins them to `film.stumm.mp4`. The user wanted to review everything only at
the end. **Next:** the user's review, then voices (recordings into `scenes/<scene>/voice/<lang>/`, `kit.py voice`, `kit.py
clip <scene> --voice pl`), then sound. Paid generation only after the user has agreed to the cost.
Rendering goes through `guard.py` since the computer crashed; see `docs/wiki/blender-animation.md`.

---

# Older handover about the bedroom (finished, not needed for work)

## Approved by the user

- **Figure style:** flat ink-and-watercolour Pysio drawn in Blender ("THAT IS AMAZING"). No 3D figure ("creepy, like
  paw patrol"), no Gemini or other image generator.
- **The ten key pictures** ("perfect"): `episodes/001-…/work/art/schlafzimmer-aufstehen/keyposes/uebersicht.jpg`.
- The user's wishes in them: scarf already on in bed, red ride-on car, scattered bricks and dinosaur, two thought
  bubbles (carrot, then playroom with "Hmm..."), plump soft snow arms, toys at the same spot in every shot.

**Movement:** the user is fine with `look-test/bewegungstest.mp4`: calm, like a classic cartoon.

## State after the animation session (2026-12-22)

Second version after the user's feedback: scene 0 (zoom into the Christmas tree) plus the bedroom, silent, 24 drawings per
second: `out/scene_bedroom.mp4`; first version `out/scene_bedroom_v4.mp4`; single parts `out/teil_<name>.mp4`; overview of
the in-between drawings `keyposes/zwischenbilder.jpg`. The rejected 3D version is `out/scene_bedroom_v3.mp4`.
Acting and timing: `tools/blender/scene_drawn.py`. **The user has not judged the finished film yet.**
Open: real voices (move the syllables in `TALK` to them), sound. The table below is the plan the film follows.

## The scene plan (script beats 02 to 05), silent

| Part | Picture | What happens |
|---|---|---|
| Room | 01 (view `room`) | He sleeps, blanket breathes, snow falls outside; time to find the carrot |
| Bed | 02, 03 (view `bed`) | Closer; eyes open, blink, sits up, yawns and stretches, blanket slides to his lap |
| Nose | 04, 05 | Pats left cheek, right cheek, both; mitten to the empty nose spot, worried, quick pats |
| Question | 06 | Wind-up, shock, carrot bubble pops up: "Hm? ... Gdzie jest moja marchewka?!"; then to us: "Czy wy widzieliście moją marchewkę?!" |
| Idea | 07, 08 | Mitten to the chin, playroom bubble: "Hmm... może jest na górze? W moim pokoju zabaw!"; beams, points up, bubble pops |
| Off | 09 (view `room`) | Blanket aside **by his hand**, hops off the bed, waddles towards the door |
| Stairs | 10 (view `stairs`) | Seen from behind, step by step up, hand on the rail, until out of sight |

Mouth moves to the planned length of the lines (`script.md`), to be adjusted once real voices exist.

Was still to draw or build (done):
- in-between drawings: getting up from lying, sitting on the edge of the bed, hop, walk cycle, climbing cycle
- neater fir trees in the window (they are still 3D and jagged)
- the plates have no snowfall; add drawn flakes outside the window

Order: block the poses and show a contact sheet, then the moving clip in parts, then the full clip. Show the user early.
Replace `out/scene_bedroom.mp4` (still the rejected 3D version) only with the new full clip; keep the old one as v3.

## Technical notes

- Render: `render_drawn.py poses|motion` (about 1 and 2.5 minutes). `motion_test.py` shows how a moving part is built:
  timing tables, `draw(t, M)`, only the figure is redrawn per drawing.
- `poses.arm()` switches to a two-piece arm when the elbow is folded below 70 degrees. Check that this does not pop in motion.
- Room pictures come from `plate.py` and the 3D set (`blender/scene_bedroom.blend`); they are finished in `plates/`.
- `qa.py` reports "frozen_steps" for drawn clips. That is expected: every drawing is held for two frames.
- Git Bash sometimes fails here with "false || { ... No such file"; use PowerShell or the file tools then. Long scripts: write a file.
- Nothing is committed yet. Old art and tools: `archive/pysio-2026-12-22/` (local only).
