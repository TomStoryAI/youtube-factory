---
type: Workflow Rule
title: Die Katze und das Loch
description: Wie eine feste Katze durch ein zu kleines Loch passt; weicher Körper aus Scheiben, Gummiring, Blick durch die offene Tür.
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

Folge 034. Der ganze Film: `node tools/door/make.mjs` (nur Ton: `… make.mjs sound`).

- **Ein Körper aus Teig** (`flow.mjs`): 177 Scheiben, jede mit eigener Breite und Länge, an Federn. Der Ring drückt sie schmal, dafür wird sie länger, der Rest quillt daneben. Alles an ihr
  (Fell, Augen, Pfoten, Schatten) läuft im Shader durch dieselben Scheiben.
- **Das Loch gibt nach:** ein dicker Ring aus rosa Gummi. Er weitet sich, wird mitgezogen, schwingt zurück und liegt immer an. Ein starrer weißer Ring sah aus wie Durchstoßen.
- **Der Ring sitzt, wo die Lippe ist:** Schmalste Stelle und Gummi wandern zusammen. Vorher war sie in der Wandmitte am schmalsten und das Gummi stand daneben: dreimal
  hintereinander sah der blinde Richter „Kopf geht durch den Ring“, und er hatte recht.
- **Ohren anlegen,** bevor das Gummi kommt, und drüben wieder aufstellen. Stehende Ohren stachen neben dem Loch in die Wand.
- **Zeit zum Hinsehen:** Der Hintern gleitet in rund einer halben Sekunde durch, nicht in 0,15.
- **Beine und Schwanz ganz zuletzt,** gestreckt und nebeneinander, als Teil derselben Form. Sonst zerschneidet der Ring sie in Stücke.
- **Von der Seite, nicht von vorn:** Von vorn verdeckt der Bauch das Loch. Bei 45° sieht man den weißen Ring, und durch die offene Tür die andere Hälfte der Katze.
  Dieses Bild erklärt den Film ohne Wort.
- **Gelenkte Pfoten durch ein Loch:** Erst zurückziehen, dann der Kopf, dann einzeln unter dem Kinn heraus. Gleichzeitig stecken sie im Gesicht.
- **Loch in der Wand:** Eine Türöffnung, die den Rand der Fläche berührt, gehört in den Umriss, nicht in `holes`. Sonst bleibt sie zu.
- **Nah und fertig in zwei Sekunden:** Drei Anfänge mit kleiner Katze vor flacher Wand schlugen je 7 von 18 bekannten Filmen. Das gequetschte Gesicht aus der Nähe, das mit
  einem Ruck freikommt, schlug mit Größenangaben 14 und 15 von 18.
- **Bewegung aus Wan 2.2 (lokal):** seit 30.12.2026 der Weg für diese Folge, siehe [Wan 2.2 auf diesem Rechner](/wan.md).

## Warum die erste Fassung herunter musste

Der Test prüfte nur, dass im Loch nichts breiter ist als das Loch. Das stimmte, und trotzdem sah es falsch aus: Der Hintern wurde in neun Bildern zur flachen Platte, die Beine lagen als weißer
Balken darüber, der Ring bewegte sich nicht. Jetzt prüft `flow.test.mjs` auch Form, Gewicht, Tempo, Luft am Ring und rutschende Pfoten, und danach schaut der blinde Richter in Zeitlupe
([Film-Pipeline](https://github.com/TomStoryAI/youtube-factory/blob/main/wiki/film-pipeline.md)).

## Der ganze Film

- **Ein Weg für alle Löcher:** `show.mjs` beschreibt sie immer so, als liefe sie geradeaus durch ein Loch; `yaw` dreht sie. Hin und zurück sind dadurch dieselbe Bewegung, und jedes
  Loch braucht nur fünf Zeiten (Start, Gesicht frei, Hintern fest, Hintern frei, weg von der Wand).
- **Füße rutschen nicht:** Der Schritt hängt am gelaufenen Weg und nicht an der Zeit. Nur wenn sie feststeckt, laufen die Füße weiter und kommen nicht voran.
- **Schleife:** Die letzten Bilder mischen in die Pose des Anfangs, eine Filmlänge früher gerechnet. Bild und Ton sind an der Naht gleich; der Ton wird zweimal hintereinander gelegt
  und nur die zweite Runde behalten.
- **Nur Töne, kein Geräusch:** Holz und Daumenklavier wie beim Domino, die Melodie läuft durch. Drücken klettert eine Tonleiter hinauf, Durchgleiten ist ein Pfiff nach oben, dann Plopp.
  Das Kratzen von Fell am Rand fand der Mensch weder beruhigend noch lustig.
- **Kamera ohne Schnitt:** nah für Gesichter, von der Seite, wenn der Hintern bei uns steckt. Erst nach Sekunde drei zurückfahren, sonst wird sie genau dann klein, wenn Leute wegwischen.
- **Der Test fand, was das Auge nicht sah:** Beim Drehen streifte ihr Kopf die offene Tür. Erst drehen, dann hinübergehen.
