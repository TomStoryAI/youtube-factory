# Episode 001 — sound effects

All CC0 effects below are from Freesound, found through the Openverse public API
(fetched 2026-12-20 with `node tools/fetch-sfx.mjs 001 --cues work/audio/sfx-cues.json`).
No attribution is required; sources are listed for provenance. Files were
trimmed/faded to cue length, peak-normalized to -3 dBFS, and converted to 48 kHz stereo MP3.

| Cue | Sound | Author | Length | License | Source |
|---|---|---|---|---|---|
| door-click | SmallLatchClick.wav | chewiesmissus | 0.4 s | CC0 1.0 | https://freesound.org/people/chewiesmissus/sounds/213396 |
| ding | bell ding 1.wav | 5ro4 | 1.0 s | CC0 1.0 | https://freesound.org/people/5ro4/sounds/611113 |
| fridge-open | fridge_door_open.WAV | naxxfish | 0.9 s | CC0 1.0 | https://freesound.org/people/naxxfish/sounds/121210 |
| tab-close | Whoosh #1 | Kinoton | 0.5 s | CC0 1.0 | https://freesound.org/people/Kinoton/sounds/427823 |
| heavy-door-thud | Door Open Close Heavy Wooden Hard Loud Creak Seal Theatre | LampEight | 1.2 s | CC0 1.0 | https://freesound.org/people/LampEight/sounds/402465 |
| footsteps | Footsteps on Wooden Floor.aif | ftpalad | 2.5 s | CC0 1.0 | https://freesound.org/people/ftpalad/sounds/119914 |
| wrong-buzz | Wrong Answer Buzzer | -Andreas | 0.3 s | CC0 1.0 | https://freesound.org/people/-Andreas/sounds/650842 |
| right-ding | correct | ertfelda | 0.3 s | CC0 1.0 | https://freesound.org/people/ertfelda/sounds/243701 |
| rubber-stamp | Thump.mp3 | mpuffenbarger | 0.6 s | CC0 1.0 | https://freesound.org/people/mpuffenbarger/sounds/683031 |
| clapperboard | JM_MOVIE_Clapperboard.wav | Julien Matthey | 0.5 s | CC0 1.0 | https://freesound.org/people/Julien%20Matthey/sounds/484323 |

## AI-generated cues (ElevenLabs Sound Effects v3)

The Openverse anonymous search quota (10 searches/day) ran out after the ten CC0 cues above
(HTTP 429, `retry-after` ~24 h), so the remaining four cues were generated on 2026-12-20 with
ElevenLabs Sound Effects (`eleven_text_to_sound_v3`, flow generations listed below). They are
AI-generated assets on the project's ElevenLabs account — no third-party attribution needed.
Processed the same way as the CC0 cues: 48 kHz stereo MP3 (192 kbps), 60 ms fade-out,
peak-normalized to about -3 dBFS.

| Cue | Prompt | Length | Generation |
|---|---|---|---|
| paper-slide | Paper sheet sliding quickly across a wooden desk, soft airy paper whoosh with a light rustle. | 0.9 s | `oJEnuRFGtJiwqje8Sxww` (flow `4XjbkYgTcu4AKhKxVmZc`) |
| tada | Short dry comedic fanfare sting, three bright brass notes resolving to a held major chord with a small cymbal splash, retro 1970s TV jingle, punchy and brief. | 1.5 s | `rMqdUJSqWMy0LMLZBRZ7` (flow `Nj9wALcaXRVfBQ5E7c8c`) |
| pop | Single crisp bubble pop, tight dry mouth-pop transient, short and clean. | 0.5 s | `xsck36XKbx6TZvKcjJqP` (flow `SIBUyKYf7WoDhKCyFipw`) |
| milk-clink | Glass milk bottle clink, two light bright glass-on-glass taps, close-mic, clean and short. | 0.8 s | `9JMxuXYhQmplkdhKgwgP` (flow `8NDFQHIwNoUYripduvLU`) |

None of the inherited pumper-papst cues (organ, choir, shofar, cult-chant, thunder, etc.)
are used in this episode.
