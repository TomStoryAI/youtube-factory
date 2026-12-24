---
type: Episode
title: Episode 005 — Selbstkitzeln
description: Warum du dich nicht selbst kitzeln kannst — Kleinhirn sagt die eigene Berührung voraus, das Gehirn dämpft das Signal; Kommando-Hook, 200-ms-Verzögerung, Knismesis-Caveat.
tags: [wissens-walter, episode, 005, kitzeln, selbstkitzeln, kleinhirn, gehirn, tastsinn]
sources:
  - id: ep005-content
    resource: repo:channels/wissens-walter/episodes/005-warum-du-dich-nicht-selbst-kitzeln-kannst/content.md
  - id: ep005-upload
    resource: repo:channels/wissens-walter/episodes/005-warum-du-dich-nicht-selbst-kitzeln-kannst/upload.md
  - id: ep005-plan
    resource: repo:channels/wissens-walter/episodes/005-warum-du-dich-nicht-selbst-kitzeln-kannst/work/plan.json
  - id: ep005-look
    resource: repo:channels/wissens-walter/content/bible/look.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-24T07:45:00Z"
status: draft
---

# Episode 005 — Selbstkitzeln

- **Hook (ab Frame 0, Archetyp Kommando/Selbsttest):** „Kitzel dich selbst. Es kitzelt nicht."
  (6 Wörter; erste Folge nach 004 mit neuem Hook-Archetyp statt „Konträre Behauptung" — siehe
  [Hooks und Loop-Nähte](hooks.md)).
- **Loop-Naht (Kommando-Loop):** letzte Zeile „… Also: Kitzel jemand anderen." → Hook „Kitzel dich
  selbst. Es kitzelt nicht." (True Loop in Bild und Ton, 0,8 s Loop-Back auf S01).
- **Inhalt:** Fremde Berührungen kitzeln sofort, die eigene Hand fast nicht. Bevor du dich bewegst,
  schickt dein Gehirn eine Kopie des Befehls ins Kleinhirn; das Kleinhirn sagt Zeitpunkt und Ort
  der Berührung voraus (Blakemore, Wolpert & Frith 1998; Kilteni & Ehrsson 2020; Gu et al. 2025
  Metaanalyse). Trifft die Berührung wie vorhergesagt ein, dämpft das Gehirn das Signal („Das bin
  ich"). Schon 1998 zeigte eine Hirn-Studie, dass das Tastzentrum bei eigenen Berührungen leiser
  bleibt. Je stärker das Kleinhirn mit dem Tastzentrum verbunden ist, desto weniger kitzelt es
  (Kilteni & Ehrsson 2020). Eine Verzögerung von 200 ms macht die eigene Berührung deutlich
  kitzliger (Blakemore, Frith & Wolpert 1999; Kilteni & Ehrsson 2024 zur Rekalibrierung). Ehrlich:
  Ganz weg ist es nicht — leichtes Streicheln (Knismesis) geht auch selbst ein bisschen, das
  Lach-Kitzeln (Gargalesis) nicht (Ishiyama 2025; Kilteni 2025); bei manchen Menschen ist die
  Dämpfung schwächer (Lemaitre et al. 2016; Enmalm et al. 2026 zu Vorhersagbarkeit/Agency).
  **Kein bewiesener Selbstkitzel-Ort:** Der oft genannte Gaumen-Trick (Zunge am Munddach) ist
  Folklore ohne Studienbeleg (höchstens leichtes Kribbeln); die kitzligsten Regionen für fremde
  Berührung sind Hals, Achseln, Bauch und Fußsohlen (Xiong & Kilteni 2026, *Nature Human
  Behaviour*, 448 Erwachsene); gleichzeitiges Selbstkitzeln dämpft auch fremd ausgelöstes Kitzeln
  (Proelss et al. 2022).
- **Länge/Shots:** 48,0 s inkl. 0,8 s Loop-Back (124 Wörter, 10 Shots). Quellen: 14, 2025/2026
  gegengeprüft. Keine Diagnosen, kein medizinischer Rat; 200-ms-Befund als Labor-Roboter-Setup
  eingeordnet.
- **Sound (User-Feedback 2026-12-23):** 12 Cues, 10 neu als CC0-Freesound (`fetch-sfx.mjs`) —
  `feather-swoosh` (S01/S10, Hook-/Loop-Sound), `tickle-giggle`, `cricket-chirp`, `whoosh-paper`,
  `clock-tick`, `balloon-deflate`, `rubber-band-pluck`, `echo-boop`, `toy-squeak`, `giggle-burst`;
  wiederverwendet nur `ding` (Loop) und `pencil-tick`. Kein ElevenLabs-SFX. Musikbett
  `retro-groove.mp3` (48,0 s) aus 004.
- **Produktion:** `content.md`, `script.md`, `spoken.md`, `work/plan.json`, `prompts.md`,
  `upload.md`, `work/post-release.json` (Kommentar mit Link zu 004) vorbereitet;
  `episode:check -- 005` ok. Voice Rainer Dubois `eleven_v4`
  (Flow `nkNdXWJ5wCLhJtVWQ9dL`, Generation `1hWwtRwsTgYDGcvYOIZM`, 483 Credits, raw 52,24 s →
  `vo.mp3` 46,98 s, `--max-pause 0.35 --atempo 1.11`); Captions Whisper 127 Wörter / 50 Seiten
  (letzte 46,78 s); Timeline 48,0 s inkl. 0,8 s Loop-Back. Erster Gemini-Bild-Build existierte
  (G4 offen), wird aber nicht veröffentlicht.
- **Redo 2026-12-24 (Mid-Century Motion, User-G1 „i go ahead i want to see how it looks"):**
  Skript, Voice-Take, Captions, Musik und 12 SFX bleiben; die zehn Gemini-Stills werden durch
  neun animierte Remotion-Acts ersetzt (`tickle`, `tickleCompare`, `brainCopy`,
  `cerebellumDesk`, `volumeKnob`, `studyScans`, `cableLink`, `delayArc`, `gentleStroke`,
  `tickle` mit `payoff: true`), Walter der Walross als Hauptfigur. `work/plan.json` auf
  `source: "scene"` / `kind: "walter"` umgestellt, `prompts.md` ist jetzt das Shot-Sheet.
  Animierte Kontaktvorschau `npm run episode:contact -- 005` (48 s, 0,5-Scale, Captions an,
  Loop-SSIM der Vorschau 0,9911); User-G2: „looks good gief video". Final neu gebaut:
  `episode:timeline -- 005 --force`, `episode:build -- 005 --force`, `qa -- 005` → `final.mp4`
  **48,000 s, 1080×1920, 30 fps, 1440 Frames, 33,4 MB, QA ok, True Loop SSIM 0,9933,
  −14,7 LUFS, TP −3,6 dBFS**. **VERÖFFENTLICHT 2026-12-24** (User: „release walter once yuor
  done"): YouTube https://www.youtube.com/shorts/Gpo6fvpOOOk (public 07:58 UTC,
  `work/release.json`), Instagram Reel https://www.instagram.com/wissenswalter/reel/DhUucAyoozH/
  (08:02 UTC, KI-Label an, FB-Crosspost aus); Post-Release-Kommentar mit Link zu 004 gepostet
  (`UgzY48nHjPTHZWdAFcB4AaABAg`), Anpinnen blockiert weiter durch fehlende Telefonnummer-
  Bestätigung. Kein TikTok (Kanal hat kein Konto).
