---
type: Episode
title: Episode 004 — Geschmack
description: Warum die Zunge nur fünf Dinge schmeckt — fünf Grundgeschmäcker, Aroma-Route über den Rachen in die Nase, Gehirn-Studie mit 25 Personen, Zungenkarten-Mythos und der Nase-zu-Trick.
tags: [wissens-walter, episode, 004, geschmack, zunge, nase, aroma, retronasal, zungenkarte]
sources:
  - id: ep004-content
    resource: repo:channels/wissens-walter/episodes/004-geschmack-warum-deine-zunge-nur-fuenf-dinge-schmeckt/content.md
  - id: ep004-upload
    resource: repo:channels/wissens-walter/episodes/004-geschmack-warum-deine-zunge-nur-fuenf-dinge-schmeckt/upload.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-23T09:27:00Z"
status: draft
---

# Episode 004 — Geschmack

- **Hook (ab Frame 0, v2):** „Deine Zunge schmeckt nur fünf Dinge. Den Rest riechst du."
  (kein „Na dann"-Lead-in mehr — User-Feedback 2026-12-22, siehe [Hooks und Loop-Nähte](hooks.md)).
- **Loop-Naht:** letzte Zeile „… Frag deine Nase." → Hook „Deine Zunge schmeckt nur fünf Dinge.
  Den Rest riechst du." (Antwort-Echo; True Loop in Bild und Ton, 0,8 s Loop-Back auf S01).
- **Inhalt (Entwurf v2):** Die Zunge erkennt nur fünf Grundgeschmäcker — süß, sauer, salzig, bitter,
  umami (Chandrashekar et al. 2006; Egan 2024). Das meiste, was wir als „Apfel" schmecken, ist
  Aroma: Beim Kauen steigen Duftstoffe durch den Rachen in die Nase (retronasale Olfaktion;
  Shepherd 2006; Pu et al. 2024; Sakhawat et al. 2026). 2025 zeigte eine fMRI-Studie mit 25
  Personen, dass reine retronasale Gerüche im Inselkortex fast dasselbe Muster auslösen wie
  Süßes/Herzhaftes (Khorisantono, Veldhuizen & Seubert 2025, *Nature Communications*). Das Gehirn
  verortet den Geruch im Mund („oral referral", Spence 2016). Die Zungenkarte aus der Schule ist
  ein Mythos (Egan 2024; Spence 2022; Collings 1974). Trick: Augen zu, Nase zu, Apfel oder rohe
  Kartoffel kosten; Nase zuhalten, kauen, dann auf — das Apfel-Aroma kommt zurück.
- **Länge/Shots:** 48,0 s inkl. 0,8 s Loop-Back (121 Wörter, 10 Shots). Quellen: 12, 2025/2026
  gegengeprüft. Ehrlich eingeordnet: keine „80 %"-Zahl (Spence 2015), N = 25, Textur/Temperatur/
  Schärfe tragen mit bei, Fett/Stärke kein anerkannter sechster Grundgeschmack.
- **Produktion:** `work/plan.json`, `spoken.md`, `prompts.md` gebaut; `episode:check -- 004` ok.
  Musikbett `retro-groove.mp3` (aus 003/001-Loop) übernommen, im Build auf 48,0 s schneiden; SFX
  `ding`/`pencil-tick` (003), `rubber-stamp`/`pop` (001), `shimmer` (Library); neuer SFX
  `apple-crunch` geplant (ElevenLabs, nur nach User-Freigabe), Alternative nur `ding`.
- **Status:** **G1 + G2 freigegeben** („g1 ja" / „alles super", 2026-12-22): Picks
  `work/shots/picked/01.png`–`10.png`; Musikbett 48,0 s (`work/audio/music/retro-groove.mp3`,
  −18,9 LUFS); `apple-crunch` als CC0-Cue (`work/audio/sfx/apple-crunch.mp3`). **G3 blockiert:**
  ElevenLabs-MCP-Generationen (Voice Rainer Dubois `eleven_v4`, 1 Take; auch SFX) scheiterten mit
  Backend-Fehler Code 411 „Query rejected by admin query settings" (Nodes `not_run`, nichts
  charged). **2026-12-23 Retry erfolgreich:** Voice-Take erzeugt (Flow `FnYE9LWobOHtxkf8AVuD`,
  Generation `w2ixhRxuWcykrl2hdDyy`, 469,5 Credits, raw 50,56 s) → normalisiert `vo.mp3` 47,68 s;
  Word-Timings `work/elevenlabs-words.json`; `vo.mp3` 47,01 s (`--atempo 1.075`). **G3 ok**
  (User: „bau die episode als mp4"), **final.mp4 gebaut, G4 offen:** 48,0 s, 1080×1920, 30 fps,
  1440 Frames, 73,4 MB, −14,6 LUFS, TP −3,4 dBFS, QA ok, True Loop SSIM 0,9912 / PSNR 44,2 dB
  (Bild-Track mit `--crf=14 --jpeg-quality=95`; Default-CRF ergab 0,9890); Captions Whisper 120
  Wörter / 49 Seiten (letzte 46,84 s). **G4 + G5 freigegeben und veröffentlicht (2026-12-23):**
  YouTube öffentlich 08:53 UTC https://www.youtube.com/shorts/694N-k2Kdx8 (Video-ID `694N-k2Kdx8`,
  public/processed); Instagram Reel 08:59 UTC
  https://www.instagram.com/wissenswalter/reel/DhSQDWVouV6/. **TikTok:** Wissens-Walter hat kein
  TikTok-Konto (User 2026-12-23) — nicht Teil des Releases. **Post-Release-Kommentar (2026-12-23):**
  Kommentar mit Link zu Folge 003 gepostet (`Ugworkf7_lBPQG4PfiF4AaABAg`, Text in
  `work/post-release.json`); Anpinnen noch offen, Studio verlangt Telefonnummer-Bestätigung
  (siehe [Antworten auf Kommentare](comment-voice.md)).
