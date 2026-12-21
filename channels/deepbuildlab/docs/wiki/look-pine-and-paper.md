---
type: Look Bible
title: Deep Build Lab — Look Bible (Pine & Paper)
description: Pine & Paper — Papiercreme, Tuschekonturen, Cel-Farben, Szenen-Kinds, Hybrid-Regel mit mindestens 50 % echter Evidenz und Capture-Redaktionscheckliste.
tags: [deepbuildlab, look, bildsprache, palette, pine-and-paper]
sources:
  - id: look-bible
    resource: repo:channels/deepbuildlab/content/bible/look.md
  - id: design
    resource: repo:docs/superpowers/specs/2026-12-21-deepbuildlab-design.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-21T00:00:00Z"
status: draft
---

# Deep Build Lab — Look Bible (Pine & Paper)

- **Stil:** Pysios Wärme, erwachsen angezogen — Papiercreme, warme Sepia-Tuschekonturen,
  flache Cel-Farben, runde Fensterform, Marker/Sticker/Doodles. Kein Gesicht, keine Figur,
  kein Maskottchen, kein DeepSeek-Logo, kein Neon, keine lila Gradienten.
- **Palette:** Papier `#F3E7C9`, Papier hell `#FBF6EA`, Tusche `#2B2118`, Tannengrün
  `#2F5D3A` / `#1E3D2A`, Karottenorange `#F08A24`, Goldgelb `#F2C14E`, Schalrot `#D6412E`,
  Schneeblau `#A9C4D8` / `#BCD8E8`.
- **Typografie:** Bricolage Grotesque (Display/Captions), Figtree (Text), JetBrains Mono
  (Code/Daten), via `@remotion/google-fonts`.
- **Layout (9:16, 1080×1920, 30 fps):** Captions unten (unteres Viertel, `bottom: 150`,
  `left: 8%`, `width: 84%`), rechte 12 % ruhig, Inhalt oben/unten 140 px und links 80 px
  Safe-Zone, ein Gedanke pro Shot, 10:1-Regel.
- **Szenen-Kinds:** `hook`, `statement`, `terminal`, `bars`, `file-tree`, `loop` — alle
  deterministisch frame-basiert in Remotion.
- **Hybrid-Regel:** mindestens 50 % echte Evidenz (echte Messwerte/Logs/Code/Captures),
  Rest animierte Szenen; echte Screens als flache Cel-Panels (tannengrünes Terminal,
  Tusche-Rahmen, versetzter Schatten). Keine erfundenen Zahlen; Demo-Werte (`2,140 tok`,
  `38 %`) aus dem Look-Preview sind verboten.
- **True Loop:** 0,8 s Loop-Back, Frame 0 captionsfrei, letzter Frame = Frame 0, Szenen im
  Loop-Back mit `frozenFrame: 0`, Audio-Naht nicht still.
- **Capture-Redaktion:** nur redigierte Picks unter `work/shots/picked/<id>.png`; Checkliste
  (Secrets, Tokens, private Pfade/Namen, Chrome-Profile, Logos) in der Look-Bibel.
- Vollständige Fassung: `channels/deepbuildlab/content/bible/look.md`.
