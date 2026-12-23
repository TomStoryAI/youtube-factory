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
