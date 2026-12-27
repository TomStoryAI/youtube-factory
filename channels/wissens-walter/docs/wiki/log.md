# Log

## 2026-12-27

**Entscheidung** Auf YouTube stillgelegt: keine neuen Folgen mehr, die alten Videos bleiben öffentlich. Kein Film hat
sein erstes Testpublikum gefüllt. Begründung und Plan: [Geld verdienen](../../../../wiki/geld-verdienen.md).

## 2026-12-24

**Folgen 006 & 007 auf YouTube geplant (25./26.12., 18:00)** Upload-Tool aus dem Haupt-Checkout
(`upload.mjs 006/007` mit `visibility: "scheduled"`): 006 videoId `nOf6t-G-bKc`
(https://www.youtube.com/shorts/nOf6t-G-bKc, publishAt 2026-12-25T18:00:00+01:00), 007 videoId
`ivqdfdW5X-I` (https://www.youtube.com/shorts/ivqdfdW5X-I, publishAt 2026-12-26T18:00:00+01:00).
Studio zeigte beim Schedule-Dialog jeweils exakt Datum/Uhrzeit/Zeitzone; die Liste bestätigte
nach der Verarbeitung beide als **„Geplant" 25.12.2026 / 26.12.2026** (`work/release.json`).
`post-release.json` für 007 verlinkt 006 (`nOf6t-G-bKc`). Nach Start: Post-Release-Kommentar per
`episode:postrelease`; Instagram/TikTok manuell (nicht planbar). Chrome-Profil 9222 danach
geschlossen.

**Folgen 006 & 007 autonom durch die volle Pipeline, YouTube für 25./26.12. geplant** User:
„THEN ON YOUR OWN RUN THE FULL PIPELINE for the next two episodes schedule them for 25th and
26th". Themen (kein `content/trends.json` im Kanal → kein Trend-Lauf nötig): **006 Regen/Petrichor**
(Mythen-Check-Hook „Regen riecht nicht.", 9 neue Acts `rainHook`…`scentMix`, 14 Quellen inkl.
Ghirardo et al. 2026 GCB und Ball et al. 2024) und **007 Drehschwindel** (Ergebnis-zuerst-Hook
„Dreh dich zehnmal. Die Welt dreht sich weiter.", 9 neue Acts `spinHook`…`fixPoint`, Quellen
Angelaki & Cullen 2008, Maruta 2024, Choi 2026, Corrado 2025, StatPearls). Gemeinsame
Schema-Erweiterung: `WALTER_ACTS` um 18 Acts + `labels?: string[]` in
`packages/pipeline/episodes/scenes.ts`. Beide: 10 Shots, 117 Wörter, 48,0 s inkl. 0,8 s Loop-Back,
Voice Rainer Dubois `eleven_v4` 1 Take (006: Flow `dkEUeQqubakq5eYJCbwB`, 396,5 Credits, raw 49,92 s
→ `vo.mp3` 46,94 s; 007: Flow `XlN1la1oyIDftPZnSN0R`, 406,5 Credits, raw 47,92 s → `vo.mp3`
46,88 s), Captions Whisper (50/48 Seiten), je 8–9 neue CC0-SFX + 2 wiederverwendete, Musikbett
`retro-groove.mp3` 48 s, `final.mp4` QA ok (006: Loop-SSIM 0,9933, −14,8 LUFS, 33,1 MB; 007:
0,9923, −14,8 LUFS, 33,8 MB). Wiki: [Ep. 006](episode-006-petrichor.md),
[Ep. 007](episode-007-drehschwindel.md); `content.md`/`upload.md`/`post-release.json` je Folge.
**YouTube-Uploads geplant:** 006 → 2026-12-25 18:00 +01:00, 007 → 2026-12-26 18:00 +01:00
(`work/upload.json`, Schedule-Tool des Haupt-Checkouts). Instagram/TikTok nicht planbar (manuell
nach Start), Post-Release-Kommentar nach Start.

**Episode 005 Redo VERÖFFENTLICHT (YouTube + Instagram)** User: „release walter once yuor done",
G4+G5 damit freigegeben. YouTube public 07:58 UTC https://www.youtube.com/shorts/Gpo6fvpOOOk
(videoId `Gpo6fvpOOOk`, API public/uploaded, `work/release.json`); Instagram Reel 08:02 UTC
https://www.instagram.com/wissenswalter/reel/DhUucAyoozH/ (KI-Label an, FB-Crosspost aus,
`content/instagram/history.jsonl`). Post-Release-Kommentar mit Link zu 004 gepostet
(`UgzY48nHjPTHZWdAFcB4AaABAg`); Anpinnen scheitert wie bei 004 an fehlender Telefonnummer-
Bestätigung. Upload-/Post-Release-Tools liefen aus dem Haupt-Checkout (Secrets + neue
Scheduling-Skripte des anderen Sessions); `work/upload.json` neu angelegt. Kein TikTok
(kein Konto). Danach Auftrag: nächste zwei Folgen (006, 007) autonom durch die volle Pipeline
und für 25./26.12. planen.

**Episode 005 Redo: final.mp4 gebaut, QA ok, True Loop ok — G4 offen** User-G2: „looks good
gief video". `episode:timeline -- 005 --force` (Caption-Timeline unverändert: 0 / 2,48 / 6,52 /
11,26 / 16,18 / 21,04 / 26,81 / 31,11 / 36,63 / 42,44 / 47,20 + 0,80 s `10-loop` mit S01
`frozenFrame: 0`), `episode:build -- 005 --force`, `qa -- 005` → **QA ok**, `final.mp4`
**48,000 s, 1080×1920, 30 fps, 1440 Frames, 33,4 MB, True Loop SSIM 0,9933, −14,7 LUFS,
TP −3,6 dBFS** (Default-Remotion-CRF reichte diesmal für den Loop-Check). `upload.md` auf v2
aktualisiert. **Status: G4 offen** — User-Review `final.mp4`; Upload (G5) noch nicht.

