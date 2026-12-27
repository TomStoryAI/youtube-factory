---
type: Workflow Rule
title: "Rennmaschine: Murmel-Cup und Sprint"
description: Lange Länder-Rennen und kurze Sprints aus eigener Physik; Befehle, Regeln für ehrliche Rennen, Fallen.
tags: [renderbots, marble, physics, long-form]
sources:
  - id: auftrag
    resource: chat:2026-12-27
  - id: physik
    resource: repo:channels/renderbots/tools/race/physics.mjs
  - id: shows
    resource: repo:channels/renderbots/tools/race/shows.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T18:29:08Z"
status: draft
---

# Rennmaschine: Murmel-Cup und Sprint

Ein Befehl im Kanalordner macht den ganzen Film (Node 22 und ffmpeg im PATH):

```bash
node tools/race/make.mjs cup1            # Physik, Ton, Bilder, final.mp4 in build/race/cup1/
node tools/race/render.mjs cup1 thumbnail
node tools/race/render.mjs cup1 stills 0.2,30,150
```

Neue Folge: Eintrag in `tools/race/shows.mjs` mit neuem `seed` und eigenen Strecken. Bausteine stehen in `track.mjs`.

## Ehrliche Rennen

- **Niemand wählt den Sieger.** Der Seed steht fest, bevor jemand das Ergebnis kennt. Nur neu würfeln, wenn eine Murmel
  festhängt („kicks“ über 0), nie wegen des Siegers.
- Alle Sätze im Bild kommen aus dem Rennen selbst (`director.mjs`), nichts ist erfunden.
- **Jede Folge neue Strecken und eine neue Idee.** Gleiche Filme mit anderem Seed wären Massenware:
  [Geld verdienen](../../../../wiki/geld-verdienen.md).

## Zwölf Monate

`year1` (Folge 011) hat für jeden Monat eine eigene Falle und eigene Physik: `air` in `physics.mjs` ändert Schwerkraft, Haftung,
Abprall und Wind. Die Runden stehen in `year.mjs`. Bricht ein langes Rendering ab, nutzt derselbe Befehl
`node tools/race/render.mjs year1 film` die fertigen Teile weiter.

## Fallen

- Ein Stift oder Puffer braucht mehr als eine Murmelbreite Abstand zur Wand, sonst bleiben Murmeln dort liegen.
- Nach dem Sieg ist Schluss: Warten auf die Letzten im Finale kostete 20 Sekunden ohne Spannung.
- Das erste Bild zeigt die Murmeln mit aufrechten Flaggen und Text ohne Einblenden.
- Nur ein Rendering zur Zeit. Die Grafikkarte schafft gut 50 Bilder pro Sekunde, der Speicher ist knapp.
- **Upload:** Lange Videos haben in Studio einen `youtu.be`-Link; das Upload-Tool liest ihn seit 2026-12-27
  (erprobt mit 009). Thumbnail und Fallen: [YouTube-Videos planen](../../../../wiki/youtube-planen.md).
- **Verweis vom Short zum Cup** („Ähnliches Video“) geht erst, wenn der Cup öffentlich ist.
