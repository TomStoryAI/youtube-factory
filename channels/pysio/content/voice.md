# Voices — Pysio

Two characters, three languages: **Storyteller (NARRATOR)** and **Pysio**. Each language has
its own voice for each character. Polish and German are cast and share the same two voices; English is open.

| Role | Language | ElevenLabs voice | Voice ID | Notes |
|------|----------|------------------|----------|-------|
| NARRATOR | pl | Oma Hilde | `VNHNa6nN6yJdVF3YRyuF` | a funny, warm grandma; the user's choice, in film 001 |
| PYSIO | pl | Quirky | `D2z0vTYS2LVarc0bUt1u` | Tuli; the user's choice, in film 001 |
| NARRATOR | de | Oma Hilde | `VNHNa6nN6yJdVF3YRyuF` | a funny, warm grandma; the user's choice, in film 001 |
| PYSIO | de | Quirky | `D2z0vTYS2LVarc0bUt1u` | Tuli; the user's choice, in film 001 |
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
