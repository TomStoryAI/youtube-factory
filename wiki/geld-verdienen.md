---
type: Decision Log
title: "Geld verdienen: Regeln, Weg und Kanäle"
description: Was das YouTube-Partnerprogramm verlangt, warum lange Videos der Weg sind, und welche Kanäle weiterlaufen.
tags: [factory, strategy, monetization, portfolio]
sources:
  - id: auftrag
    resource: chat:2026-12-27
  - id: regeln
    resource: https://support.google.com/youtube/answer/12843009
  - id: inhalte
    resource: https://support.google.com/youtube/answer/1311392
  - id: befehl
    resource: repo:packages/platforms/manager/plan.ts
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T18:29:08Z"
status: draft
---

# Geld verdienen: Regeln, Weg und Kanäle

Auftrag des Menschen: Die Kanäle sollen Geld verdienen, alle außer Pysio und Deep Build Lab stehen unter Leitung des
Agenten. Stand jederzeit: `npm run analytics`, dann `npm run boss`.

## Was YouTube verlangt

| Ziel | Abos | und eins von beiden |
|---|---|---|
| Fan-Finanzierung | 500 | 3.000 Stunden in 1 Jahr oder 3 Mio. Shorts-Views in 90 Tagen |
| Werbung bis 31.01.2027 | 1.000 | 4.000 Stunden oder 10 Mio. Shorts-Views |
| Werbung ab 01.02.2027 | 1.000 | 8.000 Stunden oder 20 Mio. Shorts-Views |

- **Shorts allein tragen nicht.** Ab Februar zahlt der Shorts-Topf nur in Monaten, in denen der Kanal 10 Mio. Views in
  90 Tagen hat. Views im Shorts-Feed zählen nicht als Stunden.
- **Es zählt der ganze Kanal.** Massenware, Schablonen und fast gleiche Videos kosten die Freigabe. Jede Folge braucht eine
  eigene Strecke, einen eigenen Verlauf und etwas zu erzählen.
- Ob ein Antrag, der am 31.01. noch offen ist, unter die alten Regeln fällt, sagt YouTube nicht.

## Der Weg

1. **Lange Filme sind das Produkt**, 8 Minuten und mehr. Shorts sind die Werbung dafür.
2. **Murmelrennen zuerst.** Unser einziger Ausreißer war ein Murmelrennen, und lange Länder-Rennen kleiner Kanäle laufen im
   Trend-Check stark. Gebaut wird mit der [Rennmaschine](../channels/renderbots/docs/wiki/race.md).
3. **Ein Film gilt nach einem Tag als messbar.** Neue Kanäle bekommen ein erstes Testpublikum. Wer es bei drei Filmen nie
   füllt, hört auf; wer weit darüber hinausgeht, bekommt mehr Filme.

## Kanäle

| Kanal | Entscheidung |
|---|---|
| Clanker Studio | Hauptkanal: Murmel-Cup lang, dazu Sprint-Shorts |
| Paper Mishap, Unfolded Wrong, Clay Thieves | Geplantes läuft aus, nichts Neues bis zu den Zahlen |
| Last One Running, BrainRotOnion | Nicht verbunden, darum noch kein Urteil: `npm run analytics:connect` |
| Wissens-Walter, Stupid What If | Stillgelegt, kein Film füllte das Testpublikum |
| Pumper Papst | War schon stillgelegt |

**Zweite Wette, falls die Murmeln nicht ziehen:** „What if“ als erzählte Geschichte von 15 bis 25 Minuten. Das hatte im
Trend-Check vom 27.12.2026 die größte Nachfrage überhaupt, kostet aber viel mehr Bilder und eine Stimme.
