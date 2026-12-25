---
type: Playbook
title: Making a film
description: From the idea to the upload for Unfolded Wrong, Paper Mishap and Clay Thieves.
tags: [production, animation, sound, upload]
sources:
  - id: render
    resource: repo:channels/unfoldedwrong/tools/blender/render.py
  - id: episode
    resource: repo:channels/unfoldedwrong/tools/episode.mjs
  - id: foley
    resource: repo:channels/unfoldedwrong/tools/audio/foley.mjs
generated:
  by: claude-code
  at: "2026-12-25T21:45:00.000Z"
status: active
---

# Making a film

## Steps

1. Trend check first (`npm run trends`), then the idea: one situation, one twist, clear without sound.
2. Write `tools/blender/e<id>.py`. Look at single pictures: `render.py <channel> <id> stills 0,2.5,7`.
3. `render.py <channel> <id> film` makes all pictures, closes the loop and writes `build/film/<id>/sheet.jpg`. Look at the whole sheet.
   Pictures that exist are kept, so after a change delete only the ones that changed.
4. Beats, sounds, tune, title and tags go into `content/films.json`; `episode.mjs <id>` writes plan, sounds and texts.
5. `episode:timeline`, `episode:build` (checks format, loudness and loop), `episode:release`.

## What we learned

- **Too wide is the most common mistake.** Look at the sheet at thumbnail size: if the joke cannot be seen there, go closer.
- **The loop needs a plan.** The last second must lead back into the first picture. `render.py` copies the first picture over the last twelfth
  of a second only if both are already alike; "LOOP JUMPS" is a real mistake in the film.
- **At the loop point nothing may blink.** Two clay films failed because one figure closed its eyes in the last or first picture.
  Clay also gets new fingerprints four times a second, so `render.py` compares the step over the loop with the steps next to it.
- **Check every prop for a brand.** A red high-top shoe with a star looked like a real product and had to be drawn again. Own colours, own shape.
- **Pictures go straight to ffmpeg** (`format.frames`). Remotion took 150 s instead of 15 s and made the last picture softer than the first.
- **Sounds are computed** (`foley.mjs`), so there are no rights to clear. Level them by the loudest 100 ms, not by the peak; long tones
  (slides, drill, creak) need less. Look at waveform and spectrum: once the music was silent and nothing complained.
- **Render time:** paper about 5 minutes, clay about 10 minutes per film when nothing else runs. Only through the overload guard.
- **Several channels in one Chrome:** `youtube-profile.mjs --switch-only` makes the right channel active before an upload.
