---
type: Workflow Rule
title: Neue Pysio-Folge anfangen
description: Einstieg für jede neue Folge — was wann lesen, Ordner anlegen, was wiederverwendbar ist, bekannte Lücken, Lehren und echte Renderzeiten aus Folge 001.
tags: [pysio, episode, anleitung, einstieg]
sources:
  - id: kit
    resource: repo:channels/pysio/tools/blender/kit.py
  - id: episode-001
    resource: repo:channels/pysio/episodes/001-gdzie-jest-moja-marchewka/script.md
  - id: request
    resource: chat:2026-12-22
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T09:12:37Z"
status: draft
---

# Start a new Pysio episode

Read this page first, then only what the current step needs. Do not read the code of the kit to find out what it can do:
the [scene kit](scene-kit.md) page lists it.

## What to read, and when

| Step | Read |
|---|---|
| Any work on Pysio | this page and the skill `pysio-szene` (order of work, the user's gates) |
| Story and script | `content/bible/tree-house.md` sections 3 to 5 and 7 (rooms, continuity); `content/bible/pysio.md` "Design details" and "Movement and continuity rules" |
| Acting of a scene | [Pysio animieren in Blender](blender-animation.md) (commands, rules, faults) and [scene kit](scene-kit.md) (moves, poses, faces, rooms, props) |
| An example | `scenes/03-badezimmer/` of episode 001, the shortest scene that plays in a room |
| A room we do not have yet | [Räume bauen](blender-rooms.md), `content/bible/look.md` |
| Voices | `content/voice.md` for the cast (still open); where the files go: skill `pysio-szene` |
| Why something was decided | [Produktions-Pipeline](production-pipeline.md): history, not needed for work |

**If texts contradict each other about the method, this wiki wins over the bible.** Pysio is the flat drawing. Sentences in
`pysio.md` and `look.md` about "the Blender rig" or "Pysio are 3D models" are older than the user's decision. Beat numbers in the
bible ("nose off in Beats 02–10") belong to episode 001 only.

## Set up the folder

```
channels/pysio/episodes/<nr>-<slug>/
  episode.json                    number, title (pl, de AND en), languages, scenes in the order of the film
  script.md                       overview: story, rules, table of scenes
  scenes/<NN>-<name>/script.md    text and timing of the scene
  scenes/<NN>-<name>/scene.py     acting: PARTS = {name: Part(...)}
```

`episode.json`; `dissolve` is the soft cross-fade into the next scene in seconds, leave it out for a cut:

```json
{"number": "002", "title": {"pl": "…", "de": "…", "en": "…"}, "languages": ["pl", "de"],
 "scenes": [{"folder": "00-…", "title": "…", "dissolve": 0.8}, {"folder": "01-…", "title": "…"}]}
```

- **Every `kit.py` command needs `--episode 002`.** Without it the kit works on episode 001.
- The number of a scene is the first two digits of its folder.
- Spoken lines are found by their form: a heading `## Beat 03 …`, below it table rows `| **PYSIO PL** | text | time |`
  (`PYSIO` or `NARRATOR`; `PL`, `DE` or `EN`). The second PL line of beat 03 is called `03-2`. Every language needs the same lines in
  the same order, and a beat number is used only once in an episode.
- `kit.py texts --episode 002` writes `spoken.*.md` and prints how many lines each language has: PL and DE must be equal.
- Films, recordings, `build/`, `pictures/` and `old/` are already kept out of git.

## What is there already

- **Rooms:** bedroom (camera glides between the whole room and the bed), stairs, playroom (camera glides between five stops),
  bathroom, the tree from outside. A room view that was rendered once is used again and costs nothing.
- **Not built:** kitchen (script idea: `channels/pysio/episodes/001-gdzie-jest-moja-marchewka/later/kueche.md`), hallway, drawing corner.
- **Pysio:** stands, sits, lies in bed, seen from behind; walks, hops, climbs, talks, yawns, thinks, laughs; with and without nose.
- **Opening and ending:** scene 05 of episode 001 shows how a scene uses the tree drawing of scene 00 again.

## Known gaps in the code

Look at these before planning a scene around them. They are limits of today's code, not rules of the story.

- **His nose while walking:** `waddle()` always draws him without the carrot. `ac.front()` and `ps.head()` can draw it (`nose` in
  the face), but when he turns his head (`turn`) the carrot does not turn with the face.
- **The carrot under the pillow** is drawn in every bedroom view. The only view without it, `schlafzimmer/leer`, has no pillow either.
- **Toys** lie at the same places in every scene: `TOYS` in `props.py`, `FLOOR` and `SHELF` in `props_playroom.py`.
- The bedroom camera is in `sets/schlafzimmer/glide/cams.json`, written by `plate_move.py` together with the room pictures.
- `test_kit.py` and `test_drawn.py` only look at episode 001. For new scenes use `test_moves.py`.

## Lessons of episode 001

- **Pictures first, movement second, fine render last.** The 3D figure was thrown away after a whole scene had been animated with it.
- The user waived the gates in between for the end of episode 001. That was for that film only.
- **Show the film.** The user judges by looking and answers with a time and a wish.
- **Every room change needs a reason** that Pysio says aloud.
- One room, one moment: no cut between similar views, the camera glides. Things stay where they are: places in metres.
- Two Blenders at a time for the whole computer ([why](blender-animation.md)). Fine renders are waiting time.

**Times that `kit.py` printed on 2026-12-22** (two Blenders at a time, other jobs partly running beside them):

| Job | New pictures | Drawing | Putting together |
|---|---|---|---|
| First preview of scene 03 | 277, and 1 room view | 162 s, plus 59 s planning | 17 s |
| Clip of scene 04 | 697, and 1 room view | 1766 s | 390 s |
| Clip of scene 05 (draws everything itself) | 360 | 1036 s | 67 s |
| Clip of scene 02, only its room was missing | 169 room views | 1492 s | 337 s |
| Clip of scene 01 after a small change | 79 | 297 s, plus 79 s planning | 560 s |
