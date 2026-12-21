# Episode 002 — sound effects

All effects are CC0 (Creative Commons Zero) from Freesound, found through the Openverse
public API. No attribution is required; sources are listed for provenance. Files were
trimmed/faded to cue length, peak-normalized to -3 dBFS, and converted to 48 kHz stereo MP3.

| Cue | Sound | Author | Length | License | Source |
|---|---|---|---|---|---|
| record-scratch | record_scratch.wav | ludvique | 0.4 s | CC0 1.0 | https://freesound.org/people/ludvique/sounds/71853 |
| ding | bell ding 1.wav | 5ro4 | 1.0 s | CC0 1.0 | https://freesound.org/people/5ro4/sounds/611113 |
| shop-bell | Ryuuzan_shop_door_bell00.wav | ryuuzan | 0.9 s | CC0 1.0 | https://freesound.org/people/ryuuzan/sounds/192761 |
| checkout-beep | Supermarket Ambience | HECKFRICKER | 0.4 s | CC0 1.0 | https://freesound.org/people/HECKFRICKER/sounds/656450 |
| pencil-tick | Pencil Writing on Paper | elliotlp | 0.8 s | CC0 1.0 | https://freesound.org/people/elliotlp/sounds/277312 |
| stopwatch-click | Analog Stopwatch Winding | Kinoton | 0.5 s | CC0 1.0 | https://freesound.org/people/Kinoton/sounds/353108 |
| jingle-bells | Sleigh bells hit | Selector | 0.9 s | CC0 1.0 | https://freesound.org/people/Selector/sounds/369506 |
| coin-ching | coindrop1.wav | jmaimarc | 0.8 s | CC0 1.0 | https://freesound.org/people/jmaimarc/sounds/19778 |
| spring-boing | Boing Spring Mouth harp downward 1.wav | pan14 | 0.8 s | CC0 1.0 | https://freesound.org/people/pan14/sounds/334031 |

## AI-generated cues (ElevenLabs Sound Effects v3, 2026-12-21)

Three cues were generated on 2026-12-21 with ElevenLabs Sound Effects
(`eleven_text_to_sound_v3`, 1 generation each) because they are bespoke sounds
(music-box loop, a fresh tada sting, bubble-gum pop). AI-generated assets on the
project's ElevenLabs account — no third-party attribution needed. Processed to
48 kHz stereo MP3 192 kbps, leading silence trimmed, 60 ms fade-out, peak-normalized
to about −3 dBFS.

| Cue | Prompt | Length | Generation |
|---|---|---|---|
| music-box | Short vintage music box melody, gentle metallic tines, simple looping lullaby-like arpeggio in a major key, original neutral tune (not a known song), close-mic, dry, no vocals, about 4 seconds, feels like a small loop repeating. | 4.0 s | `W57hNMrpbx9YevJfyoQQ` (flow `cGRbgfYrI38QFSgwufxC`, session `EwzzMzcZN0Hpo9g7Oers`) |
| tada | Short dry comedic fanfare sting, three bright brass notes resolving to a held major chord with a small cymbal splash, retro 1970s TV jingle, punchy and brief, about 1.5 seconds. | 1.5 s | `94FpMT6ETUsdKWEQXCq2` (flow `nupkTCayYENEHDEGiJd8`, session `25EVCHW903ueJ3rxDdJ4`) |
| gum-pop | Single crisp bubble-gum bubble pop, tight dry mouth-pop transient, short and clean, about half a second. | 0.5 s | `zYbAhHqUHGA3bGKSaKhE` (flow `k13tROOniyAdYpba5Onh`, session `S1oiIE0n7dQwgdhMlzuP`) |

Loop-seam cues: `record-scratch` + `ding` are used in both S01 and S11 exactly as in
episode 001's `door-click` + `ding` loop seam. None of the inherited pumper-papst cues
(organ, choir, shofar, thunder, shimmer, etc.) are used in this episode.

**Mix changes 2026-12-21 (user feedback):** `tada` (S09) and `spring-boing` (S08) were
removed from the mix; `music-box` (S07) was lowered by 10 dB to −18 dB. The `tada.mp3`
and `spring-boing.mp3` files stay in this folder as spares but are not referenced by
`plan.json` / `episode.json` any more (10 cues active: record-scratch, ding, checkout-beep,
shop-bell, pencil-tick, stopwatch-click, jingle-bells, coin-ching, music-box, gum-pop).
