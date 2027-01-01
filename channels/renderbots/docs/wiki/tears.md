---
type: Workflow Rule
title: "Vier stumme Filme, die zu Tränen rühren sollen"
description: "Die Katze in Blender, echte Menschen auf einer Bank, keine Sprache: vier Prototypen, was eine rührende Geschichte braucht und wie man sie rendert."
tags: [renderbots, blender, emotion, katze, prototyp, ton]
sources:
  - id: filme
    resource: repo:channels/renderbots/tools/tears/films.py
  - id: zwei-schatten
    resource: repo:channels/renderbots/tools/tears/two_shadows.py
  - id: bewegung
    resource: repo:channels/renderbots/tools/tears/motion.py
  - id: arme
    resource: repo:channels/renderbots/tools/tears/arms.py
  - id: katze
    resource: repo:channels/renderbots/tools/tears/cat.py
  - id: ton
    resource: repo:channels/renderbots/tools/tears/sound.py
generated:
  by: claude-code/claude-opus-5-6
  at: 2027-01-01T11:22:00Z
status: draft
---

# Vier stumme Filme, die zu Tränen rühren sollen

Prototypen vom 1. Januar 2027, noch ohne Zahlen. Ob sie wirken, weiß erst die Messung.

| Film | In einem Satz |
| --- | --- |
| Blume | Jemand legt jeden Tag eine Blume auf den Platz seiner Frau. Im Winter fehlt sie. |
| Schatten | Die Katze sitzt allein, ihr Schatten nicht. |
| Ball | Er vergisst sie jedes Mal. Am Ende ist sie zu schwach, ihn zu erinnern. |
| Neun Leben | Eine Katze gibt alle neun Leben demselben Menschen. |

## Urteil des Overlords und der fünfte Film

Am 1. Januar: Die vier Filme sind seltsam, der Schatten kommt am nächsten, aber die Botschaft fehlt. Daraus wurde `two`, nach seiner Geschichte:

1. Glückliche Zeit: Er spielt mit ihr. An der Wand ist nur ihr Schatten, er hat keinen.
2. Abends kommt sein Schatten, und er selbst verblasst.
3. Sie wartet durch die Jahreszeiten, legt sich hin und wird selbst zum Schatten.
4. Hoffnung: Ein Junge streichelt ein Kätzchen, hinter ihm tun die beiden alten Schatten dasselbe.

Zur ersten Vorschau: „The movie is great." Falsch waren die Hand am Stock, die Pfote durch das eigene Gesicht und das steife Winken. Klavier schlägt Harfe. Er will am Ende eine saubere Schleife: Junge und Kätzchen werden zu den beiden Alten, das letzte Bild führt ins erste.

**Regel daraus:** Erst das Glück zeigen, dann den Verlust, am Ende Hoffnung. Ein Kind muss den Film nacherzählen können.

## Was die Geschichte braucht

- **Nur der Zuschauer weiß es.** Stilles Geben, das der Beschenkte nicht sieht, war am 1. Januar das stärkste Muster der Trendsuche.
- **Band, Bedrohung, Rückkehr.** Erst gehört jemand zusammen, dann droht es zu enden, dann kommt es zurück.
- **Keine Schrift für die Zeit.** Abgenutzte Farbe, Jahreszeit und graues Fell erzählen sie. Nur die Zahl bei den neun Leben bleibt, sie ist die Geschichte.
- **Kein Trick mit dem Tod.** Liegt sie im Schnee, sieht man ihren Atem sofort.
- **Stille zählt als Ton.** Vor der Wende spielt zwei Sekunden lang nichts außer Wind.

## Was der Rat gesehen hat

Gemini sah alle vier Filme ohne Erklärung, ChatGPT gab keine Antwort.

- Blume zuerst fertig bauen: am meisten Gefühl, weil ein Ding (die Blume) alles trägt.
- Neun Leben hält am ehesten über die ersten drei Sekunden. Dass die Zahl ihre Leben zählt, hat Gemini nicht erkannt.
- Ball: Das Vergessen kam nicht an. Ein stilles Gesicht erklärt keine Krankheit.
- Schatten: zu abstrakt und am Anfang zu wenig Bewegung.

## Was beim Bauen galt

- Ihre Augen tragen den Film: große Pupille, innere Ecke des Lids oben, nie etwas davor.
- Nur-Schatten geht in EEVEE mit `visible_camera = False`. Die Sonne muss tief stehen, sonst verdeckt die Bank den Schatten.
- Jedes Bild hängt nur von der Zeit ab. Darum teilen sich zwei Blender die Arbeit, immer durch den Wächter.
- Die ersten vier haben 24 Bilder je Sekunde und 720 × 1280, `two` hat 60 und 1080 × 1920.

- Verblassen: dieselbe Bewegung wird mehrmals gerendert (Körper ohne Schatten, beides, nur Schatten), `make.py join` blendet über.
- **Bewegung messen, bevor gerendert wird:** `run.py motion.py two play,hello` prüft 60 Bilder je Sekunde auf Rucke, rutschende Pfoten und Pfoten im Holz. Der erste Sprung fiel durch, ebenso eine Katze, die im Sitzen über die Bank glitt.
- **Dieselbe Katze wie in unseren anderen Filmen:** rundlicher Körper, große runde Augen, kräftige Streifen, einzelne Haare sichtbar. Vor dem Rendern neben die Vorschaubilder der Folgen legen. Auch alt bleibt sie orange, dunkle Lider wirken krank.
- **Kontakte aus der Nähe ansehen** (`film.py --near Breite,Unterkante,Mitte`): Im ganzen Bild fällt eine Faust neben dem Stock nicht auf. `motion.py` meldet jetzt auch eine Pfote im eigenen Kopf.
- **Kein Arm im eigenen Körper:** Im ersten fertigen Film steckte seine linke Hand bis zu 20 cm im Bauch, und niemand hatte es gemessen. `run.py arms.py two play,hello` misst jetzt Haut gegen Haut, `motion.py` auch Stock gegen Mütze und Feder gegen Faust. Ist er zur Seite gedreht, ruht die hintere Hand auf dem hinteren Oberschenkel, und der Ellbogen zeigt nach außen.
- Sonnenstrahlen, Staub und Lichtfunken beim Verblassen legt `make.py join` darüber, das kostet keine Renderzeit. Alles läuft im Kreis der Filmlänge.
- **Wind in der Schleife:** Die letzte Einstellung bekommt eine Winduhr, die bei null im ersten Bild ankommt, sonst springen Blätter und Gras.
- **Ton in der Schleife:** Lautstärkefilter über drei Runden laufen lassen und die mittlere nehmen, sonst knackt die Nahtstelle.
- **Erst die Vorschau:** `PREVIEW=1 python make.py render two`, zeigen, dann auf das Ja des Overlords warten.
- Schnurren nur aus der echten Aufnahme, siehe [Geschmack](/geschmack.md). Die vier ersten Filme haben noch ein berechnetes.

## Befehle

```bash
cd channels/renderbots/tools/tears
E:/Python/python.exe make.py stills flower   # drei Bilder je Einstellung
E:/Python/python.exe make.py render flower
E:/Python/python.exe make.py sound flower
E:/Python/python.exe make.py join flower     # build/tears/flower.mp4
```

Bank, Kulisse und Menschen kommen aus dem Kanal `channels/onebenchonelife`. Er ist noch nicht im Repo und liegt nur auf diesem
Rechner: Ohne ihn lassen sich die Filme nicht neu rendern.
