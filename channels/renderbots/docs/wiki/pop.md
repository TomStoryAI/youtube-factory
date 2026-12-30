---
type: Workflow Rule
title: Popcorn spielt Grieg
description: Wie Folge 033 gebaut ist; jeder Knall ein Ton, echte Physik für 1.351 Stücke, Licht mit Schatten und ein leiser Anfang.
tags: [renderbots, three, physik, ton, schleife]
sources:
  - id: auftrag
    resource: chat:2026-12-30
  - id: modell
    resource: repo:channels/renderbots/tools/pop/model.mjs
  - id: physik
    resource: repo:channels/renderbots/tools/pop/bake.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-30T09:14:44Z"
status: draft
---

# Popcorn spielt Grieg

Folge 033, die erste ohne Katze. Die Melodie ist „In der Halle des Bergkönigs“ von 1875 und gemeinfrei. Getestet wird der [leise Anfang](../../../../wiki/film-pipeline.md); die erste
Messung sagt: durchgefallen. Technik übernehmen, den Einstieg nicht: Im ersten Bild steht nichts auf dem Spiel.

- **Die Noten sind die Uhr:** Bild, Physik und Ton lesen dieselbe Liste in `model.mjs`. Jeder Knall ist eine Note, das Haus schwillt mit jeder Note der letzten Strophe.
- **Knall mit Körper:** vorn ein Knacken von wenigen Tausendstelsekunden, dahinter ein gestimmter Ton. Die ersten Noten haben eine Oktave darunter, sonst klingen sie dünn.
- **Leise bleibt leise:** `finish(out, -17, { range: true })` setzt eine einzige Verstärkung statt `loudnorm`.
- **Erst rechnen, dann malen:** `bake.mjs` rechnet alles mit Rapier vor. Ein neuer Lauf heißt: alle Bilder neu (rund eine Minute).
- **Das Haus sprengen:** Ein Stoß allein ließ das Popcorn im Haus. Nötig war eine Sekunde Auftrieb innerhalb der Wände und danach Kraft nach außen.
- **Schatten eines Strahlers brauchen den normalen Tiefenpuffer.** Mit dem logarithmischen machte die Küchenlampe kein Licht.
- **Dunkle Pfanne wirkt matschig.** Ein mittleres Grau und mehr Lampe retten Korn und Schatten.
