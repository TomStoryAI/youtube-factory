---
paths:
  - "packages/factory/**"
---

# Geteilte Factory

- `packages/factory/` enthält Dashboard, Stats, Kommentare und YouTube/OAuth.
- Die Factory findet Kanäle unter `channels/`: jeder Ordner mit `channel.json` oder
  `channels/*/channel.json`.
- Komponenten liegen als Top-Level-Ordner in `packages/factory/` (kein `src/`-Nesting).
- Kanal-spezifische Skripte liegen im Kanalordner; die Factory bleibt kanal-neutral.
