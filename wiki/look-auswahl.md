---
type: Look Bible
title: Look auswählen
description: Acht getestete Animations-Looks, wofür sie passen, welche schon wählbar sind, und wie man einen Look als Prototyp an einer Folge prüft.
tags: [factory, animation, look, prototyp]
sources:
  - id: test
    resource: repo:experiments/framework-race/FINDINGS.md
  - id: brief
    resource: repo:experiments/framework-race/BRIEF.md
  - id: feedback
    resource: chat:2026-12-27
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T10:11:02Z"
status: draft
---

# Look auswählen

Getestet am 2026-12-27: dieselbe KI, dieselbe Aufgabe („ein Tropfen, eine Welt“, 10 Sekunden), ein Versuch je
Werkzeug. Alle Clips liefen flüssig mit 60 Bildern pro Sekunde.

| Look | Werkzeug | Passt zu | Wählbar |
|---|---|---|---|
| Leuchtende Linien und Funken auf Schwarz | p5.js | Natur, Musik, Traum | ja, `p5` |
| Schwärme aus tausenden Teilen, Neon | PixiJS | Mengen, Fische, Verwandlung | ja, `pixi` |
| Flache, bunte Illustration mit klaren Formen | GSAP | Erklären, Karten, Figuren | ja, `gsap` |
| Gemalter Baum mit weichem Licht | Canvas 2D | ruhige Bilder | nein |
| Filmisches 3D mit Mond, Gras und Blüten | Three.js | Welten, Kamerafahrten, Rennen | ja, `three` |
| Glasiges 3D mit Fischen und Lotus | Babylon.js | wie Three.js | nein |
| Fremde, organische Formen | Shader | kurze Akzente, rendert langsam | nein |
| Bilderbuch-Insel | Remotion | Figuren, Text, Szenen im Code | ja, `remotion` |

**Auswahl des Menschen (2026-12-27):** Neue Folgen nehmen `p5`, `pixi`, `gsap` oder `three`. Blender ist zu schwer und
bleibt nur für alte Filme.

## Wählen

- **Für den Kanal:** `npm run animation -- <kanal> <engine>`
- **Nur für eine Folge:** dasselbe mit `--episode 006`. Alles Weitere: [Animations-Engine](/animation-engine.md).
- „nein“ heißt: Der Testclip läuft in `experiments/framework-race/`, aber `episode:animate` kennt das Werkzeug noch nicht.

## Erst ein Prototyp

Vor einer Folge mit neuem Look zuerst die ersten Sekunden bauen, ohne Stimme, und den Menschen wählen lassen. Bei
Deep Build Lab 005 hat die Wahl unter drei Prototypen den Look entschieden.

1. Der Folgenordner muss da sein (`npm run episode:new` im Kanalordner). Dann in der Repo-Wurzel
   `npm run animation -- <kanal> p5 --episode 006`: Der Befehl legt einen bewegten Anfang an.
2. Im Kanalordner `npm run episode:animate -- 006 play` (live ansehen), `stills 0,1.5,4` oder `draft`.

Ein Zeitplan ist dafür nicht nötig; ohne ihn läuft der Film 8 Sekunden.

**Prüffrage:** Passiert in den ersten drei Sekunden etwas, dessen Ende man wissen will?

## Was wir gelernt haben

- **Schön allein hält niemanden.** Clanker Studio 008 zeigte die Looks zuerst als drei kleine Bilder nebeneinander, danach
  einen fast schwarzen Schirm. Die meisten wischten sofort weg. Dass es am Anfang lag, ist eine Vermutung.
- **Ein Bild, ganzer Schirm.** Keine kleinen Felder mit leerem Rand im ersten Bild.
- **Sekunde 2 bis 3 nicht leer lassen:** Die Welt muss schon beim Aufprall wachsen. Alle drei 3D-Clips hatten dort eine Lücke.
- **Ein warmes Licht im Dunkeln** und sein Spiegelbild tragen das Bild vom ersten Moment an.
- **Keine Rangliste behaupten:** Tempo und Tokenverbrauch waren nicht fair messbar, jede Szene ist anders.
