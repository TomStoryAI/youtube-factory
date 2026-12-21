# Deep Build Lab — sound effects sources

All five cues were generated with ElevenLabs Sound Effects (`eleven_text_to_sound_v3`) through the ElevenLabs MCP on 2026-12-21, converted to 48 kHz stereo MP3 192 kbps and peak-normalized to -3 dBFS.

| Cue | Prompt | Flow / generation | Length | License |
|---|---|---|---|---|
| `keyboard-clack.mp3` | Mechanical keyboard key clack, single sharp keypress, close-mic, crisp plastic click with a low thock | `UUzQYRVdokBBun81njQP` / `cS2L7bcYxdZRNzflLf9w` | 0.48 s | ElevenLabs-generated (workspace royalty-free terms) |
| `error-buzz.mp3` | Short low error buzzer, harsh square-wave denier buzz, close-mic | `vKf39vi9LUgSG0ZT1aQV` / `usXuGVbmh99g9Hgzqvch` | 0.60 s | ElevenLabs-generated (workspace royalty-free terms) |
| `success-ding.mp3` | Bright positive success ding, clean bell-like chime with quick decay | `1A4QdtiVOUsv5TNvIHHy` / `YqRxBhbQoDhp8SiU7cU1` | 0.80 s | ElevenLabs-generated (workspace royalty-free terms) |
| `whoosh.mp3` | Fast airy whoosh transition, quick upward sweep with soft tail | `JZMA5V3hDBKePVTzsDOp` / `rMhKKsxeUP2Aax89EJOF` | 0.68 s | ElevenLabs-generated (workspace royalty-free terms) |
| `glitch.mp3` | Short digital glitch stutter, bit-crushed crackle with quick pitch drop | `8jrsdvGj4ZArtNhcOdxf` / `qWqhR4sTJc0zTvjpTmz4` | 0.60 s | ElevenLabs-generated (workspace royalty-free terms) |

**Why ElevenLabs instead of `tools/fetch-sfx.mjs`:** the Openverse anonymous search API was rate-limited (HTTP 429, retry-after ~14 h) on 2026-12-21, so the planned Openverse CC0 fetch could not run. The cue list for `fetch-sfx.mjs` is kept in `../cues-tech.json`; `SOURCES.md` in an episode's `work/audio/sfx/` is copied from here by `episode:new`.
