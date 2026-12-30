---
type: Workflow Rule
title: "Jedes Feuerwerk ist 10-mal größer"
description: "Folge 027: ein endloser Flug durch vierzehn Zehnerpotenzen, der dort endet, wo er begann."
tags: [renderbots, three, katze, feuerwerk, zoom]
sources:
  - id: modell
    resource: repo:channels/renderbots/tools/boom/model.mjs
  - id: film
    resource: repo:channels/renderbots/tools/boom/film.js
  - id: feuer
    resource: repo:channels/renderbots/tools/boom/fire.js
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T08:00:00Z"
status: draft
---

# Jedes Feuerwerk ist 10-mal größer

Wunderkerze, dann Raketen von 3 m bis 3 Milliarden km; zuletzt ist das Sonnensystem der Funke auf der Wunderkerze. Bau: `node tools/boom/make.mjs`.

- **Die Kamera steht, die Welt schrumpft.** Das Bild ist immer 10 Einheiten breit; jedes Ding steht bei (Ort − Blickpunkt) / Bildbreite.
  So reicht die Genauigkeit über alle Zehnerpotenzen, und die Kamera braucht keine riesigen Zahlen.
- **Endlos-Zoom:** Eine zweite, 10¹⁴-mal größere Welt mit derselben Katze blendet am Ende ein. Ein Test prüft, dass ihr letztes Bild das erste ist.
- **Zwei Böden, zwei Programme:** Three.js teilt Shader zwischen Materialien mit gleichem Quelltext von `onBeforeCompile`. Wer darin
  verzweigt, braucht `customProgramCacheKey`, sonst zeichnet der zweite Boden wie der erste.
- **Kugel und flacher Boden in einem Netz:** Höhenabfall als `-2R·sin²(q/2)` rechnen, die Differenz `cos − 1` rauscht bei kleinen Winkeln.
- **Funken sind Striche, keine Punkte:** von wo der Stern war bis wo er ist, zur Kamera gedreht, additiv. Zu dick werden sie zu Watte.
- **Leuchten für viele kleine Lichter:** `soft` in `tools/last/lens.js`, vier halbierte und weichgezeichnete Stufen.
- **Zwei Uhren:** `clock()` macht aus Filmzeit Flugzeit. Am Anfang und Ende läuft beides gleich schnell, sonst ruckt die Schleife. Ton und Bild lesen beide `real()`.
  Was brennt, funkelt oder atmet, liest die **Filmzeit**: Seit die Kamera am Anfang wartet, liefe die Wunderkerze sonst in Zeitlupe.
- **Neuer Anfang (30.12.2026):** Katze mit Wunderkerze im Schnee hatte keinen Einsatz und wurde in einer Sekunde winzig. Jetzt wartet die Kamera 1,7 s, die Katze zündet eine
  kleine Rakete, deren Funken die zehnmal so große daneben zünden (`tools/boom/gear.js`). Größe erst **zeigen**, dann davonfliegen.
- **Requisiten der großen Welt** erst mit Schnee und Häusern einblenden. Die Riesenrakete stand sonst zwei Sekunden im Weltall und verriet den Schluss.
- **Entwürfe eines Anfangs:** `opening` in `build/race/<id>/show.json` (`rockets`, `wordless`, `sparkler`), dann `render.mjs <id> film 0 2`.
- **Von 11,5 auf 20,4 Sekunden ohne zu trödeln:** fünf Stufen mehr statt langsamer. Mond, Fischgräte, Wollknäuel, Katzenaugen, die Sonne, „MEOW“.
- **Ganz ferne Dinge** (Sonne, Mond) auf 4.000 Einheiten heranholen und genauso stark verkleinern; sonst reicht die Genauigkeit der Grafikkarte nicht.
  Der Mond ist doppelt so groß gezeichnet, wie er ist, alles andere stimmt.
- **Leere Sekunden füllen:** 270 kleine Feuerwerke am Boden, von der Stadt bis zum Erdteil. Vorher war zwischen zwei Knallen nur Fläche.
- **Einblenden einer zweiten Welt nur an ihrem eigenen Zeitfenster festmachen.** Am Luftwert hing auch der Aufstieg, darum stand bei 9 s ein
  Geisterbaum im Weltall.
- **Handys spielen keinen Bass.** Die großen Knalle wuchsen nur unter 90 Hz und wurden bei 250 Hz sogar leiser. Lautheit je Frequenzband
  messen (`ffmpeg`, `astats`), nicht nur den Gesamtwert.
- **Behauptungen des Rats messen.** Gemini sah zweimal einen Sprung in der Schleife; der Bildvergleich (SSIM letztes/erstes Bild wie zwei
  Nachbarbilder) zeigt keinen.
- **Jede Größe braucht eine eigene Form** (Katze, Ring, Pfote, 2027, Fischgräte), sonst sieht Zehnmal-größer immer gleich aus.
