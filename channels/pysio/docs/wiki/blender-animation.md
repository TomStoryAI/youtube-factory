---
type: Workflow Rule
title: Pysio animieren in Blender
description: Wie eine Pysio-Szene animiert, geprüft und gerendert wird — Befehle, Überlastschutz, Regeln für Bewegung und Bild, Fehlerbilder.
tags: [pysio, animation, blender, python, anleitung]
sources:
  - id: look
    resource: repo:channels/pysio/content/bible/look.md
  - id: figure
    resource: repo:channels/pysio/content/bible/pysio.md
  - id: request
    resource: chat:2026-12-22
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T11:10:12Z"
status: draft
---

# How to build a Pysio scene in Blender

> **Approved style (user, 2026-12-22: "THAT IS AMAZING"):** Pysio is a flat ink-and-watercolour **drawing** made in Blender, on a
> still picture of the room. The 3D Pysio was rejected ("very creepy 3d snowman like paw patrol"): do not animate `pysio_rig.py`.

New episode: start with [Neue Pysio-Folge anfangen](new-episode.md). Names of moves, poses, rooms and props: [scene kit](scene-kit.md).
New room: [Räume bauen](blender-rooms.md).

## One folder per scene

`episodes/<nr>/scenes/<scene>/` holds everything of a scene: `script.md` (text and timing, the only source),
`scene.py` (acting), `voice/<lang>/`, `pictures/` (to approve), `preview.mp4`, `clip.mp4`, `old/`, `build/`.
`episode.json` lists the scenes in order. Rooms are shared in `sets/`. Step by step with the user's gates: skill `pysio-szene`.
The commands work on episode 001; **for another episode add `--episode 002`**.

```powershell
cd channels/pysio/tools/blender                       # PowerShell; Git Bash sometimes breaks on long commands here
$py = "..\..\.cache\venv\Scripts\python.exe"
& $py kit.py status                                    # which scene has what
& $py kit.py stills 1 out.jpg 4 aufbruch:4.0,4.3       # single moments (part:seconds) on one sheet
& $py kit.py preview 1                                 # quick rough film of scene 01
& $py kit.py clip 1                                    # finished clip; the last one moves to old/
& $py kit.py film                                      # joins all finished clips
& $py kit.py voice 1; & $py kit.py clip 1 --voice pl   # mouth and sound from the recordings
& $py kit.py texts                                     # writes spoken.*.md from the scenes
& $py test_kit.py
& $py guard.py check -b --factory-startup --python-exit-code 1 -P test_drawn.py
& $py guard.py check -b --factory-startup -P test_moves.py -- PATH\scene.py    # any scene: nothing jumps, no mitten or body flips, no drawing runs into the next
& $py guard.py status                                  # what is free on the computer, how many Blenders run
```

## Never overload the computer (guard.py)

On 2026-12-22 the whole computer went down: black screen, hard reset. A fine render, a preview, single test pictures and
other Claude sessions ran side by side. Every command had its own limit of six Blenders, but nobody counted them together.
One Blender needs about 1.6 GB of graphics memory (the card has 8) and 2 to 2.5 GB of memory, even for a rough preview.

- **Every Blender starts through `guard.py`** (`kit.py` does it by itself). `blender.exe` is never started directly; a hook
  (`.claude/hooks/render-guard.mjs`) blocks it in Claude Code.
- At most two Blenders render on the whole computer, however many terminals are open. The others wait in line, so it is
  safe to hand in several jobs at once.
- A Blender only starts if enough memory and graphics memory is free. It has low priority and a hard limit for CPU and
  memory. If the computer still gets full, it is stopped and tried again; finished pictures are kept.
- `guard.py check ...` is for scripts that render nothing: they do not have to wait for the renderers.
- After a crash: `check_layers.py --remove` finds room pictures that were rendered empty; `kit.py` makes them again.
- The numbers stand at the top of `guard.py`. Check: `test_guard.py`. Do not raise them to be faster.

**Only changes are rendered.** Room, Pysio and foreground are separate layers. Every picture of Pysio is stored under a
fingerprint of all lines, places and colours in it. To prove that a rebuild changes nothing, compare the fingerprints
before and after (2,000 pictures in about 20 seconds) instead of looking at clips.
Recorded render times: [Neue Pysio-Folge anfangen](new-episode.md).

## Making him move

The clips have 60 drawings per second (user, 2026-12-30: "richtig schön smooth", the test in 60 was "mega"; before that 30, 24 and 12). Every one is
really drawn. The quick preview shows only ten a second, so it always looks bumpier than the film: say so when you show it. The number stands only in
`parts.py` (`RATE`). After a change of it the camera paths of bedroom and playroom need a picture for every new step: `plate_move.py`, `masks_ready.py`,
`plate_playroom.py` keep the pictures that exist; the old ones have to be given their new numbers first (from 30 to 60: twice the number in the
bedroom). Fine render: ten seconds of one figure took about ten minutes (600 pictures).

