# Handoff — Predigt 005 „Broses und die muskulöse Stirn" (Stand 2026-12-18, 12:30)

## Fertig

- **Ordner:** `episodes/005-broses-und-die-muskuloese-stirn/` (Teil 3 von 3, Finale).
- **Skript V3 (Umbau 2026-12-18):** 22 Shots. `spoken.md`, `script.md`, `plan.json`, `prompts.md` synchron;
  `npm run episode:check -- 005` → `plan ok: 005 (22 shots)`.
  - **Neuer Hook (Shots 1–3):** „Broses sah: Sein Volk war schwach geworden." → Broses allein,
    mega-übertrieben, kaut an einem old-school Fleisch-Protein-Riegel (Schlange/Schaf/Elefant),
    **keine Brosianer im Hintergrund** (Mensch-Vorgabe). „Ihre Muskeln schmolzen." → fitter Brosianer,
    dessen Bizeps wie Butter zerläst. „Ihr Gewicht wuchs." → alte Bild-03 (fette Gemeinde).
  - **Alte Shots 05/06:** „Und sehr fett. Und sehr ungesund." gestrichen; altes Bild 05 ersetzt Bild 06
    bei „Sie lagen nur noch herum und aßen Kuchen."; altes Bild 06 raus.
  - **Rocky-Block neu (Shots 15–19):** „Zehn heilige Steine. Zehn Kraftakte." → „Sie hoben die zehn
    heiligen Steine." → „Mit jedem Stein wurden sie stärker." → „Nur echtes Training macht echte
    Muskeln. Stein für Stein wurden sie wieder stark." → „Und siehe: Die Muskeln kamen zurück.
    Alle waren wieder auf Kurs." (kein Eisen, keine rohen Eier, kein Leg Day mehr).
  - **Shot 14:** „Erst die kleinen. Dann die großen." — neu mit kleinen und großen Brosianern + Broses.
  - **Payoff (Shot 21):** alte Shots 22+23 verschmolzen: „Und ihre Stirn wurde muskulös. Wie zwei
    Engelflügelchen." — Hermes-Flügelchen an den Schläfen (Referenz `raw-v1/22a.png`), keine
    fleischigen Monster-Flügel. Danach Wheymen (altes Bild 24, hat schon Hermes-Flügelchen + 10 Steine).
- **Plan/Prompts:** `targetDuration: 100`, `imageOptions: 1`, `musicGainDb: -16`.
  - Refs: `moses`, `steine` (003 `picked/20.png`), `kuscheltiere`, `spritze`, neu `stirn`
    (`work/shots/raw-v1/22a.png`).
  - SFX im Plan: 02 `melt-splat`, 07 `slap`, 09 `shimmer`, 16 `strain-groan`, 20 `thunder`,
    22 `bass-drop` (−6 dB). **Hook-Sound (crunch für Shot 01) fehlt noch** — Openverse gab HTTP 429
    beim Versuch „Crunchy Bite" (ursenfuns) zu laden; später erneut versuchen, dann `crunch` bei
    Shot 01 (+0.0, −10 dB) eintragen. `melt-splat` liegt im SFX-Ordner (eingetragen in SOURCES.md).
- **Bilder:** V1-Bilder archiviert in `work/shots/raw-v1/` (plus `01a-brosianer.png`,
  `01a-falsch-salat.png`). **Alle 22 Shots in `work/shots/raw/` fertig** (Stand 2026-12-18 12:46 UTC):
  - Übernommen: 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 20, 22.
  - Neu generiert: 01 (Broses solo, riesiger old-school Fleisch-Protein-Riegel, mega-verdutzt),
    02 (fitter Brosianer, Bizeps schmilzt), 14 (kleine + große Brosianer mit Broses),
    15 (zehn heilige Steine vor Broses), 16 (Brosianer heben die heiligen Steine, Broses im
    Trainingsgewand), 17 (mit jedem Stein stärker), 18 (nur die heiligen Steine, kein Eisen),
    19 (Steinstapel mit goldenem zehnten Stein, Arme erhoben), 21 (Hermes-Flügelchen am Kopf,
    Vorlage `raw-v1/22a.png`).
  - **Kontaktbogen gebaut:** `work/shots/contact.html` (22 Shots, 22 Optionen), im Browser geöffnet.
  - **Wichtig:** Nicht parallel zum 006-Sheet-Watcher (`gen-sheets-006.mjs`) generieren — Downloads
    landen sonst im falschen Ordner/Bild (Chromium `Browser.setDownloadBehavior` teilt sich den Pfad).

