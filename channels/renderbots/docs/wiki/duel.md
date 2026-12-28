---
type: Workflow Rule
title: "Duellmaschine: Wer gewinnt?"
description: Kurze Duelle von oben (Monster auf dem Teller, Katze gegen Hund in Ringen); Befehl, ehrliche Regeln, Fallen.
tags: [renderbots, lastonerunning, simulation, shorts]
sources:
  - id: auftrag
    resource: chat:2026-12-27
  - id: simulation
    resource: repo:channels/renderbots/tools/duel/sim.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T19:50:00Z"
status: draft
---

# Duellmaschine: Wer gewinnt?

Ein Befehl im Kanalordner `channels/renderbots` macht den ganzen Short (Node 22 und ffmpeg im PATH):

```bash
node tools/duel/make.mjs monsters   # oder catdog, cats, planet, cups, floor; Ergebnis in build/race/<id>/final.mp4
node tools/duel/render.mjs monsters stills
```

- **Zwei Welten in `sim.mjs`:** `battle` (Figuren mit eigenen Kräften in einer Arena) und `flee` (zwei Figuren in drehenden
  Ringen mit Lücke). Jeder Aufprall ist ein Ton der Musik (`sound.mjs`).
- **Weitere Welten:** `crowd.mjs` (jeder Aufprall eine Katze mehr, bis 10.000), `planet.mjs` (vier Elemente erobern einen Planeten,
  das kleinste scheidet zu festen Zeiten aus), `cups.mjs` (Hütchenspiel mit drei Stufen),
  `floor.mjs` (100 Katzen, der Boden bricht weg). Katze und Hund stehen in `faces.js`.
- **Ehrlich:** Genommen wird der erste Seed, dessen Film die richtige Länge hat. Wer gewinnt, wird dabei nie angesehen.
  Tests prüfen, dass alle Figuren über viele Seeds gewinnen können.
- **Jeder Film braucht eine neue Idee**, nicht nur einen anderen Seed: [Geld verdienen](../../../../wiki/geld-verdienen.md).
- **Last One Running:** Dort stirbt niemand. Im Bild steht „IS OUT“, nicht „IS DEAD“.

## Was Zuschauer annehmen (2026-12-28)

- „Cat or Dog“ hatte nach 9 Stunden 1.020 Aufrufe, die beiden Länder-Murmel-Shorts vom selben Abend je 4. Alle gingen fast gleichzeitig
  öffentlich; ob das Thema oder die Reihenfolge den Unterschied macht, ist offen. Vorläufig: Tiere vor Flaggen.

## Fallen

- Feste Fristen („der Kleinste fliegt in 3, 2, 1“) geben Spannung und Länge vor. Ohne sie endete der Planetenkrieg nie.
- Läuft dieselbe Welt in Node (Ton) und Chrome (Bild), nur plus, minus, mal, geteilt und Wurzel benutzen.

- Winkel immer über `apart()` vergleichen. Ohne das versagten Lücken und Blicke nach gut einer Umdrehung.
- Namen nur am Anfang zeigen und je Gruppe einmal, sonst liegen sie bei vielen Hydra-Köpfen übereinander.
- Die Musik muss über die Schlusskarte laufen, sonst ist der Schluss bis zu zwei Sekunden still.
