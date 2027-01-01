---
type: Workflow Rule
title: Film-Pipeline und Vermutungen
description: Vierzehn feste Schritte von den eigenen Zahlen bis zum Urteil, ein Befehl dafür, und wie eine Vermutung lebt und stirbt.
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
  at: "2027-01-01T09:48:25Z"
status: draft
---

# Film-Pipeline und Vermutungen

Auftrag des Menschen: ein fester Ablauf, der ständig gute Filme liefert und am Ende sagt, welche Vermutung stimmt. Skill: `viral-film`.

`npm run viral -- renderbots [Folge] [go]`: lernen → Markt → Ideen → Wahl → Wette → Anfang → Bau → Messung → Aussehen und Ton → Rat → Bild → Freigabe → TikTok und Instagram → Urteil.
Die Maschine misst, fragt die Berater, sperrt und merkt sich alles. Ideen, Bau und Entscheidung bleiben beim Manager. **Kein Ablauf garantiert Views**; er macht aus
jedem Film einen sauberen Test.

## Vermutungen

- **Liste:** `channels/<kanal>/content/theories.json`. Jede Wette nennt genau eine davon (`theory`).
- **Marken, vorher fest:** Mindestens 62 % bleiben: hält. Höchstens 58 %: falsch. Dazwischen offen.
- **Zwei Stunden sind ein Hinweis, 24 Stunden das Urteil.** Die frühe Quote ordnet die Filme schon richtig, liest sich aber zu niedrig: Fast alle stiegen später, 026 von „falsch“ auf „hält“.
  Vor 24 Stunden heißt ein Film darum erst ab 50 % abwärts „falsch“, und kein Film wird wegen schwacher Zahlen am ersten Tag heruntergenommen.
- **Zweimal falsch: tot**, die Pipeline nimmt keine Wette mehr darauf an. **Dreimal gehalten: belegt.** Alles andere bleibt Vermutung.

## Werden wir besser?

Frage des Menschen vom 30.12.2026. Ehrliche Antwort: **Nichts garantiert es, und bisher ist es nicht belegt.** `npm run better -- renderbots` prüft es nach jedem Film neu:

- **Filme:** Halten die neuesten fünf mehr Leute als die fünf davor, und wie oft macht das der Zufall?
- **Wissen:** Vor jeder Freigabe steht im `bet.json` ein `forecast` (Bleibequote in Prozent). Wir wissen erst etwas, wenn unsere Vorhersagen über mindestens acht Filme
  näher liegen als „so wie unser Durchschnitt“. Die Jury wird genauso gemessen. Vorhersagen nie nachträglich ändern.
- **Messen:** Unsere Filme streuen so stark, dass man für eine einzelne Eigenschaft rund 25 Filme mit und 25 ohne braucht. „Katze hilft“ oder „Ton hilft“ ist aus 18 Filmen nicht zu lesen.
  Aus den Messwerten von `lab` vorhergesagt, lagen wir sogar weiter daneben als mit dem Durchschnitt.

## Was am 1. Januar 2027 geprüft und geändert wurde

Ein unabhängiger Prüfer hat alle Filme, Runden und Vorhersagen nachgerechnet.

- **Bleiben entscheidet über Aufrufe**, auch ohne unseren stärksten Film. Uhrzeit, Abstand, Titel und Länge zeigen nichts, weder bei uns noch bei 1.397 fremden Shorts.
- **Die Jury und der blinde Richter sperren nicht mehr.** Bei den Filmen ab 018 hatte die Jury keine Verbindung zur Bleibequote; sie hatte nur gelernt, alte flache Filme von 3D zu trennen.
  Der Richter unterschied über 34 Runden nicht, was der Mensch mag und was nicht. Beide bleiben als Notiz.
- **Statt der Jury: drei Fragen an die ersten zwei Sekunden.** Bewegt sich die Ursache bis 0,4 s? Ist ein erstes Ergebnis bis 1,9 s fertig? Ist das nächste, größere Ding schon im Bild?
  Unsere fünf besten Filme ohne Worte sagen dreimal ja. Das ist im Nachhinein gesehen: Theorie `first-result-in-two-seconds`.
