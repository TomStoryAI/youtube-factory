---
type: Workflow Rule
title: Film-Pipeline und Vermutungen
description: Zwölf feste Schritte von den eigenen Zahlen bis zum Urteil, ein Befehl dafür, und wie eine Vermutung lebt und stirbt.
tags: [factory, pipeline, analyse, sound, council]
sources:
  - id: auftrag
    resource: chat:2026-12-30
  - id: befehl
    resource: repo:packages/platforms/tools/lab/viral.mjs
  - id: regeln
    resource: repo:packages/platforms/tools/lab/rules.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-30T09:14:44Z"
status: draft
---

# Film-Pipeline und Vermutungen

Auftrag des Menschen: ein fester Ablauf, der ständig gute Filme liefert und am Ende sagt, welche Vermutung stimmt. Skill: `viral-film`.

`npm run viral -- renderbots [Folge] [go]`: lernen → Markt → Ideen → Wahl → Wette → Bau → Messung → Rat → Bild → Freigabe → TikTok und Instagram → Urteil.
Die Maschine misst, fragt die Berater, sperrt und merkt sich alles. Ideen, Bau und Entscheidung bleiben beim Manager. **Kein Ablauf garantiert Views**; er macht aus
jedem Film einen sauberen Test.

## Vermutungen

- **Liste:** `channels/<kanal>/content/theories.json`. Jede Wette nennt genau eine davon (`theory`).
- **Marken, vorher fest:** Mindestens 62 % bleiben: hält. Höchstens 58 %: falsch. Dazwischen offen.
- **Zwei Stunden sind ein Hinweis, 24 Stunden das Urteil.** Die Quote von Folge 026 wanderte zwischen der neunten Stunde und dem nächsten Morgen um mehrere Punkte.
- **Zweimal falsch: tot**, die Pipeline nimmt keine Wette mehr darauf an. **Dreimal gehalten: belegt.** Alles andere bleibt Vermutung.

## Was die Analyse vom 30.12.2026 zeigt

`npm run lab -- renderbots` misst jeden Film (Ton, Bild, Bewegung, Schnitte) und vergleicht mit der Bleibequote. 17 Filme, 22 Eigenschaften.

- **Ton ist die stärkste Spur, aber nicht bewiesen:** Filme, die leise anfangen und dann wachsen, hielten mehr Leute. Eine so starke Verbindung findet man unter 22
  Eigenschaften auch bei reinem Zufall in etwa drei von zehn Fällen. Darum testete Folge 033 genau das (Ergebnis unten).
- **Schwächere Spuren:** ein ruhiges, helles erstes Bild.
- **Ohne Verbindung:** Bewegung in der ersten Sekunde, Farbe, Zahl der Schnitte, Tonhöhe. Unser zweitbester Film bewegt sich am Anfang kaum. Darum ist Bewegung in der Messung nur
  ein Hinweis und keine Sperre.
- **Unser Lautmachen hat die Spannung eingeebnet:** `loudnorm` hebt leise Stellen an. Mit `finish(out, loud, { range: true })` bleibt der Unterschied erhalten.

## Ergebnis der ersten Folge aus der Pipeline

033 (Popcorn, leiser Anfang) liegt nach gut zwei Stunden klar unter der unteren Marke. Das Urteil folgt nach 24 Stunden, die Richtung ist deutlich.

- **Ton allein hält niemanden.** Mit 033 wird die Spur „leise anfangen, dann wachsen“ schwächer. Sie bleibt ein Mittel, ist aber kein Grund für einen Film.
- **Der eigentliche Fehler: kein Einsatz im ersten Bild.** 033 zeigt ein Korn auf grauem Grund; dass ein Haus auf dem Spiel steht, sieht man nach 13 Sekunden. Unsere eigene Regel war
  bekannt, aber nichts sperrte den Verstoß. Jetzt braucht jede Idee ein Feld `stake`: Wer kann im ersten Bild was verlieren?
- **Die Berater lagen richtig.** Beide gaben dem Film wenig Chancen und nannten Sekunde zwei als Ausstieg. Ich habe nur die Pfanne heller gemacht. Sagen beide „kein Grund zu
  bleiben“, ist die Idee das Problem und nicht das Licht.
- **Erste Bilder nebeneinander legen:** `npm run lab -- renderbots --sheet`, bester Film links. Bei den fünf besten 3D-Filmen liegt im ersten Bild schon eine Pfote an einem Ding, und man ahnt den
  Schaden. Das ist im Nachhinein gesehen, also nur eine Vermutung (`culprit-first`), und 022, 028 und 029 sprechen eher dagegen. Test ist Folge 034.

## Was der Markt zeigt

`npm run rivals -- renderbots` vergleicht Filme mit dem Mittelwert ihres **eigenen** Kanals: 1.314 Shorts, 46 Kanäle, 90 Tage. Millionen bei einem Riesenkanal sagen nichts über die Idee.

- Rund 8 % aller Filme laufen viermal so gut wie ihr Kanal und über 100.000 Views. Mit Lied oder Melodie im Titel sind es 13 %, mit winzig gegen riesig 15 %, mit Domino 12 %.
- **Grenze:** Lied-Titel schlagen den Rest des eigenen Kanals nur bei vier von acht Kanälen. „Which song is the bouncing balls playing?“ lief mit 6,5 Mio. und in anderen Fassungen mit 20.000.

## Grenzen der Berater

Gemini sieht und hört den Film, ChatGPT nur Text. Beide finden bei jeder Fassung etwas. Übernommen wird, was man selbst sieht oder messen kann. Wer den Film nach dem Rat ändert, misst neu
und zeigt ihn noch einmal; die Pipeline vergleicht dafür die Datei.