**Episode 005 Redo: animierte Remotion-Vorschau, G2 offen** User: „redo the next episode of
walter. check how deepestbuild lab is building its animations. NO MORE GEMINI. Instead use
remotion and make a knowledge video that is fun to watch with the walrus as main character."
Design „Mid-Century Motion" in
`docs/superpowers/specs/2026-12-24-wissens-walter-remotion-animation-design.md`; G1 „i lgo ahead
i want to see how it looks". Umgesetzt: gemeinsame Szene `kind: "walter"` (zod, 9 Acts) in
`packages/pipeline/episodes/scenes.ts`; Walter-Renderer `src/render/scenes/walter/` mit
Walross-Rig (`Walter.tsx`), Papierwelt (`stage.tsx`), Requisiten (`props.tsx`) und Acts
(`TicklingActs.tsx`, `BrainActs.tsx`, `StudyActs.tsx`); Caption-Platte unten auf Teal;
Animated Contact CLI `src/cli/episode-contact.ts` + `src/contact/`; Kanal-Config auf
`scenes: true`, `promptBased: false`, `loopSeamQa: true`, `gemini:check` entfernt; alte Pläne
001–004 auf `source: "capture"` migriert. Episode 005: Skript, Voice, Captions, Musik und 12 SFX
unverändert; `work/plan.json` mit `walter`-Szenen; Kontaktvorschau
`work/shots/contact.html` + `stills/preview.mp4` (48,0 s, 540×960, 1440 Frames, Captions an,
Loop-SSIM Frame 0 vs. letzter Frame 0,9911). Look-Doku neu: [Look Bible](look.md),
`content/bible/look.md`. **Status: G2 offen** — User schaut sich die Vorschau an; kein
finaler Build, kein Upload.

## 2026-12-23

**Episode 005: final.mp4 gebaut, QA ok, True Loop ok — G4 offen** User: „ok" (G3 ok).
`episode:captions` (Whisper: 127 Wörter / 50 Seiten, letzte Caption 46,78 s), `episode:timeline`
→ 48,0 s inkl. 0,8 s Loop-Back (47,20–48,00), `episode:build` ok. Default-Remotion-CRF ergab
Loop-SSIM **0,9879** (< 0,99) → Bild-Track mit `npx remotion render … --crf=14 --jpeg-quality=95`
neu gerendert, Mix/QA/Loop-Check per `.cache/finish-005.ts` → **QA ok**, **True Loop SSIM 0,9904 /
PSNR 44,4 dB**, **−14,7 LUFS**, TP −3,6 dBFS, 48,000 s, 1080×1920, 30 fps, 1440 Frames, 69,4 MB;
letzte 0,5 s mean −33,0 dB (kein Dead Air), `checkLoopSeam` ok. **G4-Cut-Review (User) offen**;
Upload (G5) noch nicht.

