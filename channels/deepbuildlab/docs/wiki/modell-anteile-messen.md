---
type: Measurement
title: DeepSeek gegen Claude — Anteile aus der eigenen History
description: Wie viele Antworten und welcher Listenpreis auf DeepSeek und Claude entfallen, wie das gezählt wird und was die Zahlen nicht zeigen.
tags: [deepbuildlab, deepseek, claude, kosten, messung]
sources:
  - id: messung
    resource: repo:channels/deepbuildlab/episodes/002-deepseek-did-93-of-our-work/work/evidence/model-usage.json
  - id: skript
    resource: https://github.com/TomStoryAI/agent-tools
  - id: feedback
    resource: chat:2026-12-23
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T19:07:55Z"
status: draft
---

# DeepSeek gegen Claude — Anteile aus der eigenen History

- **Ergebnis (2026-12-07 bis 2026-12-23):** 15.268 Antworten, davon 93 % DeepSeek. Zum Listenpreis
  34 $ bei DeepSeek und 163 $ bei Opus 5.6, also 83 % der Kosten bei Claude. Eine Opus-Antwort
  kostete im Schnitt 69-mal so viel.
- **Zählen:** `npx github:TomStoryAI/agent-tools --out <datei>`. Es liest die lokalen Claude-Code-Verläufe
  und gibt nur Summen aus, keine Prompts und keine Projektnamen. `--until` macht die Zahl
  wiederholbar.
- **Werkzeug-Repo:** Das Zählwerkzeug und der passende Skill liegen öffentlich in `TomStoryAI/agent-tools`
  (lokal `E:/Programmieren/agent-tools`), nicht mehr hier. Dort sammeln wir Werkzeuge und Skills, die
  Folgen den Zuschauern mitgeben. Preise stehen oben in `model-usage.mjs`.
- **Falle Doppelzählung:** Eine Antwort steht in mehreren Zeilen und wird in fortgesetzte Sitzungen
  kopiert. Deshalb nach Nachrichten-ID zählen.
- **Falle Cache-Preis:** Der größte Teil der Tokens kommt aus dem Cache. Bei Opus 5.6 kostet ein
  Treffer 0,05-mal den Eingabepreis (0,20 $), nicht 0,1-mal. Der falsche Faktor hätte 63 $ zu viel
  ergeben.
- **Falle Spitzenzeiten:** DeepSeek kostet werktags 01–04 und 06–10 Uhr UTC das Doppelte.
- **Was die Zahl nicht zeigt:** Es ist kein Vergleich gleicher Aufgaben. „Animation besser mit
  Claude“ ist die Erfahrung des Menschen. Im Video steht deshalb „My rule, not a benchmark“.
- **Arbeitsteilung laut Mensch:** Skripte und einfache Kanäle mit DeepSeek, aufwendige Animation mit
  Claude.
