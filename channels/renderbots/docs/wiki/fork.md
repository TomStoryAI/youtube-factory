---
type: Workflow Rule
title: "Stimmgabeln"
description: "Folge 030: Hamster schlägt mit einem Hämmerchen fünf sanfte Stimmgabeln und muss wach bleiben; echtes Schnurren, echte Schleife, keine Wörter."
tags: [renderbots, three, hamster, ton, schleife]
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

Fünf Gabeln von 512 bis 32 Hz, eine Anzeige, die fällt, und am Ende die Katze. Bau: `node tools/fork/make.mjs`.

- **Lustig und beruhigend schlägt technisch.** Fassung 2 (neun Gabeln, lange Prüftöne) lehnte der Mensch ab. Sein Befund: Die Dominos (018) liefen, weil sie
  ein bisschen lustig waren und beruhigten. Fassung 3 behält nur Hamster und Gabeln.
- **Nichts Schrilles.** Der höchste Ton ist 512 Hz. Jeder Ton blüht in 20 ms auf, klingt lange aus und ist je Ohr um 0,28 Hz verstimmt, dadurch atmet er.
- **Schnurren nicht berechnen.** Zwei berechnete Fassungen fand der Mensch schlecht, auch die nach Messungen gebaute. Jetzt schnurrt eine echte Katze
  (gemeinfrei, Quelle in `purr.mjs`, Datei nur lokal unter `.cache/sounds`). Nur das leise Einatmen wird angehoben. Für Tiere immer zuerst eine freie
  Aufnahme suchen; Herunterladen braucht ein Ja des Menschen.
- **Vor dem Schnurren darf nichts im Takt brummen.** Unter der Rutschpartie lag ein 32-Hz-Brummen wie von einem Handy, direkt vor der echten Katze. Gemini hörte
  deshalb ein künstliches Schnurren. Jetzt ist dort nur Gras.
- **Die Schleife braucht einen Grund.** Fassung 3 endete auf dem schlafenden Hamster, das war keine. Jetzt schreckt er hoch, rennt an allen Gabeln vorbei zurück und
  schlägt die erste. Alles hinter der Kamera stellt sich dabei zurück (`r` in `film.js`), und der Ton läuft im Kreis: Was am Ende klingt, klingt am Anfang aus.
  Ein Test vergleicht letztes und erstes Bild, ein anderer die Naht im Ton.
- **Bild statt Wörter:** Hammer und Anzeige reichen (Mensch: „that's good enough“). `hammer()` rechnet den Schlag so, dass er den Stahl genau trifft.
- **Kein „ASMR“** in Titel, Text oder Tags: Es schreckt Leute ab (Mensch).
- **Sand, der sich ordnet:** `settle()` schiebt jedes Korn auf die Linie, die auf einer schwingenden Platte stillsteht. Die Farbe richtet sich nach dem Ziel, so
  wird aus buntem Rauschen ein Regenbogen.
- **Sättigung drückt das Leise platt.** Mit zu viel Pegel vor `tanh` blieben 2 LU Dynamik, mit weniger 7 LU.
- **Pfoten messen:** `render.mjs fork measure` misst die Beine der Katze gegen seinen Körper. Er rutschte erst durch ihr Bein.
- **Langes Fell verschluckt die Augen.** Das Gesicht hat eine eigene, kürzere Haarlänge (`fur.face`).
