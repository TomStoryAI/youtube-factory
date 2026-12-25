---
type: Research
title: "Bots vergleichen: Methode und Fallen"
description: Gleiche Aufgabe für zwei 3D-Werkzeuge, jedes Teil aus der Datei nachgemessen; Ergebnis Blender gegen Sculta.
tags: [renderbots, evidence, benchmark]
sources:
  - id: runs
    resource: repo:channels/renderbots/episodes/001-953-mb-vs-1-7-mb/work/evidence/runs.json
  - id: sculta
    resource: https://sculta3d.com/sculta-vs-blender/
  - id: props
    resource: repo:channels/renderbots/content/bench/props-2026-12-25.json
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T19:10:00Z"
status: draft
---

# Bots vergleichen: Methode und Fallen

| Median aus 3 Läufen | Blender | Sculta |
|---|---|---|
| Zeit | 70 s | 45 s |
| Länge des Bauskripts | 7,5 KB | 1,7 KB |
| Kosten | $0.35 | $0.36 |
| Prüfungen bestanden | 44/44 in allen Läufen | 44/44 in allen Läufen |

- **Sculta baut nur, es animiert nicht.** Bewegung kommt in unseren Filmen aus Blender.
- **Exakte Koordinaten in der Aufgabe** machen das Ergebnis messbar und beide Modelle gleich animierbar.
- **Falle:** Während der Messung nichts rendern. Ein eigener Render hat Runde 1 verfälscht (Blender 128 s
  statt 70 s). Die Runde wurde für beide Werkzeuge wiederholt und das in den Quellen vermerkt.
- **Größen selbst messen.** Das Projekt nennt 953 MB für Blender; auf unserem Rechner sind es 939,6 MB.
- Eine Aufgabe mit drei Läufen zeigt eine Richtung, keinen allgemeinen Sieger.
- Der Schutz vor zu vielen Blendern schlägt auch an, wenn das Wort „Blender“ nur im Text eines
  Shell-Befehls steht. Solche Dateien mit dem Schreibwerkzeug anlegen.

## Requisiten für einen Kurzfilm, 25.12.2026

Aufgabe: 6 Requisiten aus 23 Teilen in einer Datei, 52 Prüfungen. Je zwei Läufe, höchstens
0,625 $ pro Lauf.

| Weg | Kosten je Lauf | Bestanden | Zeit |
|---|---|---|---|
| Blender mit Opus | $0.66 und $0.60 | 52/52 und 52/52 | 205 s (an der Kostengrenze abgebrochen, Datei war fertig) und 148 s |
| Sculta mit ganzer Anleitung, Opus | $0.64 und $0.63 | **0/52** und 52/52 | an der Kostengrenze abgebrochen |
| Sculta mit Spickzettel, eine Antwort, Opus | $0.23 und $0.22 | 52/52 und 52/52 | 87 s und 92 s |
| Sculta mit Spickzettel, eine Antwort, Sonnet | $0.09 und $0.09 | 52/52 und **0/52** | 50 s, einmal Syntaxfehler |

- **Nicht Sculta selbst spart, sondern der kurze Weg.** Mit der ganzen Anleitung war es so teuer wie Blender.
  Mit einer Seite Spickzettel und nur einer Antwort kostet es rund ein Drittel.
- **Sonnet ist noch billiger, aber nicht verlässlich:** einer von zwei Läufen lieferte nichts.
- Im Bild waren die Requisiten der gültigen Läufe gleich gut; Sonnet etwas schlichter.
- Zwei Läufe je Weg sind eine Richtung, kein Beweis. Blender hatte keinen gleich kurzen Spickzettel; der Vergleich
  misst also Wege und nicht nur Werkzeuge.
- Zusammen $3.16. Aufgaben und Prüfer: `tools/bench/`. Das könnte eine eigene Folge werden.
