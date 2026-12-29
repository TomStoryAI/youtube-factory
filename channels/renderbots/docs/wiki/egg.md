---
type: Workflow Rule
title: "Rette das Ei"
description: "Folge 025: ChatGPT und Gemini schützen je ein Ei mit zehn Steinen, die Katze schiebt immer Schwereres vom Regal."
tags: [renderbots, three, katze, duell]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/egg/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/egg/film.js
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T07:40:00Z"
status: draft
---

# Rette das Ei

Zwei Entwürfe, acht Runden von Wolle bis Klavier, Rapier entscheidet. Bau: `node tools/egg/bake.mjs`, dann `node tools/egg/make.mjs`.
Aufgabe und Prüfung: `tools/arena/egg.md`, `tools/arena/egg.mjs`.

- **Harter Löser, sonst drücken sich Steine ineinander.** Mit den üblichen Werten steckten sie unter dem Klavier bis zu 9 cm ineinander, und
  das Ergebnis war ein anderes. Jetzt `contact_natural_frequency` 240, 40 Durchgänge, 32 Schritte je Bild. Nach jeder Änderung am Löser
  alle Entwürfe neu rechnen und die Werte in `work/sources.md` festhalten.
- **Durchdringung in jedem Schritt messen**, nicht nur je Bild: Die Spitze liegt oft dazwischen.
- **Nie mehrere Prozesse in dieselbe Logdatei schreiben lassen.** Unter Windows gehen Zeilen verloren. Eine Datei je Prozess.
- **Rat zum fertigen Film:** Runden kürzer, jeder Aufprall schwerer als der davor, am Ende den Gewinner nennen. „Nichts biegt sich unter der
  Waschmaschine“ blieb so, denn das ist das echte Ergebnis.
- **Das erste Bild muss schon fallen.** Vor dem Release hingen die Melonen im ersten Bild noch. Jetzt sind beide schon unterwegs.
- Claude fehlt in diesem Duell, weil auf dem Rechner das Kommandozeilen-Programm nicht installiert ist.
