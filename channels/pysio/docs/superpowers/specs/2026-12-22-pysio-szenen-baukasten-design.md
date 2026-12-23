# Pysio — scene kit and one folder per scene (design)

2026-12-22. The user asked for: quick previews, rendering only what changed, a library of Pysio's moves, mouth movement
from the real voice, and per episode "a nice structure of each scene: the voice, the scripts, the videos".

## One episode

```
episodes/001-gdzie-jest-moja-marchewka/
  episode.json              title, languages, scenes in order, how one scene passes into the next
  script.md                 overview: story, rules, table of scenes (the text itself lives in the scenes)
  spoken.pl.md / .de.md / .en.md    all lines in order, written by `kit.py texts` from the scenes, never by hand
  film.pl.mp4 / film.de.mp4 / film.stumm.mp4        the joined film (local)
  scenes/
    00-weihnachtsbaum/      beat 01
    01-schlafzimmer/        beats 02-05
    02-spielzimmer/         beats 06-07
    03-badezimmer/          beat 08
    04-kueche/              beat 09
    05-karotte-gefunden/    beats 10-11
    06-abspann/             beat 12
```

## One scene

```
  script.md       picture, shots, lines in all languages with their planned time. THE source for text and timing.
  scene.py        the acting (timing tables), built from the shared moves
  voice/<lang>/<line>.mp3    recordings (local) and <line>.json (when which sound is spoken; in git)
  pictures/       key pictures and overviews to approve (local)
  preview.mp4     quick rough version (local)
  clip.mp4        finished clip, silent (local); clip.<lang>.mp4 where the mouth differs
  old/            earlier versions that were shown to the user (local)
  build/          rendered layers; may be deleted at any time (local)
```

Order of work in every scene, with the user's OK between the steps: script → key pictures → preview → clip → voice.

## Shared by all scenes

- `sets/<room>/`: room pictures and masks (local, can be rendered again) of a room; used by every scene in that room.
- `tools/blender/`: drawing, figure, moves, props, renderer.
  - `moves.py`: breathing, blinking, talking, waddling along any way, turning, hopping, climbing, holding things, usual arm poses.
  - `kit.py`: the one command for everything (`preview`, `clip`, `stills`, `film`, `texts`, `voice`, `status`).

## Render only what changed

Every picture is put together from layers: view out of the window, snow, room, toys / Pysio and what he moves / things in
front of him / paper border. Room layers exist once per camera position. Pysio's layer is stored under a fingerprint of
everything that is drawn in it (shapes, places, colours). Same fingerprint, same file: held pictures are rendered once and
after a change only the changed pictures are rendered again. Layers are blended in linear light, as Blender does it.

## Preview

Half as many pictures per second, small, few samples, same layers and same acting code. Aim: one scene in about a minute or two.

## Mouth from the voice

A line of the script has a name (`06-1`). `scene.py` says when it starts, not how the mouth moves. The mouth comes from
1. the timing of the recording that ElevenLabs delivers (letters with times), else
2. the recording's loudness together with the syllables of the text, else
3. the syllables of the text spread over the planned time (as today).

## Not changed

Look, approved pictures, acting of the bedroom. The bedroom rebuilt from the kit must look like the current film.
Nothing outside `channels/pysio` is touched.
