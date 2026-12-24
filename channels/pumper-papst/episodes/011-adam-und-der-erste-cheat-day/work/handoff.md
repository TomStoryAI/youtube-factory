# Handoff — Predigt 011 „Adam und der erste Cheat Day" (Stand 2026-12-24)

## Status

- **G1–G4 erledigt:** Skript V3 (G1-Feedback 2026-12-23: „Ein Dönerbaum." als eigene
  Zeile, Adam/Eva/Schlange von Anfang an mit dicken Muskeln, Schlange mit
  Bizeps-Arm-Schwanzende, Engel mit Brokkolischwert und Pute mit Reis und Brokkoli),
  25 Shots, Voice, Captions, Timeline, Build, QA ok.
- **Final:** `episodes/011-adam-und-der-erste-cheat-day/final.mp4`
  — 1080×1920, 30 fps, 66,0 s, 86,6 MB, QA ok (`qa -- 011`).
- **G5-Release erledigt (2026-12-24):**
  - YouTube: **geplant für 24.12.2026 13:00 (Europe/Berlin)** —
    https://www.youtube.com/shorts/qusTCLvlFK8 — Studio-Liste „Geplant ·
    24.12.2026"; API `publishAt: 2026-12-24T12:00:00Z`, `privacyStatus: private`,
    `uploadStatus: processed`, `processingStatus: succeeded`. Bis zum Start privat;
    oEmbed erst nach 13:00 prüfen.
  - Instagram: https://www.instagram.com/pumperpapst/reel/DhUtIOnIjV3/ (KI-Label an,
    Facebook-Kreuzpost aus).
  - TikTok: https://www.tiktok.com/@pumperpapst/video/7722775852701781270 (oEmbed 200,
    KI-Label an).
  - `comments:list` danach: 0 offene Threads.
- **Offen — Post-Release** (Playlist „Die Fibel", angepinnter Kommentar zu Predigt 010,
  Shorts-Cover aus Shot 09): `work/post-release.json` und `work/cover.jpg`
  (1080×1920, ~405 kB) liegen bereit. `post-release.mjs` verweigert den Lauf vor
  `publishAt` (`video is scheduled for ...`). Nach 13:00:
  `npm run episode:postrelease -- 011`, danach oEmbed 200 prüfen.

## Skript (V3)

- Hook: „Gott sprach zu Adam: „Adam. Kein Cheat Day."" — erster Bildtext identisch.
- 27 Zeilen, 119 Wörter; 25 Shots; Ende 66,0 s.
- Witz-Hygiene: kein Rind, kein „Und siehe:", kein Kreatin/Testo, kein „Keine Pose.
  Nur Hingabe."; „Wheymen." als Signatur. Gott nur als Licht/Stimme.

## Referenzen / Bilder

- Neue Figuren: `content/bible/adam/01-front.png`, `content/bible/eva/01-front.png`,
  `content/bible/schlange/01-front.png`.
- 25 Shots `work/shots/picked/01.png`–`25.png`; Cover aus Shot 09 (Dönerbaum mit
  Adam, Eva und Schlange) → `work/cover.jpg`.

## Voice / Captions

- Elderbark `2HmIg4yvRgcH2ZDgiwGz`, `eleven_v4`, 2 Takes (349 Credits je Take):
  Take 1 `bWahoOEGSkvhRLCWmd5N` (61,52 s roh) verwendet, Take 2 `vsrWQtJCuws0ygfqZjiq`
  (61,84 s) nicht verwendet. Details: `work/audio/vo/SOURCES.md`.
- Normalisiert: `episode:voice -- 011 --force --max-pause 0.5 --atempo 1.00` → 61,47 s.
- Wortzeiten: `work/elevenlabs-words.json` (117 Wörter, Shift −0,05 s);
  Captions: `work/captions.json` (69 Seiten); Timeline: `work/episode.json`
  (25 Shots, 66 s, Musik `epic-orchestra.mp3`, `musicGainDb` −6).

## Sounddesign

18 Cues (jede Datei einmal; Quellen `work/audio/sfx/SOURCES.md`):

| Shot | Cue |
|---|---|
| 02 | `paradise-birds` |
| 03 | `eva-fanfare` |
| 04 | `snake-hiss` |
| 07 | `crickets` |
| 09 | `harp-gliss` |
| 10 | `stomach-growl` |
| 11 | `snake-hiss-2` |
| 14 | `eva-crunch` |
| 16 | `adam-chomp` |
| 17 | `tummy-burp` |
| 18 | `scale-creak` |
| 19 | `gong` |
| 20 | `thunder-crack` |
| 21 | `fire-whoosh` |
| 22 | `plate-clink` |
| 23 | `fail-fanfare` |
| 24 | `sigh` |
| 25 | `bass-drop` |

## Lessons

- **YouTube-Planung:** Nach dem Klick auf „Veröffentlichungszeitpunkt festlegen" zeigte
  Studio den Hinweis-Dialog „Die Vorabprüfung deiner Inhalte läuft noch" (Button „OK").
  Das Tool wartete 60 s auf die Bestätigung und brach ab (`publish confirmation did
  not appear`); die Planung wurde erst nach Klick auf OK wirksam („Veröffentlichungs-
  zeitpunkt festgelegt — Dein Video wird am 24. Dezember 2026 um 13:00 auf öffentlich
  gestellt"). Per CDP OK geklickt, Studio-Zeile „Geplant" und API geprüft,
  `work/release.json` geschrieben. Tool-Fix: `dismissPrecheckNotice` in
  `studio-schedule.mjs`, im Bestätigungs-Loop von `upload.mjs` aufgerufen.
- Release-Chrome (Port 9231, `%TEMP%\pumper-release-profile`) nach dem Release beendet.

## Nächste Schritte

- Nach 13:00: `npm run episode:postrelease -- 011` + oEmbed-Check.
- Predigt 012 („Der verlorene Sohn und das erste Weihnachtsessen", Ziel 26.12.2026):
  Skript V1 + `work/hook.md` stehen, wartet auf G1 „script ok".
