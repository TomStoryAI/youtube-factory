---
type: Workflow Rule
title: "Vier Filme an einem Tag: lange Katze, Gurke, Brot, Dame"
description: "Folgen 036 bis 039: vier verschiedene Arten von Film mit derselben Katze, aus einem gemeinsamen Baukasten."
tags: [renderbots, three, katze, meme, baukasten]
sources:
  - id: baukasten
    resource: repo:channels/renderbots/tools/kit/studio.js
  - id: tiere
    resource: repo:channels/renderbots/tools/zoo/heads.js
  - id: lang
    resource: repo:channels/renderbots/tools/long/film.js
  - id: gurke
    resource: repo:channels/renderbots/tools/scare/film.js
  - id: brot
    resource: repo:channels/renderbots/tools/loaf/film.js
  - id: aufnahmen
    resource: repo:channels/renderbots/tools/kit/real.mjs
  - id: dame
    resource: repo:channels/renderbots/tools/queen/film.js
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-31T09:15:00Z"
status: draft
---

# Vier Filme an einem Tag

Bau: `node tools/<long|scare|loaf|queen>/make.mjs`, alle in 4K. Keiner davon beginnt mit einer Pfote, die etwas anstößt.

- **036, eine Linie:** Die Kamera fährt an einer endlosen Katze entlang. Sie wird mit dem Weg dicker, die Kamera geht mit zurück: Die Katze sieht immer gleich aus, nur die Welt schrumpft.
- **037, ein Gesicht:** Immer größere Gefahren, sie rührt kein Haar. Der Witz braucht Stille vor der Gurke. Idee vom Menschen.
- **038, ein Spiel:** Suchen gegen die Uhr. In den Leveln 1 bis 3 gibt es wirklich genau eine Katze, ein Test prüft es. Brote mit Streifen und Ohren sind die Falle; zu viel Mehl sah aus wie Orangen.
- **039, ein Zähler rückwärts:** Schach, ohne dass man Schach kennt. Idee vom Menschen; der Rat gab ihr so, wie sie kam, wenig, mit wachsenden Gegnern und dem vergessenen Bauern deutlich mehr.
- **Der Baukasten** `tools/kit`: `studio.js` (Kamera, Licht, Schrift), `solids.js` und `clay.js` (Körper), `voices.mjs` (Töne), `touch.js` (Abstand zwischen zwei Häuten), `whole.mjs` (der ganze
  Bau). Ein neuer Film ist damit nur noch Modell, Bild und Ton.
- **Abstand messen statt schauen:** `render.mjs <film> measure`. In 039 streifte der Hamster fünf platte Ohren und Flossen, auf den Bildern fiel es kaum auf. Die Gasse ist jetzt breiter.
- **Ein Test, der jeden Schritt vergleicht, findet Sprünge**, die kein Standbild zeigt: Am Ende des Hamsterwegs fehlten in einer Formel fünf Hundertstel, er wäre gesprungen.
- **Die Kamera geht dorthin, wo sie landet.** Feste Mitte schnitt die Katze am Rand ab, sobald die Gegner weiter auseinander standen.
- **Geschlossene Augen brauchen eine Wimpernlinie** (`tools/kit/lid.js`). Glatte Lider sahen beim Blinzeln aus wie orange Kugeln; beide ersten Filme bekamen dafür denselben Einwand vom Rat.
  Nie in der ersten Sekunde blinzeln.
- **Einwände des Rats am Bild prüfen, nicht glauben und nicht abtun.** Die „schwebende Gurke neben dem Hai“ gab es nicht, aber der Arm des T-Rex hing wirklich neben dem Körper. Dass die Katze durch die
  Brücke gehe, war falsch: Sie liegt im Bogen.
- **Weißblenden kurz halten:** Eine halbe Sekunde fast leeres Bild liest sich als Fehler.
- **Zwei Programme auf einer Grafikkarte:** Lief daneben ein Videomodell, verlor der Browser die Karte und der Bau stand still, ohne Fehler. `tools/race/render.mjs` bricht jetzt ab, wenn die Karte weg ist oder zehn
  Minuten kein Stück fertig wird; `whole.mjs` macht mit den fertigen Stücken weiter (`make.mjs resume`).
- **Drei Urteile mit demselben Einwand sind ein Befund.** Rund um die Erde lief die Katze an beiden Enden in eine Nadel aus. Jetzt hat der Ring ein Gesicht und ein Hinterteil, und die Kamera taucht dazwischen
  ein. Der Fehler wurde zum besten Bild des Films.

## Ton und Vorschau: was der Mensch am 31.12.2026 gesagt hat

- **037:** „the sounds are fking stupid i want super high quality“ und „maybe just like with the dominoes something funny so people keep watching“. Seitdem spielen echte Aufnahmen: `tools/kit/real.mjs`
  (Orchester, Holz, Tiere, alles CC0; laden mit `node tools/kit/fetch-samples.mjs`, bleibt lokal). Neue Dateien nur nach einem Ja.
- **031:** Der weiche Ton war ihm immer noch „kind of shrill“. Gemessen fehlte über 2 kHz fast alles: Reine hohe Sinustöne ohne Anschlag klingen schrill, auch wenn sie leise sind. Dominosteine sind tief und
  haben einen trockenen Klick. `knock` und `tumble` bauen genau das nach. Vier Arten standen zur Wahl (`compose({ style })` in `tools/boss/sound.mjs`), er nahm die Harfe `dream`.
- **038:** Die gerechneten Töne gefielen ihm besser als die echten Instrumente, nur der Ton der Auflösung war zu laut. **Echte Aufnahmen sind also nicht immer besser.** Vor einem Tausch beide zeigen.
- **Die Auflösung ist nie lauter als die Frage.** Stimmen und Getrappel für Hamster und Kuh in 038 fand er schlecht: Wer nur ein Möbel dreht, braucht keinen eigenen Ton.
- **Bei Geschmack mehrere Fassungen zur Wahl geben.** Er wollte vier und sucht eine aus. Das spart Runden.
- **037, zweite Runde:** Auch das echte Orchester gefiel ihm nicht. Jetzt ein ruhiges Wiegenlied, das nur die Gurke anhält. Mehr: [Was der Mensch mag und hasst](geschmack.md).
- **037, Anfang:** beginnt und endet jetzt im Maul des T-Rex (`HOOK` in `film.js`, auch `above` und `behind` gibt es noch). Der blinde Test sah keinen Unterschied und war an dem Tag zu schwach.
- **Erst Vorschau, dann 4K:** `make.mjs preview` zeichnet in rund fünf Minuten 1080p, `make.mjs preview sound` tauscht nur den Ton. 4K erst nach dem Ja.
- **Wiederkehrende Figuren:** Hamster (`tools/wheel/hamster.js`) und Kuh (`tools/zoo/cow.js`) kommen auf seinen Wunsch öfter vor, als Helfer am Rand, nicht als Hauptfigur.
