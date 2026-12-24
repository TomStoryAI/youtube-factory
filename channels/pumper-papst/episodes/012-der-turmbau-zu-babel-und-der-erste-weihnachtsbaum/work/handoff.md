# Handoff — Predigt 012 „Der Turmbau zu Babel und der erste Weihnachtsbaum" (Stand 2026-12-24)

## Status

- **G1–G4 erledigt:** Script V3 (Hook „Der erste Weihnachtsbaum der Welt war
  neunhundertneunundneunzig Meter hoch. Und einundzwanzig Zentimeter.", kein
  Nimrod/Bär), 25 Shots, Voice, Captions, Timeline, Build, QA ok.
- **Final:** `episodes/012-der-turmbau-zu-babel-und-der-erste-weihnachtsbaum/final.mp4`
  — 1080×1920, 30 fps, 72,0 s, 168,8 MB, QA ok (`qa -- 012`).
- **G5 (YouTube): geplant für 26.12.2026 13:00 (Europe/Berlin)** —
  https://www.youtube.com/shorts/L-ZynMTdwJE — Studio-Zeile „Geplant ·
  26.12.2026"; API `publishAt: 2026-12-26T12:00:00Z`, `privacyStatus: private`,
  `uploadStatus: processed`, `processingStatus: succeeded`.
  - Die erste V2-Planung (Nimrod-Hook, `sCsRnU05z5g`, 80,0 s) wurde per
    `videos.delete` entfernt.
- **Offen:**
  - Instagram/TikTok: nicht planbar — am 26.12. posten (`upload.md` hat beide
    Captions; Tools verweigern Doppel-Uploads).
  - Post-Release nach dem 26.12. 13:00: `npm run episode:postrelease -- 012`
    (Playlist „Die Fibel", angepinnter Kommentar zu Predigt 011, Cover Shot 01;
    `work/post-release.json` + `work/cover.jpg` liegen bereit).

## Skript (V3)

- 29 Sprechzeilen, 113 Wörter; 25 Shots; Ende 72,0 s.
- Höhepunkte: „Er stemmte Bären." ist raus; neu: „Der erste Weihnachtsbaum der
  Welt war 999 Meter hoch. Und 21 Zentimeter." → Turm als Weihnachtsbaum (Stern,
  Geschenke, 600.000 Eisenkugeln à 8 kg, 2 Mio. Lichter, 40-kg-Ziegel) →
  „Noch eine Wiederholung!" → Gott: „Ego-Lifting." → Sprachverwirrung Push /
  Pull / Legs / Cardio → „Seither gibt es Push-Pull-Legs." → „Der erste
  Weihnachtsbaum der Welt." → „Merke: Nie Ego-Lifting." → Wheymen.
- „Halb fertig." wurde auf Wunsch des Menschen gestrichen.

## Referenzen / Bilder

- Keine neuen Charakter-Referenzen (Plan-`refs` leer). Die Nimrod-Referenzen aus
  V2 wurden entfernt.
- Shots `work/shots/picked/01.png`–`25.png`; neu generiert (Gemini, Port 9224):
  Shot 01 (Weihnachtsbaum-Turm) und Shot 24 (Bauleiter mit erhobenem
  Zeigefinger vor geschmücktem Baum); die übrigen 23 Shots aus V2
  wiederverwendet und neu durchnummeriert. Cover: Shot 01 → `work/cover.jpg`
  (1080×1920, 437 kB).

## Voice / Captions

- Elderbark `2HmIg4yvRgcH2ZDgiwGz`, `eleven_v4`, 2 Takes (407 Credits je Take):
  Take 1 `TRdeftbgeHydkiORdNtv` (68,08 s roh) verwendet, Take 2
  `QvPzLpWwGNKaq7x9z9WN` (70,08 s) nicht verwendet.
- Normalisiert: `episode:voice -- 012 --force --max-pause 0.5 --atempo 1.00` →
  68,00 s. Wortzeiten `work/elevenlabs-words.json` (113 Wörter), Captions
  `work/captions.json` (72 Seiten), Timeline `work/episode.json` (25 Shots,
  72 s, `organ.mp3`, `musicGainDb` −40).

## Sounddesign

24 frische CC0-Cues + `bass-drop` (jede Datei einmal, Shot 01 ohne
Anfangssound; Quellen `work/audio/sfx/SOURCES.md`):

| Shot | Cue |
|---|---|
| 02 | `tape-swish` |
| 03 | `crowd-awed` |
| 04 | `stone-hammer` |
| 05 | `star-chime` |
| 06 | `gift-rustle` |
| 07 | `bauble-clink` |
| 08 | `iron-heave` |
| 09 | `lights-twinkle` |
| 10 | `crowd-arrive` |
| 11 | `brick-strain` |
| 12 | `crowd-chant` |
| 13 | `crowd-roar` |
| 14 | `god-rumble` |
| 15 | `confusion-whoosh` |
| 16 | `shout-push` |
| 17 | `shout-pull` |
| 18 | `squat-strain` |
| 19 | `shock-sting` |
| 20 | `babble-chaos` |
| 21 | `depart-steps` |
| 22 | `ppl-fanfare` |
| 23 | `reveal-boom` |
| 24 | `wise-chime` |
| 25 | `bass-drop` (+0,75 s, −6 dB) |

## Lessons

- **Hook-Feedback:** Ein Nebencharakter (Nimrod) als Hook trägt nicht, wenn er
  mit der restlichen Geschichte nichts zu tun hat; der Hook muss die Prämisse
  selbst sein („Der erste Weihnachtsbaum der Welt war 999 Meter hoch.").
- **Plan-Limit:** `pipeline.config.ts` erlaubt max. 26 Shots; V3 hat 25.
- **YouTube-Planung:** Der Hinweis „Die Vorabprüfung deiner Inhalte läuft noch"
  (OK) wird jetzt von `dismissPrecheckNotice` weggeklickt; nach dem Klick
  zeigt Studio kurz „Ausstehend", bis die Verarbeitung fertig ist (dann
  „Geplant" in der Liste, API `publishAt` gesetzt).
- **Ersetzen einer geplanten Premiere:** neue Version mit `--force` hochladen,
  Studio-Zeile/API prüfen, dann die alte Video-ID per Data API
  `videos.delete` (Scope `youtube.force-ssl`) entfernen und mit
  `videos.list` prüfen, dass sie weg ist.
- **Gemini:** eigener Port 9224 + Release-Profil, wenn 9222 von einer anderen
  Session belegt ist; `gemini.mjs gen`-Limit-Regex liest die Sidebar
  (Fehlalarm) → `shotgen.mjs` nutzen.
