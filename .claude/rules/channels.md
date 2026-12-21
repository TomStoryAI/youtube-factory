---
paths:
  - "channels/**"
---

# Kanäle

- Jeder Kanal liegt unter `channels/<slug>/` mit `channel.json`, `content/`, `episodes/`,
  `src/`, `tools/` und `docs/wiki/`.
- Kanal-Scripts und npm-Befehle immer im Kanalordner ausführen:
  `cd channels/<slug> && npm run …`.
- Geteiltes Wissen: `wiki/index.md`. Kanalspezifisch: `channels/<slug>/docs/wiki/index.md`
  und `channels/<slug>/content/`.
- Kanalspezifische Erkenntnisse → `channels/<slug>/docs/wiki/` + dortiges `log.md`;
  nie in Skills oder Prompts duplizieren.
