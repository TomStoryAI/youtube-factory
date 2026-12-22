---
paths:
  - "packages/platforms/**"
---

# Geteilte Pakete

- `apps/dashboard/` ist die lokale Dashboard-App (Server, UI, CLI).
- `packages/platforms/` enthält Kanal-Discovery, Channel-/Upload-Tools, Stats, Kommentare,
  Security-Redaction und YouTube/OAuth.
- `packages/pipeline/` enthält die gemeinsame Episoden-Pipeline (Schema, Plan, Timeline, Audio,
  Captions, QA, generische CLIs sowie Gemini-CDP-/SFX-Tools). Kanäle liefern nur Brand- und
  Format-Konfiguration über `channels/<slug>/pipeline.config.ts`.
- Die Factory findet Kanäle unter `channels/`: jeder Ordner mit `channel.json` oder
  `channels/*/channel.json`.
- Komponenten liegen als Top-Level-Ordner in den Paketen (kein `src/`-Nesting).
- Kanal-spezifische Skripte und Looks (`src/render`) liegen im Kanalordner; die Pakete bleiben
  kanal-neutral.