- **Statt des Richters: fremde Augen.** Jemand, der den Film nicht gebaut hat, sieht jede Sekunde groß an. Anlass war die Pfote, die in 042 im Ohr verschwand.
- **Vorhersagen starten beim eigenen Durchschnitt.** Wer mehr als 10 Punkte darüber tippt, nennt einen Film von uns, der das mit derselben Form schon geschafft hat.
- **Fürs Partnerprogramm zählen nur „engaged views“**, rund die Hälfte der öffentlichen Zahl. `npm run boss` rechnet jetzt damit.
- **Wie viele Filme ein Beweis braucht:** 20 Punkte Unterschied 9 mit und 9 ohne, 10 Punkte 34 und 34.

**Die blinde Jury, jetzt nur noch eine Notiz** (`npm run jury -- renderbots 034` oder `--file anfang.mp4`): Gemini sieht zwei Sekunden aus allen Filmen, nur mit Buchstaben, neu gemischt, und schätzt, wie viele bleiben.

- Zwei Läufe über 18 Filme mit bekannter Quote: Rangverbindung 0,59 und 0,50, durch Zufall in höchstens 2 von 100 Fällen. Das ist das Einzige, was bisher besser war als Raten.
- **Sie findet Verlierer, keine Gewinner.** Ihr unteres Drittel hielt klar weniger Leute, oberes und mittleres Drittel gleich viele. Darum sperrt die Pipeline nur das untere Drittel, und zwar
  **bevor** der Film gebaut wird: `work/opening.mp4`, zwei Sekunden mit Ton.
- **Vorbehalt:** Einige Filme kannte Gemini aus früheren Beratungen. Der saubere Test sind neue Filme; der erste Spruch über jeden zählt.
- Mehrmals fragen macht die Jury ruhiger, aber nicht klüger. Wie viele Runden ein Vergleich braucht: [Die Formel](/formel.md).
- **Entwürfe gegeneinander:** Zwei Sekunden je Entwurf bauen, alle zusammen mit der jetzigen Fassung zeigen, die Regel für den Sieger **vorher** festlegen. Bei 027 kam derselbe Entwurf
  in drei Runden auf Platz eins. Der Vorsprung schwankte aber stark (8, 9 und 3 Plätze), und die dritte Runde war zu schwach zum Zählen (Rangverbindung 0,34).
