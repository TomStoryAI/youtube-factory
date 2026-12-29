---
type: Workflow Rule
title: "Stimmgabeln"
description: "Folge 030: Hamster muss bei fünf sanften Stimmgabeln wach bleiben; Wasser, Sand, Pudding, Flaum, dann schnurrt die Katze."
tags: [renderbots, three, hamster, ton, asmr]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/fork/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/fork/film.js
  - id: ton
    resource: repo:channels/renderbots/tools/fork/sound.mjs
  - id: schnurren
    resource: repo:channels/renderbots/tools/fork/purr.mjs
  - id: mensch
    resource: chat:2026-12-29
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T10:40:00Z"
status: draft
---

# Stimmgabeln

„Try to stay awake“: fünf Gabeln von 512 bis 32 Hz, eine Anzeige, die fällt, und am Ende die Katze. Bau: `node tools/fork/make.mjs`.

- **Lustig und beruhigend schlägt technisch.** Fassung 2 (neun Gabeln, lange Prüftöne) lehnte der Mensch ab. Sein Befund: Die Dominos (018) liefen, weil sie
  ein bisschen lustig waren und beruhigten. Fassung 3 behält nur Hamster und Gabeln.
- **Nichts Schrilles.** Der höchste Ton ist 512 Hz. Jeder Ton blüht in 20 ms auf, klingt lange aus und ist je Ohr um 0,28 Hz verstimmt, dadurch atmet er.
- **Schnurren messen, nicht raten.** Alle 37 ms ein harter Puls, 4 ms ungleich, 3 dB Sprünge, dazwischen Luft, aus und ein mit kurzer Wende. Ein gleichmäßiger
  Takt klingt nach Maschine. `catPurr()` ist für andere Filme da, ein Test prüft den Takt.
- **Sand, der sich ordnet:** `settle()` schiebt jedes Korn auf die Linie, die auf einer schwingenden Platte stillsteht. Die Farbe richtet sich nach dem Ziel, so
  wird aus buntem Rauschen ein Regenbogen.
- **Sättigung drückt das Leise platt.** Mit zu viel Pegel vor `tanh` blieben 2 LU Dynamik, mit weniger 7 LU.
- **Der Zuschauer spielt mit:** Die Anzeige gilt ihm und dem Hamster, das Ende fragt ihn.
- **Pfoten messen:** `render.mjs fork measure` misst die Beine der Katze gegen seinen Körper. Er rutschte erst durch ihr Bein.
- **Langes Fell verschluckt die Augen.** Das Gesicht hat eine eigene, kürzere Haarlänge (`fur.face`).
