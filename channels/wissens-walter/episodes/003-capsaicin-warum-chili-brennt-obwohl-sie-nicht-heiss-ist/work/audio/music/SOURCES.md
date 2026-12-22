# Episode 003 — music bed

- **File:** retro-groove.mp3 (50.0 s, 48 kHz stereo MP3 192 kbps, seamless loop edit, -18.7 LUFS)
- **Source:** derived from episode 001's tested seamless 45.0 s loop retro-groove.mp3
  (ElevenLabs Music eleven_music_v2_5, flow StSi8jTPxV0r3rSLgcZc, session UvERxQK1MW5JbsWVhbRu,
  generation VQFUeaakQGUgWRQyqFwN, 2026-12-20; see episodes/001-.../work/audio/music/SOURCES.md).
- **Why reused:** the fresh 003 ElevenLabs Music master (52.0 s, flow hmXy3QkJcsGn0HbF69qQ,
  session rzB2SnrnI8WHKS8Dn77p, generation wBfxfG6d6h6Lko2TCWFj, 450 credits) contained a ~10 s
  fade-out at the end, so the 50 s loop edit fell quiet at 46-50 s (final tail RMS about -46 dBFS).
  Looping the tested 001 bed instead keeps full level at the loop seam without spending new credits.
  The 003 master stays as reserve in master-raw.mp3; retro-groove-chili.mp3 (old faulty loop) is unused.
- **Processing:** 001 loop repeated to 51.5 s (-stream_loop), then cut to 50.0 s with the same
  1.5 s equal-gain crossfade construction: head = acrossfade(continuation 50.0-51.5 s -> 0-1.5 s),
  rest = 1.5-50.0 s. Last sample runs straight into the first sample; no fade-out, no click.
- **Mix level:** plan musicGainDb -21, musicGainDb in mix.ts with sidechain ducking by VO.
- **License:** ElevenLabs generated content on the project's account; no third-party samples.
