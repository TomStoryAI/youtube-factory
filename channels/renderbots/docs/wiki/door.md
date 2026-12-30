---
type: Workflow Rule
title: Die Katze und das Loch
description: Wie eine feste Katze durch ein zu kleines Loch passt; Quetschung im Shader, gleiches Gewicht, Blick durch die offene Tür.
tags: [renderbots, three, katze, shader, anfang]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/door/model.mjs
  - id: katze
    resource: repo:channels/renderbots/tools/door/cat.js
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-30T13:17:43Z"
status: draft
---

# Die Katze und das Loch

Folge 034. Der ganze Film: `node tools/door/make.mjs` (nur Ton: `… make.mjs sound`), Anfänge einzeln: `node tools/door/drafts.mjs a` bis `f`.

- **Eine Formel für alles:** Fell, Augen, Schnurrhaare und Pfoten laufen im Shader durch dieselbe Quetschung (`squeezed` im Modell, `squeeze` in `cat.js`). In der Wand ist
  nichts breiter als das Loch, darum kann dort nichts durchstoßen. Der Schatten braucht dieselbe Formel, sonst passt er nicht zur Katze.
- **Sie bleibt gleich schwer:** Was die Wand wegnimmt, kommt als Wulst daneben heraus. `bulgeAt` rechnet ihn für jedes Bild aus. So sieht sie fest aus und nicht flüssig.
- **Von der Seite, nicht von vorn:** Von vorn verdeckt der Bauch das Loch. Bei 45° sieht man den weißen Ring, und durch die offene Tür die andere Hälfte der Katze.
  Dieses Bild erklärt den Film ohne Wort.
- **Gelenkte Pfoten durch ein Loch:** Erst zurückziehen, dann der Kopf, dann einzeln unter dem Kinn heraus. Gleichzeitig stecken sie im Gesicht.
- **Loch in der Wand:** Eine Türöffnung, die den Rand der Fläche berührt, gehört in den Umriss, nicht in `holes`. Sonst bleibt sie zu.
- **Nah und fertig in zwei Sekunden:** Drei Anfänge mit kleiner Katze vor flacher Wand schlugen je 7 von 18 bekannten Filmen. Das gequetschte Gesicht aus der Nähe, das mit
  einem Ruck freikommt, schlug mit Größenangaben 14 und 15 von 18.
- **Bewegung aus Wan 2.2 (lokal):** `tools/door/wan.mjs` gibt Wan das erste und das letzte Bild aus der 3D-Szene. Die Kamera steht dabei ganz still (`clean`). Noch nicht getestet.

## Der ganze Film

- **Ein Weg für alle Löcher:** `show.mjs` beschreibt sie immer so, als liefe sie geradeaus durch ein Loch; `yaw` dreht sie. Hin und zurück sind dadurch dieselbe Bewegung, und jedes
  Loch braucht nur fünf Zeiten (Start, Gesicht frei, Hintern fest, Hintern frei, weg von der Wand).
- **Füße rutschen nicht:** Der Schritt hängt am gelaufenen Weg und nicht an der Zeit. Nur wenn sie feststeckt, laufen die Füße weiter und kommen nicht voran.
- **Schleife:** Die letzten Bilder mischen in die Pose des Anfangs, eine Filmlänge früher gerechnet. Bild und Ton sind an der Naht gleich; der Ton wird zweimal hintereinander gelegt
  und nur die zweite Runde behalten.
- **Die Melodie hält die Luft an,** solange sie feststeckt, und steigt mit jedem kleineren Loch. Stille vor dem Plopp macht den Plopp.
- **Kamera ohne Schnitt:** nah für Gesichter, von der Seite, wenn der Hintern bei uns steckt. Erst nach Sekunde drei zurückfahren, sonst wird sie genau dann klein, wenn Leute wegwischen.
- **Der Test fand, was das Auge nicht sah:** Beim Drehen streifte ihr Kopf die offene Tür. Erst drehen, dann hinübergehen.
