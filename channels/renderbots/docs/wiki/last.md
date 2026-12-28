---
type: Workflow Rule
title: Rennen „Der Letzte gewinnt“ im Kinolicht
description: Wie Folge 020 gebaut ist und welche Teile (Kamera mit Licht, Brett, Leuchtkugeln, Uhr) ein nächster Film wieder benutzt.
tags: [renderbots, three, murmeln, katze]
sources:
  - id: auftrag
    resource: chat:2026-12-28
  - id: modell
    resource: repo:channels/renderbots/tools/last/model.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-28T09:10:00Z"
status: draft
---

# Rennen „Der Letzte gewinnt“ im Kinolicht

Der Code von Folge 020 liegt in `tools/last/`, gebaut wird mit `node tools/last/make.mjs` (rund 4,5 Minuten).

- **Regel aus dem Ausreißer:** „Der Letzte gewinnt“ stammt aus Folge 002. Neu sind Katze, Kinolicht und die Silvesteruhr.
- **Jede Bahn ein eigenes Hindernis:** Stifte, Teppich, Hügel, Honig, Trichter. So sieht man ohne Text, warum eine Kugel wartet.
- **Wege gerechnet, nicht gewürfelt:** `model.mjs` legt fest, wer wann fällt. Der Stoß für die blaue Kugel wird so gesucht, dass sie
  auf der Kuppe fast stehen bleibt.
- **Kamera** (`lens.js`): Die Lichtsumme aus 018 und 019 ist jetzt ein eigenes Teil. Ein Film gibt nur noch Szene, Lampen und
  `place(t)` an. Kleine Blende (0,03 bis 0,05) und 32 Bilder verhindern Streifen auf goldenen Kanten.
- **Schnitte:** Nahaufnahmen von 1 bis 2 Sekunden, dazwischen das ganze Brett. Eine stehende Nahaufnahme ohne Bewegung flog raus.
- **Ton:** Eine Sekunde der Uhr sind zwei Schläge der Musik, Mitternacht ist der erste Schlag der Party.