**Episode 005: Voice-Take erzeugt, G3 offen** User: „jo" (ElevenLabs-Freigabe).
`creative_generate_speech` Rainer Dubois (`1R5QO3JCMyxptmE5d2S1`), `eleven_v4`, 1 Take, Flow
`nkNdXWJ5wCLhJtVWQ9dL`, Node `gm0N1TGz8Br7Meg3Jb9f`, Session `yfRQOfp98jOREdIc3rIA`, Generation
`1hWwtRwsTgYDGcvYOIZM`, 483 Credits (≈ 0,097 USD), raw **52,24 s** (Word-Timings in der
Generation enthalten). Normalisiert `--max-pause 0.35 --atempo 1.11` → `vo.mp3` **46,98 s**
(160 Wörter/Min; passt vor den Loop-Back 47,2 s). Status: **G3 offen** — wartet auf User-„voice
ok" vor Captions/Timeline/Build.

**Episode 005: G2 freigegeben, Picks + 10 neue CC0-Sounds** User: „alles super" → G2 ok;
`npm run pick -- 005 01a … 10a` → `work/shots/picked/01–10.png`. **SFX:** Openverse-API war
rate-limited (429, anon_search 10/day erschöpft, Reset ~20 h) → `fetch-sfx.mjs` schlug für alle
Cues fehl; stattdessen Freesound-Suche mit Filter „Creative Commons 0" direkt gescrapt
(`.cache/fs-search.mjs`, `.cache/fetch-sfx-fs.mjs`), Lizenz auf jeder Sound-Seite geprüft, Previews
getrimmt/gefadet, Peak −3 dBFS, 48 kHz Stereo: **10 neue CC0-Cues** (`feather-swoosh`,
`tickle-giggle`, `cricket-chirp`, `whoosh-paper`, `clock-tick`, `balloon-deflate`,
`rubber-band-pluck`, `echo-boop`, `toy-squeak`, `giggle-burst`) + wiederverwendet `ding`,
`pencil-tick`; `work/audio/sfx/SOURCES.md` geschrieben. Musikbett `retro-groove.mp3` (48,0 s) aus
004 kopiert. **Status: G3 offen** — Voice-Take Rainer Dubois (ElevenLabs, 1 Take) nur nach
ausdrücklicher User-Freigabe; kein Voice-Take erzeugt.

**Episode 005: 10 Rohbilder generiert, G2 offen** `SHOT_REFS_MAX=2 shotgen.mjs 005 01..10 a` →
alle 10 Optionen `work/shots/raw/01a–10a.png` (`recovered: true`), `episode:images -- 005 --manual`
„all 10 options present", Kontaktbogen `work/shots/contact.html` + `contact-preview.png` gebaut und
im Browser geöffnet. Status: **G2 offen** — wartet auf User-Picks (01a–10a → `picked/01..10.png`);
noch kein Voice-Take, SFX-Download und Build stehen aus.

**Episode 005: G1 freigegeben** User: „ok dann bau die episode" (G1 ok). Vorher Rückfrage „gibt es
eine Stelle, an der man sich selbst kitzeln kann?" beantwortet: kein bewiesener Selbstkitzel-Ort;
Gaumen-Trick = Folklore/höchstens Knismesis; kitzligste Regionen für fremde Berührung Hals,
Achseln, Bauch, Fußsohlen (Xiong & Kilteni 2026, *Nature Human Behaviour*; Proelss et al. 2022).
In `content.md`, `upload.md`-Beschreibung und Wiki nachgetragen (14 Quellen), gesprochenes Skript
unverändert. Nächster Schritt: 10 Rohbilder via Gemini CDP → G2.

