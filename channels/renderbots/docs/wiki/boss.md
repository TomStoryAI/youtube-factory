---
type: Workflow Rule
title: "Die Katze war immer der Boss"
description: "Folge 031: Die Katze sitzt still, sieben Zeitalter wechseln um sie herum, das letzte liegt in der Maschine."
tags: [renderbots, three, katze, geschichte, ki]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/boss/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/boss/film.js
  - id: ton
    resource: repo:channels/renderbots/tools/boss/sound.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T10:40:00Z"
status: draft
---

# Die Katze war immer der Boss

Höhle, Ägypten, Rom, Burg, Mond, heutiger Schreibtisch, Serverhalle. Idee vom Menschen. Bau: `node tools/boss/make.mjs`.

- **Alles steht still, nur die Zeit läuft.** Katze, Kamera und Tischkante bleiben am selben Ort; so versteht man jeden Wechsel in einem Augenblick.
- **Der Knall ist der Schnitt.** In jedem Zeitalter fällt ein Becher, 0,02 bis 0,12 s nach dem Aufprall kommt das nächste. Der letzte Becher zerbricht in der
  Steinzeit, das ist die Schleife. Ein Test prüft alle Zeiten.
- **Ihr Schieben spielt die Melodie, der Aufprall ist der fehlende Ton** (31.12.2026, nach dem Vorbild von [Folge 032](nap.md)): drei Töne, ein Blick, drei Töne, die in den
  Grundton des nächsten Zeitalters wollen; der Fall ist still. Marimba, Harfe, Flöte, Spieluhr, Glas, gedämpfte Saite, weiches E-Piano, dazu das echte Schnurren.
- **Jetzt spielt eine echte Harfe** (31.12.2026): Die gerechneten Töne nannte der Mensch „kind of shrill“. Er hörte vier Fassungen auf demselben Bild (`STYLES` in `sound.mjs`) und nahm `dream`.
- **Verworfen:** Summer, Blech, klappernde Rüstung, Pfeifen beim Fallen und lautes Schaben. Das war eine Wand aus Rauschen; blind gegeneinander gehört gewann die weiche Fassung
  in beiden Reihenfolgen deutlich.
- **Arme gehen über die Tischkante, nicht hindurch.** Schulter, Ellbogen und Handgelenk stehen im Modell, ein Test prüft jeden Punkt des Ärmels. Von hinten
  gesehen muss die Hand höher sein als der Ärmel, sonst ist sie unsichtbar.
- **Helle Zeitalter brauchen weniger Umgebungslicht** (0,42 bis 0,48), sonst werden Marmor und Sand blass.
- **Ein bekannter Witz muss schneller werden.** Fünf gleich lange Zeitalter wirkten wie Stillstand; jetzt ist jedes kürzer als das vorige.
- **Bildschirmtext füllt den Bildschirm.** Zwei Zeilen Chat waren auf dem Handy unlesbar, „ASKING THE BOSS“ allein sitzt.
- **4K** (`FINE = 2` in `film.js`): Geplant wird in 1080 × 1920, gezeichnet doppelt so fein. Erst dabei sieht man Stufen im Fell (`window.fineFur` verdoppelt die Schalen), Punktmuster
  im Leuchten (`tools/last/lens.js` liest dann ein weiches Bild) und Kreise statt Sterne (auf dem Mond ist die Blende fast zu). Rund 20 Minuten für 20 Sekunden; der Prozessor packt.
- **Getragene Dinge messen:** `node tools/boss/render.mjs boss measure` misst Pfote gegen Becher am wahren Umriss (`touch.js`), 30-mal je Sekunde, dazu
  seine Hand und beide Knöpfe. Unter 0 steckt etwas ineinander.
- **Nie eine Ausnahme in die Messung schreiben** (31.12.2026): Die alte Messung ließ die Pfote beim Schieben aus, „sie darf ja berühren“. Genau dort steckte sie fast eine Becherbreite
  tief, und der Mensch sah es zuerst. Berühren heißt 0, nicht beliebig tief. Jeder Becher hat jetzt seinen eigenen Abstand (`ROOM`), der Mann fasst die Tasse am Henkel.
- **Fertige Stücke werden wiederverwendet:** Nach einer Änderung am Film `p0*.h264` weglegen, sonst setzt `film` die alten Bilder zusammen.
