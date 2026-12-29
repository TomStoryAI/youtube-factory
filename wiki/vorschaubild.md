---
type: Workflow Rule
title: Vorschaubilder für Shorts
description: Jeder Film bekommt ein Vorschaubild mit einem großen Gesicht, einem Ding und zwei Zeilen; ein Befehl setzt es, sobald YouTube es wirklich übernimmt.
tags: [release, youtube, vorschaubild, shorts, qualitaet]
sources:
  - id: werkzeug
    resource: repo:channels/renderbots/tools/cover/make.mjs
  - id: befehl
    resource: repo:packages/platforms/cli/publish.ts
  - id: hilfe
    resource: https://support.google.com/youtube/answer/72431
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T11:55:00Z"
status: draft
---

# Vorschaubilder für Shorts

Mensch, 29.12.2026: „The domino one has a great thumbnail the other episodes dont." Grund: Nur Film 018 hatte ein eigenes Bild. Alle
anderen zeigten im Shorts-Tab ein zufälliges Bild aus dem Film.

## Warum YouTube die Bilder ignoriert hat

Der Shorts-Tab zeigt `i.ytimg.com/vi/<id>/sardefault.jpg`, wenn es das gibt, sonst ein automatisches Bild (`oar1` bis `oar3`). Ein
Vorschaubild, das direkt nach dem Hochladen kommt, landet dort nicht. Dasselbe Bild später noch einmal gesetzt wirkt sofort (an 022 und
024 gemessen: vorher 404, danach 200). Deshalb setzt `--covers` Bilder erst zehn Minuten nach der Veröffentlichung.

Das eigene Bild erscheint auf der Kanalseite, in der Suche, in Abos und auf der Startseite. Im Shorts-Feed selbst zählt weiter die erste
Sekunde des Films.

## So sieht ein gutes Bild aus

- **Ein großes Gesicht**, das uns ansieht, und **ein Ding**, um das es geht. Nichts Drittes.
- **Zwei Zeilen, höchstens fünf Wörter:** die erste weiß, die zweite gelb. Sie machen neugierig und wiederholen nicht den Titel:
  „IT CAME BACK", „HE TRUSTS ME", „DON'T PULL IT!". Keine Zahl, die ohne den Film nichts bedeutet.
- **Heller, ruhiger Hintergrund** hinter den Wörtern. Wörter nie über Augen oder über das Ding.
- **Mitte zählt:** Das Raster schneidet auf 3:4. Oben und unten 240 Pixel frei lassen.
- **Klein prüfen:** Alle Bilder nebeneinander, 180 Pixel breit. Fällt eines ab, neu machen.
- **Ehrlich:** Das Bild zeigt etwas, das im Film vorkommt.

## Ablauf bei jeder Folge

1. `work/cover.json` schreiben: `from` (Bild ohne Schrift aus dem Film), `crop`, `words`. Erklärung im Kopf des Werkzeugs.
2. `npm run episode:cover -- <id>` im Ordner von Clanker Studio zeichnet `work/thumbnail.jpg`. Andere Kanäle legen die Datei selbst ab.
3. Neben das Bild von 018 legen und vergleichen, dann erst veröffentlichen. Mit `"covers": true` in `channel.json` verweigert
   `episode:release` einen Film ohne Vorschaubild.
4. **Nach der Veröffentlichung und zu Beginn jeder Sitzung:** `npm run episode:release -- --covers`. Der Befehl setzt jedes neue oder
   geänderte Bild öffentlicher Filme, lässt geplante Filme warten und merkt sich den Stand in `work/release.json`. `--check` zeigt nur an.

Mehr rund um den Kanal: [Geld verdienen](/geld-verdienen.md).
