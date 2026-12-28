---
type: Workflow Rule
title: Domino-Film und Qualitätsmaßstab
description: Wie der 3D-Film mit Katze, 29 Dominosteinen und Empire State Building gebaut ist und was daran wiederverwendbar ist.
tags: [renderbots, three, licht, qualitaet]
sources:
  - id: auftrag
    resource: chat:2026-12-28
  - id: modell
    resource: repo:channels/renderbots/tools/domino/model.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-28T06:20:00Z"
status: draft
---

# Domino-Film und Qualitätsmaßstab

Folge 018 entstand nach harter Kritik von Gemini an den Folgen 010, 012, 015 und 016: flache Bilder, dünner Ton, tote Mitte,
austauschbare „Pick a …“-Ideen. Der Code liegt in `tools/domino/`, gebaut wird mit `node tools/domino/make.mjs`.

- **Idee vor Technik:** Die Frage muss ein Kind in einer Sekunde ohne Text verstehen (Pfote, winziger Stein, Riesenstein).
- **Maßstab:** Alles wird in Höhen des gerade fallenden Steins gemessen. So bleibt die Kamera bei 5 mm und bei 426 m gleich genau.
- **Licht:** Jedes Bild ist die Summe aus 18 bis 44 Bildern. Jedes davon hat einen anderen Punkt der Linse, der Sonne und des Himmels.
  Das ergibt echte Tiefenschärfe, weiche Schatten und Bewegungsunschärfe.
- **Glanz auf Augen malen:** Bei vielen Lampenpunkten hinterlässt sonst jeder einen eigenen hellen Fleck.
- **Fell** (`cat.js`): 14 bis 22 dünne Hüllen um jede Form, im Shader zu Haaren ausgestanzt.
- **Stadt** (`city.js`): Was zwischen Kamera und Steinen stünde, wird gar nicht erst gebaut.
- **Ton** (`sound.mjs`): Jeder Aufprall ist eine tiefere Note derselben Tonleiter. Beim Wackeln schweigt die Musik.
- **Schleife:** Das Schwarz am Ende ist die Pupille der Katze. Die Kamera fährt heraus und landet im ersten Bild.
- **Grafikkarte:** Chrome zeichnete bis zum 2026-12-28 auf der langsamen Intel-Grafik. `--force_high_performance_gpu` in
  `tools/race/render.mjs` nimmt die RTX 3070.
- **Kritiker fragen:** `node packages/platforms/tools/consultant/ask.mjs <frage.txt> [--chat <adresse>]` in der Repo-Wurzel spricht mit
  Gemini im gemeinsamen Chrome. Öffentliche Filme gehen als YouTube-Link. Datei-Uploads verlangen eine Zustimmung, die nur der Mensch
  geben kann; das Tool bricht dann ab.
