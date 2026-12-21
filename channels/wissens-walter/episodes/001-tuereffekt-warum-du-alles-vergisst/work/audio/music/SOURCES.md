# Episode 001 — music bed

- **File:** `retro-groove.mp3` (45.0 s, 48 kHz stereo MP3 192 kbps, seamless loop edit)
- **Title:** „Quirky 1970s Educational Film-Strip" (generated bed)
- **Source:** AI-generated with ElevenLabs Music (`eleven_music_v2_5`, instrumental) on 2026-12-20,
  flow `StSi8jTPxV0r3rSLgcZc`, session `UvERxQK1MW5JbsWVhbRu`, generation `VQFUeaakQGUgWRQyqFwN`.
- **Prompt:** „Quirky 1970s educational film-strip and retro library music, instrumental. Playful, dry,
  and understated with a warm mid-century feel: brushed drum kit, walking upright bass, muted Rhodes
  electric piano, vibraphone and marimba, light pizzicato strings, subtle woodblock and tambourine.
  Steady mid-tempo around 110 BPM, gentle groove that loops smoothly, no big build-ups or drops, no
  vocals, no choir, no organ. Warm analog tape production."
- **Why not `epic-orchestra.mp3`:** the inherited bed is cinematic strings + choir + piano written for
  the pumper-papst Bible-parody episodes; choir/organ/epic swells clash with the dry-witted knowledge
  tone and Walter's retro-gouache 1970s look. This bed is dry, playful, instrumental library music with
  no vocals, choir or organ.
- **Processing (seamless loop for the 45.0 s episode):** the 45.0 s master was slowed 4 % (`atempo=0.96`
  → 46.87 s) to gain headroom for the loop edit, then cut to a 45.0 s loop with a 1.5 s equal-gain
  crossfade (`acrossfade`): the loop's first 1.5 s blend the continuation at 45.0–46.5 s of the slowed
  master into its 0–1.5 s. The last sample of the file therefore runs straight into its first sample —
  no fade-out, no click, no dead air at the wrap. Level lowered from -14.0 LUFS (master) to -18.4 LUFS
  (close to the inherited `epic-orchestra.mp3` at -17.2 LUFS, so `musicGainDb` keeps the same meaning).
- **Mix level:** plan `musicGainDb: -21` → roughly 17 LUFS below the VO before the sidechain ducking
  in `src/audio/mix.ts` (the content brief asks for -20 to -22 dB under the VO).
- **License:** ElevenLabs generated content on the project's account; no third-party samples.
