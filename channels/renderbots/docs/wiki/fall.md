---
type: Workflow Rule
title: "Durch die Erde"
description: "Folge 029: Kamera fällt mit der Kugel durch sieben Höhlen, unten wird oben, und die echte Physik macht die Schleife."
tags: [renderbots, three, katze, reise, physik]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/fall/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/fall/film.js
  - id: ton
    resource: repo:channels/renderbots/tools/fall/sound.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T09:00:00Z"
status: draft
---

# Durch die Erde

Spanien, Maulwurf, U-Bahn, Dinosaurier, tiefstes Bohrloch, flüssiges Eisen, Hamster als Erdmotor, Neuseeland, zurück. Bau: `node tools/fall/make.mjs`.

- **Die Kugel steht im Bild, die Erde zieht vorbei.** Ein einziger Weg `place(t)` steuert Bild, Zähler, Glut und Ton; `when(s)` im Ton rechnet
  rückwärts, wann die Kugel an einem Ort ist. So bleibt jeder Laut am Ding, auch wenn sich das Tempo ändert.
- **Wahr und trotzdem komisch:** Ohne Luft bleibt eine Kugel genau am anderen Rand stehen und fällt zurück. Spanien und Neuseeland liegen
  sich gegenüber, das tiefste Bohrloch ist 12.262 m tief. Jede Tiefe ist ein Witz mit einer Figur, sonst wird es ein Schaubild.
- **Luft messen statt schauen:** `node tools/race/render.mjs` kennt jetzt `measure`. Die Seite misst selbst, wie viel Platz zwischen Kugel und
  jeder Ecke aller Dinge bleibt (`window.measure()`). Gefunden: Der Teppich hing in den Schacht.
- **Wieder der Shader-Schlüssel:** Ohne `customProgramCacheKey` hatten alle Höhlen die Tapete der ersten.
- **Vor der zweiten Figur den Zähler ausblenden**, er verdeckte ihr Schild.
