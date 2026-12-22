# Log

## 2026-12-22

**Hook-Feedback 2026-12-22 + Episode 004 v2** Neues Kanal-Konzept
[Hooks und Loop-Nähte](hooks.md): Bestandsaufnahme 001–004, Diagnose („Na dann … ich mal
wieder …"-Lead-in viermal = Serien-Jingle, verschiebt den Hook um 2–3 s nach hinten), sieben
Hook-Archetypen für Abwechslung und fünf Loop-Naht-Muster ohne Lead-in. Episode 004 auf
Entwurf v2 umgebaut: Hook „Deine Zunge schmeckt nur fünf Dinge. Den Rest riechst du." steht
jetzt ab Frame 0, Loop über Antwort-Echo („… Frag deine Nase." → „… Den Rest riechst du.");
121 Wörter, 48,0 s inkl. 0,8 s Loop-Back (statt 133 Wörter / 50,0 s). `plan.json`, `spoken.md`,
`prompts.md`, `upload.md`, Wiki-Konzept aktualisiert; `episode:check -- 004` ok. Status weiter
**G1 offen**.

**Episode 004 vorbereitet (wartet auf G1)** [Episode 004 — Geschmack](episode-004-geschmack.md):
Thema Geschmack/Zunge/Nase nach 001-Formel (Evergreen, Alltag, konträre Behauptung, testbarer
Trick). Hook „Deine Zunge schmeckt nur fünf Dinge. Den Rest riechst du.", Loop „Nase zu → Apfel →
Nase zu", 10 Shots, 133 Wörter, 50,0 s inkl. 0,8 s Loop-Back. Recherche mit 12 Quellen (2025/2026
gegengeprüft, u. a. Khorisantono et al. 2025 *Nature Communications* N = 25, Egan 2024 *NEJM*,
Spence 2015/2016/2022). `content.md`, `script.md`, `work/plan.json`, `spoken.md`, `prompts.md`,
`upload.md` (Entwurf) gebaut; `episode:check -- 004` ok. Musikbett `retro-groove.mp3` (50,0-s-Loop
aus 003/001) übernommen; SFX `ding`/`pencil-tick` (003), `rubber-stamp`/`pop` (001), `shimmer`
(Library); neuer SFX `apple-crunch` geplant (ElevenLabs, nur nach User-Freigabe). Status: **G1
offen** — nichts generiert oder veröffentlicht.

**Episode 003 veröffentlicht** [Episode 003 — Capsaicin](episode-003-capsaicin.md): Skript v3 (erklärt
„warum Schmerz" = Schutzalarm), 50,0 s, QA ok, True Loop ok; `flood`-Wassersound auf User-Feedback
entfernt, Musik-Loop auf 001-Bed umgestellt (003-Master hatte Fade-out). YouTube öffentlich
(https://www.youtube.com/shorts/ECnmkIe9RlA, 10:06 UTC) und Instagram Reel
(https://www.instagram.com/wissenswalter/reel/DhPzed0IH1-/, 10:10 UTC) veröffentlicht.
TikTok noch offen: nicht im Channel-Chrome-Profil angemeldet (QR-Login nötig).

**Analyse & Folge 003 vorbereitet** [Episoden-Analyse 2026-12-22](episoden-analyse-2026-12-22.md)
angelegt: YouTube 001 = 140 Views / 7 Likes / 3 Kommentare (~40 h), 002 = 32 Views / 1 Like /
1 Kommentar (~20 h); Instagram 001 = 108 Views, 002 = 2 API-/3 App-Views (Totalausfall);
Kanal 3 Abos, IG 0 Follower. Erster 003-Entwurf (Absichtsgedächtnis/Vergessen) auf
User-Feedback verworfen. Neuer Entwurf v2: **Chili/Capsaicin** („Chili brennt nicht. Dein
Gehirn glaubt das nur."), `episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/`
mit Recherche (11 Quellen, 2025/2026 gegengeprüft), Skript (11 Shots, 124 Wörter, 48,0 s inkl.
Loop-Back) und Shot-Prompts; `work/plan.json` + `spoken.md` + `prompts.md` gebaut,
`episode:check -- 003` ok. Status: **wartet auf G1** (Hook + Skript) → G2 Bilder.

**Struktur** [Format-Strategie & Kanal-Portfolio](format-strategy.md) aus dem geteilten
Wiki übernommen; `index.md` und `repo:`-Quellen angepasst.

**Struktur** Nicht getrackte `content/instagram/history.jsonl`-Quellen aus den
Episoden-Konzepten entfernt; Wiki-Prüfung läuft jetzt zentral über `npm run wiki:check`
im Repo-Root.

## 2026-12-21

**Struktur** Kanal-Wiki zu einem vollständigen OKF-v0.3-Bundle ausgebaut:
[Look Bible](look.md), [Stimme](voice.md), [Antworten auf Kommentare](comment-voice.md),
[Quellen und Faktenprüfung](quellen-und-fakten.md),
[Episode 001](episode-001-tuereffekt.md) und [Episode 002](episode-002-ohrwurm.md)
angelegt (`draft`, Quellen `repo:channels/wissens-walter/...`); `index.md` verlinkt
jetzt die Konzepte im Bundle statt nur Dateien außerhalb. `npm run wiki:check`
prüft jetzt alle Kanal-Wikis und `wiki/`.
