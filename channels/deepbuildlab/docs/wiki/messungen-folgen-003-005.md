---
type: Measurement
title: Startkontext, KI-Reviews und Opus als Chef von DeepSeek
description: Drei Messungen vom 2026-12-24 für die Folgen 003 bis 005, mit Methode, Grenzen und Fallen.
tags: [deepbuildlab, claude-code, review, deepseek, messung]
sources:
  - id: ep003
    resource: repo:channels/deepbuildlab/episodes/003-claude-code-reads-34-000-tokens-before-you-type/script.md
  - id: ep004
    resource: repo:channels/deepbuildlab/episodes/004-claude-said-my-code-was-clean/script.md
  - id: ep005
    resource: repo:channels/deepbuildlab/episodes/005-i-made-opus-deepseek-s-boss/script.md
  - id: feedback
    resource: chat:2026-12-24
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-24T07:48:51Z"
status: draft
---

# Startkontext, KI-Reviews und Opus als Chef von DeepSeek

- **Startkontext (003):** 34.481 Tokens vor dem ersten Wort, ohne Zusätze 19.415. Fünf Plugins machen
  7.824 aus. Das ist der niedrige Zustand: Verbindet sich der Server des ElevenLabs-Plugins vor der
  ersten Nachricht, kommen 10.330 dazu (44.811). Startkontext deshalb mindestens siebenmal messen.
  Voll ist der Kontext damit nicht (rund 9 %); „full“ wäre falsch gewesen.
- **Reviews (004):** Gleicher Code, gleiche Frage, andere Antwort. Kleine Datei: 7 von 10 Reviews ohne
  Fund. Echte Datei: 10 von 10 mit Funden, Median 8. „Nur echte Fehler, keine ist auch gut“ senkt das
  auf 2, meist dieselben.
- **Fixen und neu fragen:** 14 von 15 Runden fanden wieder etwas, ein Lauf wurde sauber. „Findet immer
  etwas Neues“ stimmt so also nicht. Wunsch des Menschen: Der Mensch entscheidet, was zählt.
- **Opus und DeepSeek (005):** Beide 51 von 51 Checks. Opus allein 0,81 $ und 2:48 min, DeepSeek mit
  Opus-Review 0,35 $ und 6:36 min. Ein Lauf je Seite, kleine klare Aufgaben.
- **Terminal zu Terminal:** `deepseek` aus `TomStoryAI/agent-tools` startet Claude Code mit DeepSeek.
  Eine Opus-Sitzung findet es in der Sitzungsliste, schickt Aufträge und bekommt Antworten zurück.
- **Falle Behauptung zuerst:** Der erste Test widersprach dem geplanten Titel. Erst messen, dann den
  Hook festlegen.
- **Falle Überschrift:** Eine markierte Zeile mit elf breiten Großbuchstaben (SAME PROMPT) wird rechts
  abgeschnitten. Jede Überschrift im Standbild prüfen.
- **Lautheit:** Eine einzelne Spitze in der Stimme hielt den Mix bei -15,4 LUFS, die QA verlangt -14
  ± 1. Ein leichter Kompressor auf `vo.mp3` vor dem Build hat es behoben.
  Folge 005 brauchte ihn auch in der neuen Fassung: `acompressor=threshold=-20dB:ratio=2.5`, danach -14,5 LUFS.
- **Untertitel:** Satzweise in gleich große Gruppen bis vier Wörter teilen, dann steht kaum ein Wort allein.
