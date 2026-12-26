---
type: Workflow Rule
title: Trend-Check vor jeder Folge
description: Erst schauen, was gerade Views bekommt, dann drei Themen im festen Kanalthema empfehlen; Befehl, Lesehilfe und Messfallen.
tags: [factory, trends, hook, research]
sources:
  - id: feedback
    resource: chat:2026-12-23
  - id: tool
    resource: repo:packages/platforms/trends/scan.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T19:00:00Z"
status: draft
---

# Trend-Check vor jeder Folge

Wunsch des Menschen: vor jeder Folge zuerst ansehen, was gerade Millionen Views bekommt, und dann
eine Empfehlung geben. Davor kommen die [eigenen Zahlen](eigene-zahlen.md). **Das Thema des Kanals bleibt dabei gleich.**

- **Befehl:** `npm run trends` im Kanalordner oder `npm run trends -- <slug>` in der Repo-Wurzel. Suchwörter und festes Thema stehen in
  `channels/<slug>/content/trends.json`. Der Bericht landet lokal in `channels/<slug>/build/trends/`.
- **Views pro Tag zählen**, nicht die Gesamtzahl. Sonst gewinnen immer die ältesten Videos.
- **Muster übernehmen, nicht Inhalte:** das Versprechen im ersten Satz, die Länge, das erste Bild.
- **Vorsicht bei großen Kanälen und Werbung:** Videos von OpenAI, Google oder Firmenanzeigen haben
  Reichweite, die ein neuer Kanal mit demselben Thema nicht bekommt.
- **Stichprobe:** Das Werkzeug sieht nur, was die Suche für die USA zeigt. Es ist keine Hitliste.
- **„Not read“ heißt unbekannt**, nie null Views. Shorts zeigen ihre Views nicht im Suchergebnis,
  darum wird jede Videoseite einzeln gelesen.
- Der Google-Zugang der Factory (`youtube-oauth.json`) ist für den Trend-Check nicht nötig.

## Stand 2026-12-23

- **3D und KI:** Murmelbahn-Shorts bekommen bis zu 245.000 Views am Tag, ruhige Blender-Schleifen
  über eine Million. „Claude 3D Builds“ ist zwei Tage alt und läuft stark.
- **Coding:** Listen mit Claude-Code-Skills liegen bei rund 110.000 Views, Vergleiche von DeepSeek
  und Opus meist unter 6.000.
- Der Name „Sculta“ zieht nicht (bestes Short mit dem Namen im Titel: 7.000). Der Größenvergleich
  „953 MB gegen 1,7 MB“ zieht (146.000).

## Stand 2026-12-24: Zeichentrick und „Was wäre wenn“

- Der Mensch hat bestätigt: Recherche gilt **für alle Kanäle, vor jeder neuen Folge**.
- Es ziehen kurze Clips (18–30 s) mit einem absurden Bild, das man ohne Ton in einer Sekunde versteht,
  und einem Thema, das jeder kennt. Allgemeine Fragen („alle springen gleichzeitig“) bleiben um 1.200 Views.
- Zahlen: `channels/stupidwhatif/docs/wiki/what-hits.md`.
