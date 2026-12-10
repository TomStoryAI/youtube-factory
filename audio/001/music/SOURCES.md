# Episode 001 — audio sources and licenses

## Music bed — `organ.mp3`

- **File:** `audio/001/music/organ.mp3` (58.0 s excerpt, source 14:05–15:03 — a consistently loud section, 1 s fades, 192 kbps, 48 kHz stereo)
- **Work:** Felix Mendelssohn Bartholdy — Organ Sonata in B-flat major, op. 65 no. 4
- **Recording:** Wolfram Syré, Hauptwerk digital organ ("Organ Repertory")
- **Source:** https://commons.wikimedia.org/wiki/File:Mendelssohn_organ_sonata_B-flat_major_op._65_no._4_Wolfram_Syr%C3%A9.mp3
- **License:** Public domain (composition and recording) — Wikimedia Commons
- **Retrieved:** 2026-12-10
- **Mix level:** −12 dB under the VO, sidechain-ducked

No attribution is required for public-domain works, but the source is recorded here for
provenance. To swap the bed, replace `audio/001/music/organ.mp3` with any 48 kHz file of at
least 58 s; the mix pads/trims it to the episode length.

## Sound effects — `audio/001/sfx/*.mp3`

Sourced separately: all eight cues are CC0 from Freesound via the Openverse public API.
See `audio/001/sfx/SOURCES.md` for the track list, authors, and licenses. Files are trimmed,
faded, peak-normalized to -3 dBFS, 48 kHz stereo.

Cues used in the manifest: `grunt` (02), `choir` (04), `slap` (05), `sizzle` (06, 07),
`footsteps` (09), `bass-drop` (18). The two water/rain cues (`thunder`, `flood`) were removed
from the mix on request. Regenerate with `node tools/fetch-sfx.mjs`.

## License summary

| Asset | License | Attribution |
|---|---|---|
| organ.mp3 | Public domain | Not required |
| sfx/*.mp3 | CC0 1.0 | Not required |
