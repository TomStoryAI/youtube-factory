---
type: Workflow Rule
title: Wan 2.2 auf diesem Rechner
description: Für die Katze abgelehnt (sieht in jeder Einstellung anders aus); wie Bild malen, bewegen, glätten und schneiden ging und was schiefging.
tags: [renderbots, wan, comfyui, katze, animation]
sources:
  - id: werkzeuge
    resource: repo:channels/renderbots/tools/wan/comfy.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-30T18:25:00Z"
status: draft
---

# Wan 2.2 auf diesem Rechner

Der Mensch fand auch die zweite 3D-Fassung von 034 schrecklich („try using wan“). Nicht die Bewegung war das Problem, sondern die Figur: steif, Lider aus Plastik.

**Urteil des Menschen (30.12.2026): „We shouldn't use Wan. The cat always looks different.“** Clanker Studio wird nicht mehr mit Wan gemacht. Jeder Schnitt war einzeln
lebendig, aber jede Einstellung zeigte eine andere Katze. Eine Figur, die der Kanal wiederholt, braucht **ein** Modell, das in jedem Bild dasselbe ist. Der Rest dieser Seite bleibt
für Filme ohne feste Figur.

## Der Weg

1. **Startbild malen:** `still.mjs` malt ein eigenes 3D-Bild neu, Stärke 5 von 8. Ort und Haltung bleiben, Fell und Blick kommen von Wan. Rund zwei Minuten.
2. **Bewegen:** `clip.mjs <shot.json>`, 480×848, 16 Bilder je Sekunde, höchstens 5 Sekunden, rund 8 bis 13 Minuten. Ein abgebrochener Lauf macht weiter, wo er war.
3. **Glätten:** `large.mjs --draft` für den Rohschnitt; ohne `--draft` auch scharf, aber fast drei Minuten je 12 Bilder.
4. **Schneiden und Ton:** `film.mjs <film.json>`; jede sichtbare Bewegung bekommt darin ihre Sekunde und ihren Klang.

## Was gilt

- **Nur einmal malen.** Jeder weitere Durchgang macht das Bild bunter und flacher, bis es ein Comic ist. Fehler von Hand ausbessern (`ginger.mjs`, `behind.mjs`).
- **Eine flache Skizze gibt eine flache Katze.** Als Vorlage taugen 3D-Bilder und ausgeschnittenes Fell, keine Farbflächen.
- **Dieselben Worte für dieselbe Katze** in jedem Bild („long-haired, plain ginger, white muzzle“). Sonst steht im nächsten Schnitt eine getigerte.
- **Eine Handlung mit Reihenfolge** beschreiben: schaut links, schnuppert, drückt, Kopf springt heraus. Das spielte Wan genau so.
- **Verschwinden braucht ein Endbild,** und auch dann nur die gute Sekunde nehmen: Danach flog der Ring durchs Zimmer. Der Rest ist ein eigener, gezeichneter Ring.
- **Die Verbotsliste wirkt nicht:** Bei der schnellen Einstellung (cfg 1) wird sie nicht gelesen. Alles positiv sagen.
- **Eine Grafikkarte für alle Sitzungen:** Die Werkzeuge warten, bis 45 Sekunden lang niemand rechnet. `WAN_FIRST=1` nur, wenn die andere Sitzung zugestimmt hat.
