---
type: Workflow Rule
title: Animations-Engine und 60 fps
description: Jeder Kanal wählt seine Animations-Engine in animation.json; alles rendert mit 60 echten Bildern pro Sekunde.
tags: [factory, animation, render, fps]
sources:
  - id: feedback
    resource: chat:2026-12-27
  - id: engines
    resource: repo:packages/pipeline/animation/config.ts
  - id: decision
    resource: repo:docs/architecture/decisions/0009-animation-engine-per-channel.md
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T10:11:02Z"
status: draft
---

# Animations-Engine und 60 fps

**Regel:** Jeder Kanal rendert 60 Bilder pro Sekunde, und jedes Bild ist neu.

## Engine wechseln

In der Repo-Wurzel:

```bash
npm run animation                                          # alle Kanäle
npm run animation -- deepbuildlab three --episode 006      # erst an einer Folge testen
npm run animation -- deepbuildlab three                    # dann für den ganzen Kanal
```

| Engine | Was sie macht | Filmdatei im Kanal |
|---|---|---|
| `remotion` | Szenen im Code | `src/render/` |
| `blender-clips` | Blender-Clip je Shot, Text darüber | `tools/blender/` |
| `blender` | ein Blender-Film je Folge | `tools/blender/` |
| `three` | ein Three.js-Film je Folge, läuft auf der Grafikkarte | `tools/three/e<id>.js` |
| `gsap` | ein GSAP-Film je Folge: Karten und Kästen in CSS 3D, in Chrome fotografiert | `tools/gsap/e<id>.tsx` |
| `p5` | ein p5.js-Film je Folge: leuchtende Linien, Funken, Wachsendes | `tools/p5/e<id>.js` |
| `pixi` | ein PixiJS-Film je Folge: Schwärme aus tausenden Teilen | `tools/pixi/e<id>.js` |
| `drawn` | ein gezeichneter Film ohne Stimme | `src/drawn/` |

Danach im Kanalordner `npm run episode:animate -- <id>` und `npm run episode:build -- <id>`. Bei `three`, `gsap`, `p5` und `pixi` geht vorher
auch `stills 0,1.5`, `draft`, `film` oder `play` hinter der Nummer; für fertige Bilder `film`.

Der Wechsel macht aus alten Szenen keine neuen: Jede neue Folge braucht ihre Filmdatei. Für `three`, `gsap`, `p5` und `pixi` legt der Befehl mit
`--episode` einen bewegten Anfang an.

**Für neue Folgen:** `p5`, `pixi`, `gsap` oder `three`. Blender ist dem Menschen zu schwer (2026-12-27) und bleibt für alte
Filme. Welcher Look wozu passt: [Look auswählen](/look-auswahl.md).

## Filme mit p5.js und PixiJS

- `p5`: `film(p, { seconds })` ruft zuerst `p.createCanvas(1080, 1920)`. Zufall nur über `p.random()`, der ist jedes Mal gleich.
- `pixi`: `film(stage, { app, PIXI, seconds })` baut alles einmal und bewegt es danach nur noch.
- Tausende Teile mit `blendMode = 'add'` brennen zu Weiß aus. Normal mischen oder sehr durchsichtig zeichnen.

## Filme mit GSAP

- Eine angehaltene Timeline bauen und nur mit `tl.seek(t)` bewegen. Alles hängt allein an der Zeit t.
- Bewegungen überlappen lassen: Die nächste Karte kommt, während die alte noch geht. Lange, weiche Landungen wirken ruhig.
- Figuren aus Remotion-Szenen gehen mit: Im Film ersetzt `animation/gsap/clock.ts` die Uhr, vorher `setClock(t)` rufen.
- Dauerbewegung (Licht, Blasen) in ganzen Schwingungen über die Filmlänge, sonst springt der Loop.
- Untertitel, Stimme und Sounds kommen weiter aus `episode:build`.

## Fallen

- **Szenen zählen in 1/30 Sekunde** und bekommen halbe Werte (0, 0,5, 1 …). `useCurrentFrame` kommt aus
  `@youtube-factory/pipeline/render/scene-time`, nie aus `remotion`; ein Test prüft das. Nie `frame === 12` vergleichen.
- **Schnelles Zittern** über etwa 6 Schwingungen pro Sekunde flimmert bei 60 fps. Bei 15 Zeichnungen fiel das nicht auf.
- **Alte Bilder:** Clips mit 30 fps passen nicht mehr. Blender-Skripte lehnen sie ab, bis man mit `--fresh` neu rendert.
- **Stop-Motion** geht weiter: `npm run animation -- <kanal> --poses 12`. Die Kamera bleibt bei 60.
- **Zwei Renderings gleichzeitig** brachten Chrome mit 16 GB RAM zum Absturz. Folgen nacheinander bauen.
- Pysio hat eine eigene Blender-Pipeline und ist nicht dabei (`"ownPipeline": true` in `channel.json`).
