---
paths:
  - "channels/**"
---

# Kanäle

- **Neuer Kanal: nur Namen, deren Handle exakt frei ist.** Vor dem Vorschlag
  `npm run channel:handle -- <handle> …` in der Repo-Wurzel ausführen. Nie Zahlen oder Zusätze wie
  „3d“ anhängen; ist der Handle vergeben, stoppen und dem Menschen andere freie Namen zeigen.
  Details: `wiki/channel-automation.md`.
- Jeder Kanal liegt unter `channels/<slug>/` mit `channel.json`, `content/`, `episodes/`,
  `src/`, `tools/` und `docs/wiki/`.
- `animation.json` legt Animations-Engine und 60 fps fest; ändern mit
  `npm run animation -- <kanal> <engine>` in der Repo-Wurzel. Details: `wiki/animation-engine.md`.
- Kanal-Scripts und npm-Befehle immer im Kanalordner ausführen:
  `cd channels/<slug> && npm run …`.
- Geteiltes Wissen: `wiki/index.md`. Kanalspezifisch: `channels/<slug>/docs/wiki/index.md`
  und `channels/<slug>/content/`.
- Kanalspezifische Erkenntnisse → `channels/<slug>/docs/wiki/` + dortiges `log.md`;
  nie in Skills oder Prompts duplizieren.