## Nächste Schritte

1. Warten bis `gen-sheets-006.mjs` endet, dann fehlende Bilder generieren (01, 15, 16, 17, 18, 19, 21),
   jedes Bild visuell prüfen (Identität, Szene, kein Text, 9:16), `npm run contact -- 005` und
   Kontaktbogen im Browser öffnen/zeigen.
2. Picks vom Menschen → `npm run pick -- 005 ...`, `node tools/build-picked-html.mjs 005`.
3. Voice (G3): Stimme `2HmIg4yvRgcH2ZDgiwGz`, Modell `eleven_v4`, **1 Take**, `spoken.md` als Text;
   `episode:voice -- 005 --force --max-pause 0.5 --atempo 1.00`.
4. Captions (`captions-from-elevenlabs.mjs`), Timeline, Build, QA, G4, Upload (G5) wie im Factory-Skill.
5. Hook-Sound `crunch` beschaffen (CC0) und in Shot 01 eintragen.

## Wichtige User-Vorgaben für 005

- Hook: „Broses sah: Sein Volk war schwach geworden. Ihre Muskeln schmolzen. Ihr Gewicht wuchs."
  Bild 01: nur Broses, RICHTIG übertrieben, old-school Proteinriegel (Fleischriegel aus Schlange,
  Schaf, Elefant), keine Brosianer im Hintergrund.
- Rocky-Theme = sie heben die zehn heiligen Steine; „Und sehr fett und sehr ungesund" raus;
  Bild 23 (Monster-Flügel) raus → Hermes-Flügelchen an der Stirn (Bild 22), dann Wheymen.
- Erster Sound muss witzig sein; keine künstliche Pause vor „Wheymen.".

## Abschluss 2026-12-18

- **Bilder:** 22/22 gepickt (`work/shots/picked/`). 09 + 12 als Upscale aus Gemini-Preview gesichert (Generierung hing im Pending).
- **Voice:** ElevenLabs eleven_v4, 1 Take, 84,08 s → vo.mp3 83,99 s; Wortzeiten über ElevenLabs Scribe → `work/elevenlabs-words.json`.
- **VO-Schnitt (ohne neues TTS):** zweites „Und siehe:" bei Shot 19 („Die Muskeln kamen zurück.") aus `vo.mp3` geschnitten (Cut 68,85–70,10 s, Backup `vo-v1.mp3`), Wortzeiten/Captions verschoben → 149 Wörter, 71 Seiten.
- **Sounds (überarbeitet):** 01 `crunch` (Crunchy Bite, neu CC0), 02 `melt-splat`, 06 `sheep-bleat` (Kuscheltier-Callback aus 004), 07 `slap`, 12 `boxing-bell` (neu CC0), 15 `shofar`, 16 `strain-groan`, 20 `choir` (statt thunder), 22 `bass-drop`. `shimmer` (Klingeln bei Petersilie) entfernt, ebenso `thunder`. Quellen in `work/audio/sfx/SOURCES.md`.
- **Timeline/Build:** letzter Shot auf 85,4 s gesetzt; `final.mp4` 85,4 s, 1080×1920, 30 fps, `npm run qa -- 005` → QA ok. Altes Video als `final-v1.mp4` behalten.
- **Veröffentlicht als BROSES FINALE (G5, 2026-12-18):** YouTube https://www.youtube.com/shorts/LvgJW-kNfME (public, oEmbed 200, API processed) · Instagram https://www.instagram.com/pumperpapst/reel/DhGZ3fdIO1p/ · TikTok https://www.tiktok.com/@pumperpapst/video/7720716018695277846. `comments:list` direkt danach: 0 offene Threads.