- Gemini lehnt manchmal ohne Zahl ab („I'm having a hard time“). Das sagt nichts über den Film; `jury` fragt bis zu dreimal.

**Der blinde Richter für Aussehen und Ton** (`npm run senses -- renderbots 034`), nach dem Fehler mit Folge 034 (30.12.2026): Der Film ging mit hässlicher Quetschung und kratzigem Ton
hinaus und musste nach zwei Stunden wieder herunter. Gemini hatte den Fehler zweimal genannt, der Manager hatte ihn mit einem Rechentest widerlegt. Die Sperre hält seit dem 1. Januar 2027 ein Mensch oder ein fremder Prüfer, nicht mehr der Richter.

- Der Richter sieht von jedem Film die drei schnellsten Momente **in dreifacher Zeitlupe** und dann sechs Sekunden mit Ton, nur mit Buchstaben. Im Standbild sah alles gut aus, in Bewegung nicht.
- Dabei sind Filme, über die der Mensch selbst geurteilt hat (`content/taste.json`). Erkennt der Richter dessen gute und schlechte über vier Runden im Mittel nicht, entscheidet der Mensch.
- **Erste Probe:** Unter 26 Filmen landete der abgelehnte auf dem vorletzten Platz, mit dem richtigen Grund. Das war auch Glück: Mit nur sechs Filmen je Runde
  stellte er in einer von zwei Runden den abgelehnten Film über den gelobten, und derselbe neue Film bekam erst 62, dann 31 Punkte. Darum zählt das Mittel aus mindestens vier Runden, und keine
  wird weggelassen, weil sie nicht passt.
- **Stand: Der Richter hat noch keine Stimme.** Am neuen 034 gab er in vier Runden dem gelobten Film im Mittel weniger als dem abgelehnten (Aussehen 47 gegen 49, Ton 38 gegen 55). Ein gutes
  und ein schlechtes Beispiel reichen nicht. Bis es mehr sind, sieht und hört der Mensch den Film vor der Veröffentlichung:
  `npm run senses -- renderbots 034 --look good --sound bad --said "…"`. Sein Wort schlägt den Richter und wird gleich ein neues Beispiel.
- **Alt gegen neu nebeneinander trifft besser als Punkte:** beide Fassungen in Zeitlupe in einem Bild, ohne zu sagen, welche neu ist, dann mit vertauschten Seiten. Die neue Quetschung gewann
  beide Male (64 zu 38, 58 zu 42), während die Punkte im Pulk keinen Unterschied zeigten.
- **Einfache Messwerte taugen dafür nicht:** Rauschanteil, Tonlücken und Bildsprünge trennten an denselben 26 Filmen nicht zwischen gut und schlecht.
- Neue Urteile des Menschen kommen sofort in `taste.json`, mit einer Kopie des Films in `build/taste/`. Je mehr dort steht, desto schärfer wird der Richter.
- **Ein Einwand gegen das Bild wird nur mit Bildern widerlegt,** Bild für Bild angesehen, nie mit einer Rechnung.

**Der Maßstab** (Mensch, 30.12.2026): 100.000 Aufrufe je Short. Der Rat schätzt jetzt für jede Idee die Chance darauf. Kein Film von uns war bisher dort.

**Zwei Tore vor den 100.000** (30.12.2026, 519 Shorts fremder Kanäle unter 1.000 Abos, Flops mitgezählt, eher zu freundlich, weil die Kanäle über starke Filme gefunden wurden):

- Die Filme häufen sich bei 1.000 bis 2.000 Aufrufen (27 %) und noch einmal bei 22.000 bis 46.000 (18 %). Über 22.000 kommen 26 %, über 46.000 noch 7 %, über 100.000 nur 2,5 %.
  Wer über 22.000 kommt, schafft in 10 % der Fälle 100.000; auf Kanälen mit 1.000 bis 10.000 Abos in 33 %.
- Likes je 1.000 Aufrufe sind bei steckengebliebenen und durchgebrochenen Filmen gleich (3,5 und 3,6). Sie erklären es nicht.
- **Keine Idee hat 50 %.** Gemini, ChatGPT und der Manager kommen einzeln auf 5 bis 8 % für die beste. Ehrlich ist die Rechnung über viele **verschiedene** Filme: bei 5 % sind es 14 für eine
  Chance von 50 %, bei 10 % sieben. Wer den Rat so lange fragt, bis er 50 % sagt, hat nur den Rat überredet.
- **Was auf kleinen Kanälen durchbricht:** ein Ding, eine Prüfung, eine Frage, die man durch Zuschauen beantwortet, ohne Ortswechsel. Unsere Filme waren kleine Geschichten mit vielen Orten.
- „Perfect fit“ sieht mit 49 % glänzend aus, aber alle Treffer gehören einem Kanal; ein kleiner schaffte bei sieben Versuchen keinen. Trefferquoten immer auch je Kanal zählen.

**Von anderen lernen heißt messen, nicht nachbauen:** `rivals` sucht Filme weit über dem Normalwert des eigenen Kanals. Daraus nehmen wir die Frage, die Zuschauer hält, nie Bild, Figur oder Ablauf.
Ein echter Vergleich zweier Anfänge an Fremden fehlt: YouTube testet nur Titel und Bilder langer Videos, Test-Reels bei Instagram brauchen je nach Quelle 200 bis 1.000 Follower.
Fast gleiche Fassungen auf YouTube hochzuladen gefährdet die Monetarisierung.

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

Gemini sieht und hört den Film. ChatGPT bekommt 24 Bilder, aber der kostenlose Zugang nimmt nur wenige und lässt sie danach **wortlos** weg; der Rat meldet das jetzt. Beide finden bei jeder Fassung etwas. Übernommen wird, was man selbst sieht oder messen kann. Wer den Film nach dem Rat ändert, misst neu
und zeigt ihn noch einmal; die Pipeline vergleicht dafür die Datei.
