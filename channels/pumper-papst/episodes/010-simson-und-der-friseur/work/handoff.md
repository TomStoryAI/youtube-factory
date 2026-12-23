# Handoff — Predigt 010 „Simson und der Friseur" (Stand 2026-12-23)

## Status

- **G1–G5 erledigt:** Skript V1 (freigegeben mit Feedback „lebendige muskulöse Haare",
  „total übertriebene Gemälde"), 23 Shots, Voice, Captions, Timeline, Build, QA ok.
- **Final:** `episodes/010-simson-und-der-friseur/final.mp4`
  — 1080×1920, 30 fps, 76,0 s, 77,8 MB, QA ok (`qa -- 010`).
- **G5-Upload erledigt (2026-12-23):** veröffentlicht auf allen drei Plattformen:
  - YouTube: https://www.youtube.com/shorts/Q_NG2LxKvsI (oEmbed 200, API
    `public`/`processed`/`succeeded`; Playlist „Die Fibel", angepinnter Kommentar
    mit Link zu Predigt 009, Cover aus Shot 06 — `post-release` 4/4 ok)
  - Instagram: https://www.instagram.com/pumperpapst/reel/DhSTGBGoGTF/
  - TikTok: https://www.tiktok.com/@pumperpapst/video/7722428748351655171 (oEmbed 200, KI-Label an)
  - `comments:list` danach: 0 offene Threads.

## Skript (V1)

- Hook: „Gott sprach zu Simson: ‚Simson. Kein Friseur.'" — erster Bildtext identisch.
- 28 Zeilen, 141 Wörter; 23 Shots; Ende 76,0 s (~4,3 s Ausklang nach „Wheymen.").
- Kein Rind, kein „Und siehe:", kein Kreatin/Testo, kein „Keine Pose. Nur Hingabe.".
- Menschliches Feedback 2026-12-22: lebendige muskulöse Haare in Shots 06, 07, 13,
  20, 23; alles total übertriebene Gemälde. Feedback danach: Shot 13 → Haare verraten
  Simson; Shot 21 → Arschbombe durchs Tor (Rückenansicht, Hintern im Vordergrund).

## Referenzen / Bilder

- `content/bible/simson/01-front.png` (massiger nachgezogen: Stiernacken, Fass-Brust,
  Arme wie Oberschenkel), `content/bible/delila/01-front.png`,
  `content/bible/friseur/01-front.png` (1512×2688).
- 23 Rohbilder `work/shots/raw/01a.png`–`23a.png` (alle 01a), gepickt nach
  `work/shots/picked/01.png`–`23.png`.
- Verworfene Rohbilder: `raw/rejected/13a-v1.png`, `21a-v1.png`, `21a-v2.png`.

## Voice / Captions

- Elderbark `2HmIg4yvRgcH2ZDgiwGz`, `eleven_v4`, 2 Takes (je 418,5 Credits):
  Take 1 `cm0iGwN4IlBuT0n5Ki13` (71,52 s roh, flow `QSsp8gl1X8WElm8UcrXL`,
  session `iDeJw1C9xPAPyC76WSYu`) verwendet; Take 2 `jUmCuCQm9J6dii3DUrzs`
  (72,32 s) nicht verwendet.
- Normalisiert: `episode:voice -- 010 --force --max-pause 0.5 --atempo 1.00` → 71,49 s
  (0,037 s führende Stille entfernt). Doku `work/audio/vo/SOURCES.md`.
- Wortzeiten: `work/elevenlabs-words.json` (137 Wörter, Shift −0,037 s). Captions:
  `work/captions.json` (137 Wörter, 69 Seiten). Timeline: `work/episode.json` (23 Shots,
  `targetDuration` 76).

## Sounddesign (15 Cues final, jede Datei einmal; Quellen `work/audio/sfx/SOURCES.md`)

Dauerregel im Wiki: immer neue lustige Sounds, 1 Cue pro Shot, keine langen Pausen;
ElevenLabs nur für Voice, SFX nur CC0/Freesound/Openverse.

| Shot | Cue |
|---|---|
| 02 | `flex-grunt` (−10) |
| 03 | `gate-rip` (−12) |
| 04 | `pullup-squeak` (−12) |
| 06 | `hair-flex-squeak` (−10) |
| 07 | `hair-swoosh` (−12) |
| 11 | `dumbbell-clank` (−10) |
| 12 | `hen-cluck` (−12) |
| 13 | `sneaky-cello` (−12) |
| 14 | `owl-hoot` (−12) |
| 15 | `scissor-snips` (−10) |
| 19 | `door-slam` (−12) |
| 20 | `heavenly-choir` (−10) |
| 21 | `cannon-splash` (−10) |
| 22 | `barber-flee` (+0,6 s, −12) |
| 23 | `bass-drop` (−6, +0,75 s) |

Auf Wunsch 2026-12-23 entfernt: 05 `wrong-buzzer`, 08 `clipper-buzz`,
09 `dramatic-sting`, 10 `cat-ask`, 16 `biceps-cry`, 17 `deflate-balloon`,
18 `crowd-laugh`.

## Lessons

- YouTube-Upload-Tool hing wieder am versteckten „Wird hochgeladen…"-Span
  (Progress 100 %, Dialog auf DETAILS); per CDP (`yt-act` / `yt-state`) manuell
  Weiter → Vorabprüfung → Sichtbarkeit → Veröffentlichen abgeschlossen, danach
  `release.json` + Post-Release ok.
- ElevenLabs-MCP war am 2026-12-22 mit Backend-Fehler `Query rejected by admin
  query settings` (Mongo 411) blockiert; am 2026-12-23 lief Voice wieder.

## Nächste Schritte

- Keine offenen Schritte für 010 — Release abgeschlossen (2026-12-23).