**Episode 005 vorbereitet — G1 offen** [Episode 005 — Selbstkitzeln](episode-005-kitzeln.md):
Thema Selbstkitzeln nach aktuellem Feedback (Hook-Archetyp **Kommando/Selbsttest** statt Konträre
Behauptung, Kommando-Loop „… Also: Kitzel jemand anderen." → „Kitzel dich selbst. Es kitzelt
nicht."; neue, lustige CC0-Sounds statt Scaffold-Standard, kein ElevenLabs-SFX). Recherche mit 12
Quellen (2025/2026 gegengeprüft: Blakemore 1998/1999/2000, Kilteni & Ehrsson 2020/2024, Gu et al.
2025 Metaanalyse, Kilteni 2025, Ishiyama 2025, Enmalm et al. 2026, Van Doorn et al. 2014, Lemaitre
et al. 2016). 124 Wörter, 10 Shots, 48,0 s inkl. 0,8 s Loop-Back. `content.md`, `script.md`,
`spoken.md`, `work/plan.json`, `prompts.md`, `upload.md` (mit Post-Release-Kommentar zu 004),
`work/post-release.json` gebaut; `episode:check -- 005` ok. Status: **G1 offen** — keine Bilder,
kein Voice-Take.

**Post-Release-Kommentar wie Pumper Papst übernommen (004 → 003)** User-Vorgabe: Pumper Papst
postet immer einen Kommentar mit einer anderen Folge, das für Walter übernehmen. Pumper Papsts
`post-release.mjs` in das geteilte `packages/platforms/tools/youtube-upload/post-release.mjs`
verschoben (kanal-neutral: löst Kanal/Session aus `channel.json` wie `upload.mjs`), npm-Script
`episode:postrelease` bei beiden Kanälen; Pumper-Factory-Skill + Upload-README aktualisiert.
Für 004 `work/post-release.json` angelegt (Hook-Zeile + Alltagsbild + Link zu 003 Capsaicin) und
Kommentar gepostet: ID `Ugworkf7_lBPQG4PfiF4AaABAg` (Text: „Deine Zunge schmeckt nur fünf Dinge.
Den Rest riechst du. / Augen zu, Nase zu: Apfel oder Kartoffel – kaum ein Unterschied. 👃 /
Folge 003 (Capsaicin – warum Chili brennt): https://www.youtube.com/shorts/ECnmkIe9RlA").
**Anpinnen blockiert:** Studio verlangt Telefonnummer-Bestätigung („Um Kommentare anpinnen zu
können, musst du deine Telefonnummer bestätigen"); Tool erkennt das jetzt und klickt nicht auf
„Bestätigen". Nach Verifizierung `npm run episode:postrelease -- 004` erneut ausführen. Regeln in
[Antworten auf Kommentare](comment-voice.md) dokumentiert. Hinweis: Pumper-OAuth-Token ist
abgelaufen (`invalid_grant` bei 009-Dry-Run) — betrifft nur die Data-API-Schritte dort.

**Episode 004 veröffentlicht (YouTube + Instagram); TikTok offen** User: „ok los gehts upload go"
(G4 + G5). YouTube öffentlich **08:53 UTC** (https://www.youtube.com/shorts/694N-k2Kdx8,
Video-ID `694N-k2Kdx8`, API: public/processed/succeeded, Kategorie 27 Education); Instagram Reel
**08:59 UTC** (https://www.instagram.com/wissenswalter/reel/DhSQDWVouV6/, KI-Label an,
Facebook-Crosspost aus; `content/instagram/history.jsonl`). **TikTok: entfällt** — Wissens-Walter
hat kein TikTok-Konto (User-Korrektur 2026-12-23; auch bei 003 kein offener Kanal mehr).
Upload-Tool-Hinweise: `youtube-upload` blieb nach „Videoupload abgeschlossen" in der
Warteschleife hängen (versteckter DOM-Text „Wird hochgeladen…" matcht den Busy-Regex) und die
Pflichtfrage „nicht für Kinder" war nicht gesetzt — Dialog manuell über CDP zu Ende gebracht
(`work/release.json` geschrieben); `instagram-upload` klappte beim 2. Versuch (1. Mal
„video file input not found in composer"). Lehre für Tools: Sichtbarkeit vor Regex/Selektor prüfen
bzw. Composer-Öffnung mit Retry.

**Episode 004: final.mp4 gebaut, QA ok, True Loop ok — G4 offen** User: „bau die episode als
mp4". `vo.mp3` mit `--atempo 1.075` auf 47,01 s nachgezogen (1.06 → 47,68 s, letzte Caption lief in
den Loop-Back); Captions per Whisper (120 Wörter / 49 Seiten, letzte 46,84 s). `episode:timeline`
→ 48,0 s inkl. 0,8 s Loop-Back (47,20–48,00). Erster `episode:build` scheiterte am
Chrome-Verbindungs-Timeout (paralleler pumper-papst-010-Render, ~18 MB RAM frei); Retry lief, aber
Default-Remotion-CRF ergab Loop-SSIM **0,9890** (< 0,99). Bild-Track mit
`npx remotion render … --crf=14 --jpeg-quality=95` neu gerendert, Mix/QA/Loop-Check per Skript →
**QA ok**, **True Loop SSIM 0,9912 / PSNR 44,2 dB**, −14,6 LUFS, TP −3,4 dBFS, 48,000 s,
1080×1920, 30 fps, 1440 Frames, 73,4 MB; letzte 0,5 s Musikbett mean −32,1 dB (kein Dead Air).
**G4-Cut-Review (User) offen**; Upload (G5) noch nicht. Lehre: Bei Loop-SSIM knapp unter 0,99
Bild-Track mit `--crf=14 --jpeg-quality=95` rendern (Datei 003/004 handhabbar, +~15 MB).

**Episode 004: Voice-Take erzeugt, G3 offen** ElevenLabs-MCP funktioniert wieder (Retry auf
User-„continue"): `creative_generate_speech` Rainer Dubois (`1R5QO3JCMyxptmE5d2S1`), `eleven_v4`,
1 Take, Flow `FnYE9LWobOHtxkf8AVuD`, Node `GPN28baHkeKzBLHxv5jy`, Session `5SYhhQ6o0SqX998mBjOj`,
Generation `w2ixhRxuWcykrl2hdDyy`, 469,5 Credits (≈ 0,09 USD), raw 50,56 s. Word-Timings (125 Tokens
inkl. Gedankenstriche, Tags gefiltert) → `work/elevenlabs-words.json`. Normalisiert
`--max-pause 0.35 --atempo 1.06` → `vo.mp3` 47,68 s (Ziel 48 s). `SOURCES.md` geschrieben. Status:
**G3 offen** — wartet auf User-„voice ok" vor Captions/Timeline/Build.

## 2026-12-22

**Episode 004: SFX `apple-crunch` (CC0) geladen, G3 Voice durch ElevenLabs-MCP-Fehler blockiert**
User-Go für ElevenLabs („yup schau dass das ne banger folge wird"). `creative_generate_speech`
und `creative_generate_in_flow`/`creative_run_flow_nodes` (Voice Rainer Dubois, `eleven_v4`, 1 Take;
ebenso SFX) scheiterten reproduzierbar mit Backend-Fehler **„Query rejected by admin query settings"
(Code 411)**; Flow `YK4B8dVqpa3ht3p99CTi` hat 2 tts-Nodes im Status `not_run` (nichts erzeugt/charged),
Estimate/Read-Tools funktionieren. Fallback SFX: `apple-crunch` als CC0-Freesound-Cue („Bite (Apple)",
wadaltmon, 0,5 s) per `fetch-sfx.mjs`/Openverse geladen → `work/audio/sfx/apple-crunch.mp3`, keine
Credits. Voice-Take fehlt weiter; Optionen: später erneut versuchen oder manuell in ElevenLabs
generieren und als `work/audio/vo/raw.mp3` speichern. Status: **G3 blockiert**.

**Episode 004: G2 freigegeben, Picks gesetzt, Musik-Loop 48 s** User: „alles super" → G2
freigegeben; `npm run pick -- 004 01a … 10a` → `work/shots/picked/01.png`–`10.png`. Musikbett
aus dem 50-s-Loop (003/001) per `acrossfade` auf **48,0 s** geschnitten (`retro-groove.mp3`,
−18,9 LUFS; 50-s-Version als `retro-groove-50s.mp3` Reserve). Status: **G3 offen** — Voice-Take
(Rainer Dubois, ElevenLabs, 1 Take) braucht vorher ausdrückliche User-Freigabe (ebenso SFX
`apple-crunch`). Kein Voice-Take erzeugt, nichts veröffentlicht.

**Episode 004: G1 freigegeben, G2-Bilder erzeugt** User: „g1 ja" (Hook-Variante A v2 + Skript +
Faktencheck freigegeben). 10 Rohbilder via Gemini CDP (`shotgen.mjs 004 01..10 a`,
`SHOT_REFS_MAX=2`, `recovered`), `episode:images -- 004 --manual` → alle 10 Optionen da;
Kontaktbogen `work/shots/contact.html` + `contact-preview.png` gebaut und im Browser geöffnet.
Status: **G2 offen** — wartet auf User-Picks (01a–10a → `picked/01..10.png`); noch kein
Voice-Take. SFX `apple-crunch` weiter unentschieden (ElevenLabs nur nach ausdrücklicher Freigabe;
sonst nur `ding`).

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