No hard starts and stops (user: "richtig schön smooth"). `timing.tr()` rounds every key of a table by itself (`SOFT`, .045 s), except the first and the
last key, so that parts join: a move that begins at the first key or ends at the last one needs a still key before or after it. Flights use
`timing.push()`, feet leave and touch the floor with `moves.lift()`, and a value with a border goes through `moves.limit()`, not through `min()` and `max()`.
Never let a sign decide where he is: `1 if c >= 0 else -1` threw him to the other side in one picture when he was in profile.

How a moving part is made: write the timing tables, look at a sheet of at least six pictures per second for every move of hands, arms and
blankets (one picture every two seconds hides the worst faults), run the checks, then show the preview, then render the clip. `poses.py` holds the approved pictures: after changing it, render them again and compare
pixel by pixel, the difference must be 0.

| What you see | Cause | Fix |
|---|---|---|
| A hand is somewhere else from one drawing to the next | New pose starts without the old one | Let the new move start from the held pose (`Body.held`) |
| Mitten is twisted or flips over (user, in every scene of 001) | Thumb side was switched by hand, and the direction went through zero on the way up | One mitten that rolls (`ps.natural`); directions turn on the outer side (`timing.mix`). Set nothing by hand |
| One hand turns round by 180 degrees on the way to his face (user) | It made a detour on the outer side (`SIDE`) | One hand to the face goes past his belly: pass `BEFORE_R`, `where="front"` all the way. `SIDE` is only for both arms up or out |
| Getting up looks wrong: loose mittens on the blanket, or arms stiff at his body (user, twice) | Hands had nothing to do with the movement | He pushes himself up: both hands stay where they lean (`Body.held` at a fixed picture point), the arms get straight, half-way a short rest; the blanket covers his belly until he sits |
| His hat sits askew when he goes to the left (user) | The hat was drawn for a face that looks to the right | `ps.hat` mirrors it, on the way it is level |
| He seems to pull his hand behind him on the stairs (user) | The mitten held the rail behind him | `climb` reaches forward first, then he comes up to his hand; the arm is painted before the body (`ahead`) |
| Something flat looks strange (dinosaur under the engine, user) | A sitting drawing was only squashed | Draw a second pose with the same points and blend (`dino(..., low)`) |
| He moves things with the edge of his hand (user, in every scene) | The mitten was only laid on the thing from the side | Three hands: flat (`roll` 1 or -1, thumb on top) to push, `grip=1` (fist) to take an edge, and palm behind the thing with the thumb before it (`ps.mitten(..., "thumb")` on a higher page) to carry. Big things with both hands |
| A foot suddenly appears when he leaves the bed (user) | The feet were partly behind the bed and had another shape | Both feet lie there before the blanket goes (third entry of `feet`, 0 to 1) |
| He walks forwards and suddenly backwards (user) | Front and back were two drawings with nothing between | `waddle()` turns him along his way (`ac.turned`) |
| A turn still looks like a cut | More than about 12 degrees from one picture to the next | `linger(t, begin, end, more)` around the time: he slows down while he turns |
| Both mittens lie on his back while he turns | The arm on his far side was painted over the belly | `ac.turned` draws it before the body (`FAR`) |
| A line of the mat runs over the duck, the rug over the game (user) | Every stroke lies a little higher; hundreds of strokes grow into the next drawing | Smaller `P.step` for drawings with many strokes; `test_moves.py` reports it |
| A toy suddenly appears or is gone (user) | It was only drawn while it was needed | Draw it in every part of the scene, half hidden if need be |
| A thing under a mat lies on top of it, or a line from behind runs over the colours (duck, user, twice) | Everything was painted in one go: first all colours, then all lines | Paint it strip by strip from far to near, every strip with its own lines, on two pages: what covers the thing after it, what it covers before it (`bath_mat(..., over)`). The thing keeps its size |
| Things on the bed slip while the camera glides (user) | Two different outlines were blended | One middle point and one size (`Point.at`, `Point.size`), the shape stays |
| A long quiet shot feels too long (user) | Nothing moves while the narrator speaks | Let the camera look at what he talks about |
| He floats along the edge of the bed while the camera glides (user) | The seat was placed by hand in both views, on two different spots of the bed | A real place in metres: `glide.Spot(x, y, z)`; top of the mattress z = .40, edge y = .08. His belly lies on the mattress, the feet hang down before the bed, `ac.dent` under him |
| The hop on the bed looks like flying (user) | He flew in a high bow to a place in the air | Back to the bed, hands on the mattress, a low hop, landing on his bottom, two small bobs, the feet swing after |
| A pillow looks like a rag that sticks to the bed (user) | The picture was bent up at one side | It is cut out as a stiff thing that follows his two hands (`cushion_at` in scene 04): it lies still until the back of his hand hits it (`SWING`, `HIT`), then it flies as a whole |
| Colours shine through a thing that lies before him | See-through paint (cheeks, stripes) is sorted by the place of the object, not of its points | Set `ob.location.z` |
| A gap between hat and head | Only the hat was mirrored | The head goes over into its mirror image too (`ps.head_out`) |
| A foot lies next to him | Step too long for a figure without legs | Short steps, `ahead` in `Way.feet()` |
| Sharp elbow when the hand is close | Arm has a fixed length | `held(..., soft=True)` shortens it a little |
| Arm runs through a thought bubble | Bubble lies on top | Let the bubble go before the arm goes up |
| Cut between two similar views of the same room feels like a new scene (user) | Same room, same moment, other picture | No cut: let the camera glide (`glide.py`) |
| Walk looks like running or strange (user) | Short fast steps, body leaned away from the standing foot | Half a second per step, the body rolls over the foot that carries him; head and scarf come a little later |
| Blanket shrinks like a balloon, or flies over his legs like a page (user) | One outline turned into the other; or it was folded over from below | He pushes it together with the open palm (`push_aside` in scene 01): the palm lies on its edge, folds appear, the far side stays |
| A thing in his hand cannot be seen | Mitten and arm lie over it | Draw it on top of the mitten, as if in his palm (`page(..., 3.50)`) |
| Foot of the bed covers him although he walks in front of it | Foreground layer lies on top | `under=lambda t: True` in `Part` |
| Window bar covers his face from outside | He stands in the middle of the window | Put him into one pane |
| Pupils leave the eyes (user) | Gaze too far | `face()` keeps them inside; checked by `test_drawn.py` |
| Shoulder turns over the body, hand lands behind the scarf (user) | The arm changed its place between behind and before the chest during the move | One soft tube without a line at the shoulder (`poses.arm`), always before chest and scarf |
| Thumb goes through the carrot (user) | Only the thumb was drawn before the thing, the palm behind it | Close the fist (`grip=1`) before the thing; the thing lies between body and mitten |
| A strange stroke at the top right of his face when he looks to the left (user) | A piece of his brow stuck out from under the mirrored hat | `face(low=...)` moves that brow down; crop the head and look at it large |
| A thing suddenly lies before him (user) | It changed its layer while he took it | Let it move on one side of him all the time (the pillow flies behind him) |
| Blanket slides while the camera zooms (user) | Its two places were set by hand | One real place in metres: `glide.Spot`, `.at(i)` and `.scale(i)` |
| On the stairs the rising hand goes behind his scarf and his cheek (user, 2027-01-01) | The forearm swung inwards, and `turned()` paints scarf and head after the arms | `moves.raised_beside`: up on the outside, the arm looks shorter half-way because it points to us, and he leans away from the door post |
| Shoulder cuts off the edge of the scarf (user) | The whole arm was painted after the scarf | `acting.around_scarf`: upper arm, scarf, then forearm and mitten |
| Mat runs over the duck's head (user) | The lifted mat was lower there than the duck is tall | `DUCK_AT` further from the fold |
| Getting up looks odd, he holds the blanket (user) | Too many small actions of the hand | He sits up with the blanket on his belly; then his right hand comes out, taps the edge once, the blanket slides, and the hand goes on into the stretch (`TAP`, `SLIP` in scene 01) |
| It looks as if he had a thumb on both sides of his hand (user: nose, thinking) | The thumb stands off and is as big as the fingers | `tuck=1`: we see the back of the hand, the thumb lies behind it. Thinking: `THINK`, the open hand at his cheek |
| His hand disappears before his face or on the fire engine (user) | A red mitten on the red scarf or on red paint: only the white stump of the arm is left | Lay it on another colour: on the white cheek (`THINK`), under the black wheel |
| A white shoulder covers the thing he holds before his chest (user: cup) | The whole arm was painted after the thing | `part="upper"` before the thing, `part="fore"` after it |
| Lifting looks odd although the hand is closed (user: engine, mat) | A fist at an edge does not carry anything | Open palm under the thing, thumb hidden (`tuck=1`), elbow hangs down; the thing stands on the hand or leans on it |
| The scarf shrinks to a thin red strip when he walks (user) | Its ends went round the neck at once | `dp.scarf`: up to a side view the ends stay before his chest and keep their width |
| The blanket lies over the bedpost when he passes before the bed | Then no mask of the bed hides its end | `props.bed_pile()`, it stops at the post |
| The blanket crumples when it is pushed (user) | The outline of the lap was blended into a heap | `props.bed_blanket(p)`: one cloth, only its length gets shorter |
| An arm seems to appear out of nowhere at his face (user) | The upper arm lies white on the white chest | Elbow well away from the body (x about 685) |
| Lifting looks skewed (fire engine, mat, user) | Elbow above the hand, or the arm squashed because he stands too close | Stand so far away that the arm is seen; hand in line with the forearm, elbow hangs down (`bend` 1 for R); closed hand on its own page before the thing |
| His hand twists suddenly when he gets up, lands, stops walking (user) | The thumb changed its side of the hand with the direction of the fingers | `ps.natural`: the thumb keeps its side, below the hand before his body; `test_moves.py` measures twists over 0.2 s |
| Lifting looks like "a bad 180" (user) | The elbow was bent to the other side during the lift | `bend` keeps its sign from the grip to the top; the hand comes down in line with the arm |
| An arm folds up when it goes from hanging to his face | Straight blend from down to up | Over `WIDE_*` (`"in"`), then `SIDE_*` (`"lin"`), about 1.1 s in all |
| His hands still look twisted although every rule for the thumb is kept (user) | A thumb slides round the hand whenever the hand turns | **No thumb at all** (user's idea, 2026-12-29): the same mitten from every side. Rows above about the thumb are history |
| A third arm on his back while he turns away or comes back | Seen exactly from the side, the near arm hangs in the middle, while the head already shows its back | `ac.arms_with(look)`: the arm passes the middle quickly, together with the change of the head |
| A hand disappears for some pictures | It passes behind a bed post, a door post, a thought bubble or his own body | Path above or beside the thing; first past the door post, then to the rail (`grab` in `climb`); a bubble bursts the moment he touches it, strokes behind him |
| A hand jumps from behind a thing to the front in one picture | `under=` switches while the hand is behind that thing | First lift the hand clear of it, then switch (`LIFTED_R` in scene 01) |
| The blanket covers the bed post while `under=` is on | Its end was drawn on behind the post | `pile()` in scene 04 ends exactly at the post in every view; then `under=` may change at any time |
| Elbow flips over while the arm goes up | `mix()` of two arms moves elbow and wrist in straight lines, the forearm shrinks and folds through | Swing the arm round shoulder and elbow: `moves.raised` |
| A window bar cuts his mitten off on every bounce | He stands behind the bar | Make him so small that all of him, hands and hat, fits into one pane (scene 05) |
| Hands flip when they go from hanging to raised | The way over `SIDE_*` turns the fingers half round in a fifth of a second | Over `WIDE_*`, at least .6 s in all; `test_moves.py` measures "hand turn" (limit 125 degrees in 0.2 s) |
| White flicker beside the carrot in bed (user) | Its shadow patch lay partly on the dark headboard, there it is a pale streak; the glow was a dirty cloud on the wood | Shadow only on the sheet; no glow, only a few slowly twinkling stars |
| A sentence comes much too early | `speech.line` without a clock counts from the first part of the scene | Name the part as the last argument; listen to the trial voices once |
| `test_moves.py` says "hand R" for both hands | Shoulder points are no longer the constants | Pass `name=side` to `ps.arm` |

Rules: show stills before moving anything. Same line, same swing: every part resets its random numbers, otherwise lines
flicker from drawing to drawing. Tightly bent arms are drawn as upper arm plus forearm. Lying is its own drawing;
standing and walking he can be seen from every side (`ac.turned`).
Things on the floor have **one** position in metres (`TOYS` in `props.py`); place and size in each picture are computed
from the camera (`on_floor`). Never place a toy by hand in a single picture: the user noticed the car moving between shots.
Arms are plump and soft like patted snow, not thin tubes (user request).

## Acting rules

- Before a big move, a small one the other way. Fast in, soft out. The head leads, bobble and scarf come last.
- A hold is never frozen: breathing always runs, plus a blink every 1–3 s.
- He turns to the viewer now and then, otherwise a walk through the room is only seen from behind.
- Feet stand still while they carry him; on the stairs every step lands in the middle of a tread.

What the user corrected in earlier versions (still applies):

- **He bends, he never stretches.** The three balls stay round and on top of each other; he only tips forward.
- **An arm never reaches across his body.** It vanishes behind the scarf or shows a cut-off shoulder. He uses the arm next
  to the thing, drawn from behind the chest (`where="mid0"`); the other one hangs at his side. If that does not reach, move him.
- **He keeps his size within a shot**, and the camera stands still unless the story needs it to move.
- Fit the figure to the furniture: head on the pillow, body along the mattress, size right for the bed.
- Nothing moves by itself. Blanket and props move only while a hand or his body moves them.
- Show what he looks at.
- When he goes to another floor, he must visibly take the stairs. The playroom is upstairs.
