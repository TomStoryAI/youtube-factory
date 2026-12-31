---
type: Workflow Rule
title: Wo schläft eine Riesenkatze?
description: Wie Folge 040 gebaut ist; Riesin und Kätzchen aus 032, Stadion, Hochhaus, die Nasenspitze im kleinen Bett.
tags: [clanker, folge-040, riesenkatze, 3d]
sources:
  - id: auftrag
    resource: chat:2026-12-31
  - id: modell
    resource: repo:channels/renderbots/tools/bed/model.mjs
generated:
  by: claude-code/claude-opus-5-6
status: draft
---

# Wo schläft eine Riesenkatze?

Folge 040, gebaut mit `node tools/bed/make.mjs`. Verwandt mit [Folge 032](nap.md): dieselbe Riesin, dasselbe Kätzchen, dieselbe Stadt, aber eine neue Frage. Nichts wird
geschoben, nichts geht kaputt.

- **Größe zeigt sich nur neben etwas Kleinem.** Kätzchen und Riesengesicht stehen im ersten Bild zusammen, ohne Schrift. Nach 0,7 Sekunden nickt die Riesin ein und
  schreckt hoch, damit gleich etwas geschieht.
- **Der Kern ist ein Größenwitz:** Die Nasenspitze ist genau so groß wie das Bettchen. Dafür ist der Kopf um 0,55 geneigt; erst dann ist die Nase vorn der tiefste Punkt und
  das Kinn bleibt über dem Dach. `node tools/bed/render.mjs bed measure` prüft den Abstand zu Dach und Tribüne.
- **Eine Katze, die sitzen und liegen kann:** `tools/bed/cats.js` nimmt den Kopf der sitzenden Katze und tauscht nur den Körper, während sie flach wie ein Kissen ist.
- **Im Sprung schaut die Kamera ihr nach** und wählt den Bildwinkel nach der Entfernung, sonst ist sie aus dem Bild oder winzig.
