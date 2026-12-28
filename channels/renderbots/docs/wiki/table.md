---
type: Workflow Rule
title: Tisch-Film mit der starrenden Katze
description: Wie Folge 019 gebaut ist und welche Teile (sitzende Katze, Welten, Splitter, Riesen-Schleife) wieder benutzt werden können.
tags: [renderbots, three, katze, schleife]
sources:
  - id: auftrag
    resource: chat:2026-12-28
  - id: modell
    resource: repo:channels/renderbots/tools/table/model.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-28T08:30:00Z"
status: draft
---

# Tisch-Film mit der starrenden Katze

Der Code von Folge 019 liegt in `tools/table/`, gebaut wird mit `node tools/table/make.mjs`. Licht und Fell kommen aus dem
[Domino-Film](domino.md).

- **Ein Witz, den jeder kennt:** Die Katze schiebt Dinge vom Tisch und schaut dabei den Zuschauer an. Halb geschlossene Lider
  (`lid` 0.4) machen den Blick, weit offene (0) den Schreck.
- **Größe ohne Spielzeug-Eindruck:** Tisch und Katze bleiben gleich groß, die Welt darunter schrumpft bei jedem Schritt
  (`worldSize`). Was zerbricht, liegt in seiner Welt und verschwindet mit ihr.
- **Alles in einem Bild:** Oben die Zahl, darunter Gesicht, Tischkante und Boden. Der Tisch ist niedrig, damit der Aufprall über
  der Titelleiste von YouTube liegt.
- **Schleife als Pointe:** Der kleine Tisch steht auf dem Tisch einer Riesenkatze (`levels`). Seine Trümmer und das Kätzchen
  liegen schon im ersten Bild da.
- **Scherben** (`scatter`): Die Wege der Teile werden einmal vorab gerechnet. Jeder Moment lässt sich so einzeln zeichnen.
- **Scharfer Himmel:** Der Himmel dreht sich mit der Linse, sonst wird jeder Stern zu einer Punktwolke.
- **Ton:** Musik auf Zehenspitzen, Pause vor jedem Aufprall, Stille vor der Erde.
