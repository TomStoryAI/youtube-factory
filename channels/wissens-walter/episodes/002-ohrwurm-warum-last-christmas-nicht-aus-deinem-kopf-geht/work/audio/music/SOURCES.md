# Episode 002 — music bed

- **File:** `retro-groove-xmas.mp3` (51.0 s, 48 kHz stereo MP3 192 kbps, seamless loop edit)
- **Source:** AI-generated with ElevenLabs Music (`eleven_music_v2_5`, instrumental, 52 s master) on 2026-12-21,
  flow `PGSazJgzZuVMgASA4B5n`, session `dytUMkM38FFpKdoLEIFc`, generation `Wo2O6eub4S2YJAFJtkvB`.
- **Prompt:** „Quirky 1970s educational film-strip and retro library music, instrumental, with a light festive
  Christmas touch. Playful, dry, and understated with a warm mid-century feel: brushed drum kit, walking upright
  bass, muted Rhodes electric piano, vibraphone and marimba, light pizzicato strings, subtle sleigh bells and
  woodblock. Steady mid-tempo around 112 BPM, gentle groove that loops smoothly, no big build-ups or drops, no
  vocals, no choir, no organ. Warm analog tape production."
- **Why a new bed:** episode 001 used `retro-groove.mp3` (45.0 s), too short for the 51.0 s episode 002, and a
  fresh variation keeps the channel sound consistent without reusing the exact same track every episode. It is
  the same dry, playful 1970s library style with a light sleigh-bell/Christmas touch for the seasonal topic.
- **Processing (seamless loop for the 51.0 s episode):** the 52.0 s master was slowed 4 % (`atempo=0.96` →
  54.17 s) to gain headroom for the loop edit, then cut to a 51.0 s loop with a 1.5 s equal-gain crossfade
  (`acrossfade`): the loop's first 1.5 s blend the continuation at 51.0–52.5 s of the slowed master into its
  0–1.5 s. The last sample of the file therefore runs straight into its first sample — no fade-out, no click,
  no dead air at the wrap. Level lowered from −15.91 LUFS (loop unity) to **−18.4 LUFS** (matching episode 001's
  bed level, so `musicGainDb` keeps the same meaning). Seam check: sample jump at the wrap 0.00738, equal to the
  mean ordinary sample step 0.00738; last 100 ms RMS 0.069 (not silent).
- **Mix level:** plan `musicGainDb: -21` → roughly 17 LUFS below the VO before the sidechain ducking
  in `src/audio/mix.ts`.
- **License:** ElevenLabs generated content on the project's account; no third-party samples.
