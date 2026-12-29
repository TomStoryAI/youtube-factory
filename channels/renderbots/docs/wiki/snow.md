---
type: Workflow Rule
title: "Schneeball um die Welt"
description: "Folge 024: ein Ball wächst über alle Größen, eine Kamera folgt ihm, und alles wird genau bei der Berührung gefressen."
tags: [renderbots, three, katze, schnee]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/snow/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/snow/film.js
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T07:40:00Z"
status: draft
---

# Schneeball um die Welt

Die Katze stupst einen 9-cm-Schneeball an. Er frisst alles bis zur Stadt, rollt um die Erde und kommt hinter ihr zurück.
Bau: `node tools/snow/make.mjs`.

- **Der Ball ist immer gleich groß im Bild, die Welt schrumpft.** So braucht es keine Zahlen von Zentimeter bis Kilometer in einer Szene.
- **Berührung ausrechnen, nicht setzen:** Der Zeitpunkt, an dem ein Ding gefressen wird, folgt aus Radius und Weg. Ein Test prüft, dass sich
  vorher nichts überschneidet und jeder Treffer im selben Bild zu hören ist.
- **Augenlider nie ganz schließen** (höchstens 0,58): Geschlossen sehen die Augen der Katze wie zwei Eier aus.
- **Rat zum ersten Schnitt:** Pause vor der Pointe um 0,85 s kürzer, Musik läuft durch.
