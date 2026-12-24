---
type: Look Bible
title: Wissens-Walter — Look Bible (Mid-Century Motion)
description: Animierte Remotion/SVG-Szenen statt generierter Bilder — Palette, Walter-Rig, Szenen-Acts, Layout, True Loop, kein Gemini.
tags: [wissens-walter, look, animation, remotion, walter, palette]
sources:
  - id: look-bible
    resource: repo:channels/wissens-walter/content/bible/look.md
  - id: spec
    resource: repo:docs/superpowers/specs/2026-12-24-wissens-walter-remotion-animation-design.md
  - id: walter-rig
    resource: repo:channels/wissens-walter/src/render/scenes/walter/Walter.tsx
  - id: feedback
    resource: chat:2026-12-24
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-24T07:45:00Z"
status: draft
---

# Wissens-Walter — Look Bible (Mid-Century Motion)

- **V2 seit 2026-12-24 (User):** „redo the next episode of walter … NO MORE GEMINI. Instead use
  remotion and make a knowledge video that is fun to watch with the walrus as main character."
  Jede Folge ist animierter Remotion/React/SVG-Code (`kind: "walter"`), **keine generierten
  Bilder, kein Gemini** in der Walter-Pipeline (`scenes: true`, `promptBased: false`).
- **Stil-DNA:** Mid-Century-Editorial-Gouache (1970er-Lexikon / Retro-Bildungsposter) — dunkle
  Tuschelinien, flache Farbblöcke, warmes Cremepapier mit deterministischem Papierkorn, trockener
  Humor. Jetzt bewegt sich alles, was erklärt.
- **Palette** (`src/render/theme.ts`): Senfgelb `#E0A526`, Tief-Türkis `#1F5C63`, Teal-dunkel
  `#17474D`, Warmcreme `#F4E9D2`, Tomatenrot `#D6452F`, Tuscheschwarz `#1E1B18`, Walross
  `#8B7F76`/`#6F655E`, Schnauzbart `#EFE4C8`, Stoßzahn `#F8F1DD`, Emaille-Blau `#2F6FB3`.
  Kein Neon, kein reines Schwarz/Weiß, kein Glanz-3D.
- **Typografie:** Anton (Headline, Captions), JetBrains Mono (Labels, Zahlen, Quellen).
- **Layout:** Headline oben (eine Zeile auf Senfblock, Frame 0 von S01 zeigt den ganzen Hook),
  Bühne in der Mitte, Caption-Platte unten auf Teal mit senfgelbem Sprechwort; Frame 0
  captionsfrei; rechte 12 % ruhig.
- **Walter-Rig:** eine Quelle (`src/render/scenes/walter/Walter.tsx`), Posen nur über Props
  (Moods `dry`, `knowing`, `bored`, `surprised`, `delighted`, `strained`, `focused`;
  Flossen-Winkel, Blick, Sprechen); Requisiten über `walterHands()`.
- **Szenen-Acts (005):** `tickle`, `tickleCompare`, `gentleStroke`, `brainCopy`,
  `cerebellumDesk`, `volumeKnob`, `studyScans`, `cableLink`, `delayArc` — Details und Props in
  `content/bible/look.md` und `packages/pipeline/episodes/scenes.ts`.
- **True Loop (Pflicht, User-Vorgabe):** `10-loop` ist eine `frozenFrame: 0`-Kopie von S01 über
  Remotion `<Freeze frame={0}>`; letzter Frame = erster Frame pixelgleich; `loopSeamQa: true`
  prüft SSIM ≥ 0,99 und die Audio-Naht.
- **G2** ist die animierte Kontaktvorschau (`npm run episode:contact -- <id>`): ein 0,5-Scale-
  Vorschauvideo, dessen Karten ihre Shot-Sekunden loopen; mit vorhandenen Captions läuft sie auf
  der echten Caption-Timeline und zeigt die Caption-Platte.
- Vollständige Fassung: `channels/wissens-walter/content/bible/look.md`.
