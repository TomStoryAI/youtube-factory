---
type: Workflow Rule
title: "Stimmgabeln"
description: "Folge 030: Hamster stupst neun Stimmgabeln an, jede doppelt so groß und eine Oktave tiefer; die letzte hört man nicht."
tags: [renderbots, three, hamster, ton, physik]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/fork/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/fork/film.js
  - id: ton
    resource: repo:channels/renderbots/tools/fork/sound.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T10:40:00Z"
status: draft
---

# Stimmgabeln

Neun Gabeln von 4096 bis 16 Hz (5 cm bis 13 m). Danach brummt es mit 27 Hz: die Katze schnurrt hinter ihm. Bau: `node tools/fork/make.mjs`.

- **Größer heißt tiefer.** Eine Stahlgabel, die in jeder Richtung doppelt so groß ist, klingt genau eine Oktave tiefer; `pitch()` im Modell prüft das. Der Rat
  wollte eine steigende Tonleiter, das wäre falsch gewesen.
- **Jeder Ton macht etwas anderes mit ihm:** Kerne fliegen, der Bauch wackelt, das Fell geht auf, er hüpft, er rutscht. Neunmal dieselbe Reaktion war langweilig.
- **Tiefe Töne hört kein Handy.** Dazu gehören Obertöne und ein Flattern im Takt der Gabel; das Schnurren besteht aus breiten Pulsen.
- **Langes Fell verschluckt die Augen.** Das Gesicht hat eine eigene, kürzere Haarlänge (`fur.face`).
- **Laufwege messen:** Der gerade Weg führte durch drei Gabeln. Jetzt geht er im Bogen, ein Test prüft den Abstand.
- **Stille darf kurz sein.** Zwei Stupser an die stumme Gabel waren einer zu viel. Beim allerersten Ton springt er jetzt vor Schreck hoch, damit in der ersten
  Sekunde etwas geschieht.
