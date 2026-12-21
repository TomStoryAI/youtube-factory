# Handoff — Predigt 004 „Broses und die heilige Spritze" (Stand 2026-12-17)

## Fertig

- **Struktur:** 18 Shots, ~55 s, neuer Hook. `spoken.md`, `script.md`, `plan.json`, `prompts.md` synchron.
  - 01 „Sein Volk betete eine goldene Spritze an." (Spritzen-Kuss, Refs `spritze`)
  - 02 „Seine Bros. Und die Weightlifting-Gurlz." (Crowd drängelt an der Spritze, `spritze`)
  - 03 „Alle blutrot. Alle auf Testo." (Leckszene, `spritze`)
  - 04 Elbow-Drop von oben + `man-kick`
  - 05 Kuscheltiere aus dem Lendenschurz
  - 06 Schafe, 07 Schlangen, 08 Elefanten
  - 09 Wurf, 10 kuschelten, 11 Minze, 12 schnupperten, 13 Messen, 14 weinten, 15 Gurlz nickten,
    16 Handkante, 17 auf Kurs, 18 Wheymen.
- **Voice:** Take `ScnTcdJqobPY1SJy7zck`, flow `3xP4Oq9TSs9wzP4xfOdR`, session
  `RKx2gDSKJD1katrcEaj4`, roh 47,52 s → `raw.mp3`; `episode:voice --max-pause 0.5 --atempo 1.00`
  → 47,43 s; in `vo.mp3` bei 46,76 s manuell 2,0 s Stille vor „Wheymen." eingefügt → 49,43 s.
  Alter Take als `raw-v1.mp3`/`vo-v1.mp3` gesichert. `SOURCES.md` aktualisiert.
- **Wortzeiten:** `work/elevenlabs-words.json` (90 Wörter; Wheymen auf 48,8/49,6 verschoben).
- **Captions:** `work/captions.json` (90 Wörter, 49 Seiten).
- **Timeline:** `work/episode.json` (18 Shots, 0–55 s), Overlay auf Shot 18:
  `TEIL 2: BROSES\nTEIL 3 FOLGT`, 50,2–55,0 s, style `cta`.
- **Sounds V9** (Feedback 2026-12-17, 9 Cues, alle Dateien im `work/audio/sfx/`):
  01 `kiss` (+0.1, −10 dB), 04 `yaaa` (+0.05) + `man-kick` (+1.45, Aufprall),
  06 `sheep-bleat`, 07 `snake-hiss`, 08 `elephant-trumpet`, 09 `squeaky-toy`,
  12 `sniff`, 14 `cry` (+0.1, −20 dB, albernes Weinen), 16 `slap`,
  18 `bass-drop` (−6 dB). `huh` (Frauenstimme, wirkte wie Stöhnen) und `boing`
  nicht mehr verwendet. `SOURCES.md` V9.
  Lesson: `docs/wiki/factory/sound-design.md` (draft).
- **Bilder:** Alle 18 Picks in `work/shots/picked/01–18.png`.
  - Neu am 2026-12-17 per Nano Banana (Gemini-Web/CDP, `SHOT_REFS_MAX=1`):
    01a (Spritzen-Kuss), 02a (Crowd drängelt an der Spritze), 03a (Leckszene),
    16a (Handkante mit Handrücken; benommene Bros + Weightlifting-Gurlz mit Kuscheltieren am Boden).
  - `work/shots/contact.html` und `picked.html` neu gebaut.
  - Alte Generierungen / Hook-Bilder in `work/shots/raw/rejected/`.
- **Voice V7:** `vo.mp3` ungeschnitten (47,43 s, aus `raw.mp3` neu normalisiert);
  die 2,0-s-Pause vor „Wheymen." ist entfernt („auf Kurs Wheymen." direkt
  hintereinander). Wheymen-Wortzeit 46,8–47,6 s, `captions.json` neu (49 Seiten).
- **Timeline V7:** Shot 17 44,24–46,8 s, Shot 18 46,8–51,5 s, `bass-drop` 47,55 s
  (−6 dB), Overlay „TEIL 2: BROSES / TEIL 3 FOLGT" 48,2–51,5 s; Video 51,5 s
  (`plan.targetDuration` bleibt 55 laut Schema; Kürzung nur in `work/episode.json`).
- **Build/QA:** `npm run episode:build -- 004 --force` → `final.mp4` (51,5 s);
  `npm run qa -- 004` → `QA ok`.

## Status

- **G4 freigegeben** vom Menschen am 2026-12-17: „perfection." — `final.mp4` (51,5 s) ist final.
- **G5 veröffentlicht 2026-12-17** (Titel: „Broses und die unheilige Spritze | Predigt 004"):
  - YouTube: https://www.youtube.com/shorts/8dE-IO8_IgA (`release.json`)
  - Instagram: https://www.instagram.com/pumperpapst/reel/DhDlu6HIc0d/
  - TikTok: https://www.tiktok.com/@pumperpapst/video/7719920345175592214
  - `comments:list`: 0 offene Kommentare. Shorts-Cover, Playlist und angepinnter
    Kommentar noch offen (im Handy/Studio).

## Tooling-Hinweis

`tools/gemini-cdp/shotgen.mjs`: Nano Banana 3 lässt den Lade-Schimmer
(`.luma-veil-active`, „Bild wird mit Nano Banana 3 erstellt") nach dem fertigen Bild hängen.
`waitForImage` prüft deshalb nicht mehr auf `!busy` — Bild + Options-Buttons reichen.

## Wichtige User-Vorgaben

- Erste Sekunden müssen sofort witzig sein; Qualität der Sounds ist wichtig (keine generischen
  Standard-Sounds; `jumpscare` wurde abgelehnt, `boing` als Hook-Sound gewählt).
- Kuscheltier-Sounds (Schaf, Schlange, Elefant, Quietschteil, Schnuppern) kamen sehr gut an.
- Handkante: mit der **Hinterseite der Hand (Handrücken)**; auf dem Boden liegen schon mehrere
  benommene Bros **und Frauen (Weightlifting-Gurlz)** mit ihren Kuscheltieren.
- Wheymen braucht deutliche Pause davor und Endcard (wie Folge 003).
- Teil 2 von 3; Predigt 005 = zehn Steine / heilige Bodybuilder / Engelflügel-Stirn
  (`docs/ideas/predigt-005.md`).
