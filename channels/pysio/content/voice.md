# Voices — Pysio

Two characters, three languages: **Storyteller (NARRATOR)** and **Pysio**. Each language has
its own voice for each character — six voice identities in total (cast at gate G3).

| Role | Language | ElevenLabs voice | Voice ID | Notes |
|------|----------|------------------|----------|-------|
| NARRATOR | pl | *to cast* | — | warm, gentle, smiling, unhurried |
| PYSIO | pl | *to cast* | — | bright, curious, playful child-like character voice |
| NARRATOR | de | *to cast* | — | warm, gentle, smiling, unhurried |
| PYSIO | de | *to cast* | — | bright, curious, playful child-like character voice |
| NARRATOR | en | *to cast* | — | warm, gentle, smiling, unhurried |
| PYSIO | en | *to cast* | — | bright, curious, playful child-like character voice |

- **Model:** `eleven_v4` (inline direction tags such as `[giggles]`, `[whispers]` are allowed
  where the script calls for them; keep them gentle).
- **Text source per language:** `episodes/<id>-<slug>/spoken.<lang>.md` (one line per spoken
  line, prefixed `NARRATOR:` or `PYSIO:`).
- **Generation:** one generation per line, saved to `work/audio/<lang>/vo/lines/<lineId>.mp3`
  with word timings in `work/audio/<lang>/vo/lines.json`. A single line can be replaced without
  regenerating the rest.
- **Budget:** voices are reserved first from the ElevenLabs credit balance; price anything else
  before spending (see `docs/wiki/production-pipeline.md` and the production section of the
  storyboard).
