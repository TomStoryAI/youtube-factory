---
type: Workflow Rule
title: Schlafende Katzen als Dominosteine
description: Wie Folge 032 gebaut ist; Katzenreihe, Wiegenlied im Takt der Stöße, Riesin im ersten Bild und die Schleife durch das Fell.
tags: [renderbots, three, katze, ton, schleife]
sources:
  - id: auftrag
    resource: chat:2026-12-29
  - id: modell
    resource: repo:channels/renderbots/tools/nap/model.mjs
generated:
  by: claude-code/claude-opus-5-6
status: draft
---

# Schlafende Katzen als Dominosteine

Folge 032, gebaut mit `node tools/nap/make.mjs`. Verwandt mit [Folge 018](domino.md), eine Zutat ist anders: Die Steine sind Katzen.

- **Rechnen mit Kreisen:** Eine Katze ist von vorn neun Kreise. `chain()` aus `tools/domino/chain.mjs` nimmt jede Form, wenn sie ihr eigenes `room` mitbringt.
  Bei zu viel Abstand rutschen die Köpfe durch und die Katzen klatschen flach auf den Boden; bei 0,45 Höhen lehnen sie aneinander.
- **Die Riesin im ersten Bild:** In einer Kette, die gleichmäßig wächst, sehen alle hinteren gleich groß aus und verdecken sich. Darum ist die letzte fünfmal so groß wie ihre
  Nachbarin. Nur so überragt sie die Reihe.
- **Die Riesin nie lange vergessen:** In der ersten Fassung war sie neun Sekunden aus dem Bild. Jetzt schaut die Kamera in der Mitte tief an der Reihe entlang (158° bis 167°,
  Blickwinkel 60° bis 65°), und sie ragt darüber auf.
- **Erstes und letztes Bild gehören zusammen:** Wer den Anfang ändert, rendert auch das letzte Stück neu, sonst springt die Schleife.
- **Die Melodie ist der Takt:** Jede Katze fällt so lange, wie der Ton vor ihr klingt. Bilder und Ton lesen dieselbe Liste `SONG`. Der Grundton fehlt am Ende, den bringt die Riesin.
- **Groß wirkt nur, was feines Haar hat:** Mit dem Fell des Kätzchens sah die Riesin wie Spielzeug aus. Dazu Taxis, Häuser und Wolken an ihrem Kinn.
- **Schwänze auf die Seite, zu der niemand fällt.** Sonst stecken sie im Boden. `render.mjs nap measure` misst das an den echten Formen.
- **Geschwindigkeit:** Haare, die eine Stelle nicht treffen können, werden im Shader übersprungen (gleiches Bild), und verdeckte Katzen haben eine leichte Zweitfassung.
