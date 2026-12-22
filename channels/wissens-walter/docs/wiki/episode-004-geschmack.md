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
  at: "2026-12-22T15:40:51Z"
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
- **Status:** **wartet auf G1** (Hook-Variante A v2 + Skript + Faktencheck) → G2 Bilder (10 Shots),
  G3 Voice (Rainer Dubois, 1 Take), G4 Build/QA/True Loop, G5 Upload. Noch nichts veröffentlicht.
