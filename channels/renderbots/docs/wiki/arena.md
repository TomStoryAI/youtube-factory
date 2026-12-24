---
type: Research
title: "Arena: drei Bots, eine Physik-Aufgabe"
description: Bots entwerfen ohne Test, Blenders Physik entscheidet; Aufgaben, Prüfregeln und Fallen für die Folgen 002 bis 005.
tags: [renderbots, evidence, physics]
sources:
  - id: tasks
    resource: repo:channels/renderbots/tools/arena/marble.md
  - id: ask
    resource: repo:channels/renderbots/tools/arena/ask.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-24T12:00:00Z"
status: draft
---

# Arena: drei Bots, eine Physik-Aufgabe

Haiku, Sonnet und Opus bekommen dieselbe Aufgabe als Text und antworten einmal mit JSON, ohne
Werkzeuge und ohne Test. Danach läuft der Entwurf in Blenders Physik. Je drei Versuche, keiner wird
wiederholt oder weggelassen. Ergebnisse: `work/sources.md` der jeweiligen Folge.

- **Zuerst eigene Entwürfe durchspielen**, einen guten und einen schlechten. Die Aufgabe taugt erst,
  wenn der gute besteht und der schlechte scheitert. Ein Erdbeben mit 9 cm Ausschlag warf nicht einmal
  eine 12 m hohe Säule um; eine Neigung von 8 Grad trennt gute und schlechte Türme.
- **Feinheit der Physik ändern und nachmessen.** Bleibt die Reihenfolge gleich, darf sie ins Video.
  Abprallen an Stiften landete je nach Feinheit bis zu 2,6 m auseinander; Rampen ohne Abprallen stimmen
  auf 2 mm.
- **Knappe Ergebnisse als knapp zeigen.** Drei Versuche sind eine Richtung, keine Rangliste.
- **Eine Datei für Kamera und Rennzeit** (`src/data/e002.json`): Blender und Remotion lesen dieselbe Tabelle,
  so stimmt die Uhr im Bild auch bei Zeitlupe und Zeitraffer. Zuerst die Stimme, dann die Tabelle.
- Im Prüfmodus (`guard.py check`) braucht die Physik keine Grafikkarte. Viele Dominosteine dauern
  Minuten: je Bot ein eigener Lauf.
