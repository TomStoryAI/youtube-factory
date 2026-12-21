---
type: Look Bible
title: Wissens-Walter — Look Bible
description: Mid-Century-Editorial-Gouache mit fester Palette, Kompositionsregeln, True-Loop-Pflicht und Text-Verbot in Bildern.
tags: [wissens-walter, look, bildsprache, palette]
sources:
  - id: look-bible
    resource: repo:channels/wissens-walter/content/bible/look.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-21T12:12:27Z"
status: draft
---

# Wissens-Walter — Look Bible

- **Stil:** Mid-Century-Editorial-Gouache — 1970er-Lexikon / Retro-Bildungsposter mit dunklen
  Tuschelinien, flachen Gouache-Flächen, dezentem Papierkorn und warmem Cremegrund. Nichts
  Fotorealistisches, nichts Glänzendes, keine generische KI-Fantasy.
- **Palette:** Senfgelb `#E0A526`, Tief-Türkis `#1F5C63`, Warmcreme `#F4E9D2`, Tomatenrot
  `#D6452F`, Tuscheschwarz `#1E1B18`. Kein Neon, kein reines Schwarz/Weiß, kein Glanz-3D.
- **Bildaufbau (9:16):** Motiv in den oberen zwei Dritteln, Gesicht im oberen Drittel, klare
  Caption-Fläche im unteren Viertel, rechte 12 % ruhig halten (UI-Safe-Zone), eine Idee pro Bild.
- **True Loop (Pflicht, User-Vorgabe):** Jede Folge loopt nahtlos in Bild und Ton. S01 öffnet
  mit `zoomIn` bei Scale 1,0; `episode:timeline` hängt 0,8 s Loop-Back auf das S01-Pick an;
  Frame 0 bleibt captionsfrei; letzter Frame = erster Frame. Das Musikbett ist ein nahtloser
  Crossfade-Loop ohne Fade-out und Dead Air; die letzte Sprechzeile geht direkt in die erste über.
  QA prüft Frames (SSIM > 0,99) und die Audio-Naht.
- **Kein Text in generierten Bildern** — alle Schrift und Captions kommen aus Remotion.
- Vollständige Fassung: `channels/wissens-walter/content/bible/look.md`.
