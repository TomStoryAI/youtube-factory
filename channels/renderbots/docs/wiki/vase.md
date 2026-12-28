---
type: Workflow Rule
title: Rette die Vase, KI-Duell gegen die Katze
description: Wie Folge 021 gebaut ist. Test mit Rapier, drei Streifen im Hochformat, Stimme aus einem Stück geschnitten, und welche Teile ein nächstes Duell wieder benutzt.
tags: [renderbots, three, arena, katze, physik]
sources:
  - id: aufgabe
    resource: repo:channels/renderbots/tools/arena/vase.md
  - id: test
    resource: repo:channels/renderbots/tools/arena/vase.mjs
  - id: modell
    resource: repo:channels/renderbots/tools/vase/model.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-28T10:20:00Z"
status: draft
---

# Rette die Vase, KI-Duell gegen die Katze

ChatGPT, Gemini und Claude schützen eine Vase mit je 10 Steinen. Die Katze schlägt jedes Mal härter. Bau in vier Schritten:
`ask-web.mjs` und `ask.mjs` (Fragen), `tools/vase/bake.mjs` (Test, 16 s), `tools/vase/make.mjs` (Ton und Bild, rund 9 Minuten).

- **Physik ohne Blender:** Rapier läuft in Node. Maße in 10 cm und zehnfache Schwerkraft, sonst wackeln Stapel. Vor dem Fragen den Test
  an eigenen Entwürfen prüfen: Er muss gute von schlechten trennen und bei 8, 16 und 32 Schritten je Bild ähnlich ausgehen.
- **Erst messen, dann texten:** Der Text der Stimme entstand nach den Ergebnissen. Ein Test prüft, dass Film und `results.json` übereinstimmen.
- **Das Bild darf den Test nicht ändern:** Eine Wand für das Bild hielt Steine auf, und eine Vase „überlebte“ plötzlich 15 statt 7 Hiebe.
  Deshalb steht im Test nur, was die Aufgabe nennt.
- **Drei Streifen im Hochformat:** Breite Regale passen nicht nebeneinander. Drei Streifen zu je 440 Pixeln zeigen alle im selben Moment.
  Unter Pixel 1560 liegt nur Boden, dort verdeckt YouTube das Bild.
- **Gesicht auf der Vase:** Zwei Augen und ein Mund, die Angst folgt dem letzten Hieb. Ohne sie ist es ein Statiktest.
- **Vorderbeine:** Die erste Fassung ging mit einem steifen Rohr als Arm hinaus und musste wieder herunter. Jetzt baut
  `tools/table/leg.js` jedes Bein: Schulter im Brustkorb, Ellbogen, schmales Handgelenk, Fell und Streifen wie am Körper. Die Schulter
  bleibt stehen, nur die Pfote bewegt sich. Wo wenig Bein im Bild ist, beginnt die Socke später (`sock`), sonst sieht man nur Weiß.
- **Vor jeder Veröffentlichung:** Jeden Körperteil der Figur in voller Größe ansehen, auch mitten in der Bewegung, nicht nur den Bogen mit
  kleinen Bildern. Den Rat ausdrücklich fragen, was am hässlichsten ist.
- **Stimme:** Ein einziger Aufruf, danach an den Pausen geschnitten und im Film verteilt. Das spart Guthaben und erlaubt neues Timing.
- **Ton aus dem Test:** `bumps()` findet Stöße als Sprünge der Geschwindigkeit; jeder Klang sitzt damit genau auf dem Bild.
