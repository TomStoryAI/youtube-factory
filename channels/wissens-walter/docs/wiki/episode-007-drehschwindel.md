---
type: Episode
title: Episode 007 — Drehschwindel
description: Warum sich nach dem Drehen die Welt weiterdreht — drei Bogengänge, träge Flüssigkeit, Härchen-Signal, Nystagmus, 4–6 s vs. 10–20 s, Trick & Arzt-Caveat.
tags: [wissens-walter, episode, 007, schwindel, gleichgewicht, innenohr, bogengänge]
sources:
  - id: ep007-content
    resource: repo:channels/wissens-walter/episodes/007-warum-sich-nach-dem-drehen-die-welt-weiterdreht/content.md
  - id: ep007-plan
    resource: repo:channels/wissens-walter/episodes/007-warum-sich-nach-dem-drehen-die-welt-weiterdreht/work/plan.json
  - id: ep007-upload
    resource: repo:channels/wissens-walter/episodes/007-warum-sich-nach-dem-drehen-die-welt-weiterdreht/upload.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-24T08:40:00Z"
status: draft
---

# Episode 007 — Drehschwindel

- **Hook (ab Frame 0, Archetyp Ergebnis zuerst):** „Dreh dich zehnmal. Die Welt dreht sich weiter."
- **Loop-Naht (Kommando-Loop):** „Also: Dreh dich zehnmal." → „Dreh dich zehnmal. Die Welt dreht
  sich weiter."
- **Inhalt:** Drei Bogengänge im Innenohr, gefüllt mit Flüssigkeit (Endolymphe), biegen bei
  Drehung die Härchen (Angelaki & Cullen 2008). Nach dem Stopp dreht die Flüssigkeit träge weiter
  – das Ohr meldet weiter Drehung, das Gehirn glaubt dem Ohr; die Augen zucken (Nystagmus,
  StatPearls). Flüssigkeit/Cupula: Zeitkonstante ~4–6 s; zentrales Nachwirken („velocity
  storage") ~10–20 s (Choi 2026; Maruta 2024; Corrado et al. 2025). Trick: Hinsetzen + Punkt
  fixieren (visuelle Fixation dämpft peripheren Nystagmus); anhaltender Schwindel gehört zum
  Arzt (Caveat im Skript + Beschreibung).
- **Produktion (Mid-Century Motion, 2026-12-24, autonom):** 10 Shots, 117 Wörter, 48,0 s inkl.
  0,8 s Loop-Back. Acts: `spinHook`, `canals`, `fluidLag`, `hairSignal`, `stillSpinning`,
  `brainBelieves`, `eyeJerk`, `settleDial`, `fixPoint`. Voice Rainer Dubois (`eleven_v4`, 1 Take,
  Flow `XlN1la1oyIDftPZnSN0R`, Generation `rlAWZpxUoV1Syjuryjcz`, 406,5 Credits, raw 47,92 s →
  `vo.mp3` 46,88 s, `--max-pause 0.35 --atempo 1.02`); Captions Whisper 117 Wörter / 48 Seiten;
  8 neue CC0-SFX + `ding`/`clock-tick`; Musikbett `retro-groove.mp3` 48 s; `final.mp4`
  **48,000 s, 1080×1920, 30 fps, 33,8 MB, QA ok, Loop-SSIM 0,9923, −14,8 LUFS, TP −3,6 dBFS**.
- **Status:** **YouTube geplant für 2026-12-26 18:00 (Europe/Berlin, +01:00)** — videoId
  `ivqdfdW5X-I` (https://www.youtube.com/shorts/ivqdfdW5X-I), Studio-Liste „Geplant 26.12.2026"
  (`work/release.json`). Instagram/TikTok manuell nach Start. Post-Release-Kommentar
  (`work/post-release.json`, Link zu 006 `nOf6t-G-bKc`) nach Start.
