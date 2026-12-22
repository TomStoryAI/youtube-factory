---
type: Episode
title: Episode 003 — Capsaicin
description: Warum Chili brennt, obwohl sie nicht heiß ist — Capsaicin als Schlüssel am Hitzerezeptor TRPV1, Schmerz als Schutzalarm, Milch statt Wasser.
tags: [wissens-walter, episode, 003, capsaicin, chili, milch]
resource: https://www.youtube.com/shorts/ECnmkIe9RlA
sources:
  - id: ep003-content
    resource: repo:channels/wissens-walter/episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/content.md
  - id: ep003-upload
    resource: repo:channels/wissens-walter/episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/upload.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-22T10:15:00Z"
status: draft
---

# Episode 003 — Capsaicin

- **Hook:** „Chili brennt nicht. Dein Gehirn glaubt das nur."
- **Loop-Auftakt:** „Na dann beiße ich mal wieder in die Chili und …" → letzte Zeile „… Dein Gehirn glaubt an Feuer. Also: Milch." läuft direkt in
  den Auftakt zurück (True Loop in Bild und Ton; Chili → Milch → Chili).
- **Inhalt (Skript v3, User-Feedback):** Capsaicin passt in den Hitzerezeptor der Zunge (TRPV1, sonst erst ab ~43 °C);
  der Rezeptor meldet „Verbrennung!", **du fühlst Schmerz als Schutzalarm vor echter Hitze**; das Gehirn glaubt
  an Feuer, der Körper reagiert mit Schwitzen und roten Wangen. Wasser wäscht Capsaicin kaum ab
  (nicht wasserlöslich); Milch schon (Fett + Eiweiß binden es; Nolden et al. 2019, N = 72, auch fettarme;
  Gaiser & Hayes 2023/2024; Jia et al. 2026; Gegenbefund Gøkhan et al. 2024). Trick: Milch statt Wasser,
  eiskalt. Quellen: 11, 2025/2026 gegengeprüft.
- **Produktion:** 50,0 s inkl. 0,8 s Loop-Back (130 Wörter, 11 Shots), 1080×1920, 30 fps, QA ok
  (−14,4 LUFS, TP −3,6 dBFS), True Loop verifiziert (Frame 0 vs. 1499 SSIM 0,991 / PSNR 43,6 dB;
  Audio-Naht Ratio 0,96 kein Klick). Voice Rainer Dubois (`eleven_v4`, Flow `GgztamI1JZD3dnJmTChI`,
  1 Take, `--max-pause 0.35 --atempo 1.04`, danach leichte Dynamik-Kompression für Loudness-QA).
  Musik: 50,0-s-Loop aus dem 001-Bed `retro-groove.mp3` (der neue 003-Master hatte einen Fade-out).
  SFX: `sizzle`/`fire-whoosh` (Library), `ding`/`pencil-tick` (002), `ice-clink` (ElevenLabs, S10);
  **`flood` (Wassersound S07, ~Sekunde 30) auf User-Feedback entfernt**. S11-Bild via ElevenLabs
  nano-banana-3 (Gemini-Tageslimit).
- **Status:** YouTube öffentlich veröffentlicht 2026-12-22 10:06 UTC
  (https://www.youtube.com/shorts/ECnmkIe9RlA); Instagram Reel 2026-12-22 10:10 UTC
  (https://www.instagram.com/wissenswalter/reel/DhPzed0IH1-/). TikTok blockiert: nicht angemeldet
  im Channel-Profil (`tiktok.status: todo`); Login per QR-Code nötig, danach Upload nachholen.
