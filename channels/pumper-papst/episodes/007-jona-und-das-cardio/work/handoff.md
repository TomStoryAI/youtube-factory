# Handoff — Predigt 007 „Jona und das Cardio" (Stand 2026-12-19, 15:25 UTC)

## Warum diese Predigt (Kurzfassung)

Analyse aller fünf veröffentlichten Predigten über alle Plattformen
(`collectDashboard`, 2026-12-19 12:20 UTC) → `channels/pumper-papst/docs/wiki/factory/growth-007.md`:

- **001 ist der einzige Ausreißer** (YouTube 181 Views, Instagram 1058 Views /
  33 Shares) und beginnt als einzige mit einem direkten Gottesbefehl:
  „Gott sprach zu Noah: ‚Noah. Pump mir eine Arche.'" (58 s).
- **004/005** (Bericht-Hooks, 51,5/85,4 s) fallen auf 0 Instagram-Shares und
  2,4 % / 3,5 % TikTok-Like-Rate; TikTok bleibt für alle fünf bei 231–256
  Views (Seed-Pool, keine Expansion).
- **Kurs:** eigenständige Mikro-Predigt, bekannte Geschichte (Jona und der
  Wal), direkter Gottesbefehl als Hook in 5 Wörtern, kürzeste Predigt des
  Kanals (44,0 s statt 85–100 s), eine teilbare Pointe, kein „Teil X von Y".

## Fertig (Review-Stand G4 — final.mp4 gebaut, QA ok)

- **Ordner:** `episodes/007-jona-und-das-cardio/`
- **Hook:** „Gott sprach zu Jona: ‚Jona. Cardio.'" — Bildtext identisch:
  `GOTT SPRACH: „JONA. CARDIO."` Erster Sound `wheel-squeak` + `thunder`.
- **Sprechtext:** 20 Zeilen, 80 Wörter (`spoken.md`). Menschliches Feedback
  2026-12-19: „01 — Hook: Gott sprach zu Jona — Cardio hier müsste am anfang
  direkt ein großes hölzernes hamsterrad erscheinen" (Shot 01 neu generiert:
  Riesen-Hamsterrad; alte Fassung `rejected/01a-v1-laufband.png`) und „Aber
  nicht zum Cardio. Er lief vor seinem Workout weg. / Und Jona lief nie
  wieder weg von Cardio Workouts." (Shots 03 und 14; „Ansonten perfekt.").
  Danach: „ok sieht gut aus jetzt noch ein paar frische witzige sounds und ab
  gehts."
- **Script:** 15 Shots, Pointe „Auf der Stelle. Das ist Cardio." → „Und siehe:
  Jona hatte Beine." → „Und Jona lief nie wieder weg von Cardio Workouts." →
  „Wheymen."
- **Plan:** `work/plan.json`, `npm run episode:check -- 007` → `plan ok: 007 (15 shots)`.
  `targetDuration: 55`, `imageOptions: 1`, `musicGainDb: -16`,
  Musik `epic-orchestra.mp3`.
- **SFX im Plan (frisch 2026-12-19, je Datei einmal):** 01 `wheel-squeak` (−8)
  + `thunder` (−12), 02 `gravel-steps` (−12), 05 `whale-moan` (−8), 06 `gulp`
  (−8), 07 `belly-gurgle` (−14), 08 `crickets` (−11), 10 `run-wet` (−11),
  11 `grunt` (−10), 12 `splash` (−10) + `slap` (−8), 13 `choir` (−10),
  15 `bass-drop` (−6, in `episode.json` auf 41,05 s nach „Wheymen." gesetzt).
  Neue CC0-Cues: `wheel-squeak`, `whale-moan`, `gulp`, `belly-gurgle`,
  `crickets`, `splash`, `run-wet`; Quellen in `work/audio/sfx/SOURCES.md`.
  `flood` und `shimmer` nicht verwendet.
- **Referenzen (2 pro Figur):** `content/bible/jona/01-front.png`,
  `02-double-biceps.png`; Prompts in `content/bible/jona/character-sheet-prompts.md`.
  Der Wal ist style-locked (keine Referenz).
- **Bilder:** 15/15 Rohbilder in `work/shots/raw/` (1512×2688), jedes visuell
  geprüft; 15 neu generiert für deutlich betontere Beine (erste Fassung in
  `work/shots/raw/rejected/15a-v1.png`). **Alle 15 gepickt** nach
  `work/shots/picked/01.png`–`15.png`; `work/shots/picked.html` gebaut.
- **Kontaktbogen:** `work/shots/contact.html` (15 Shots, 15 Optionen; im
  Browser geöffnet).
- **Voice (G3):** Elderbark `2HmIg4yvRgcH2ZDgiwGz`, `eleven_v4`, **1 Take**
  (`fAf1Ur1k7DJtu5LYSbvn`, 40,88 s roh, 223 Credits) → `raw.mp3`;
  `episode:voice -- 007 --force --max-pause 0.5 --atempo 1.00` → `vo.mp3`
  40,84 s (nur 0,045 s führende Stille entfernt). Quelldoku
  `work/audio/vo/SOURCES.md`.
- **Wortzeiten/Captions:** `work/elevenlabs-words.json` (80 Wörter, native
  Wortzeiten aus der Generierung, um 0,045 s verschoben); daraus
  `captions-from-elevenlabs.mjs 007` → `work/captions.json` (80 Wörter,
  40 Seiten). „Wheymen." bei 40,03–40,83 s.
- **Timeline/Build/QA:** `work/episode.json` (15 Shots); letzter Shot manuell
  auf **44,0 s** gesetzt (Endcard ~3,2 s nach „Wheymen."), `bass-drop` auf
  41,05 s. `npm run episode:build -- 007` → `final.mp4`; `npm run qa -- 007`
  → `QA ok` (1080×1920, 30 fps, 44,0 s, −14 LUFS).
- **Hook-Brief:** `work/hook.md`.
- **Upload-Sheet:** `upload.md` (Titel, Beschreibung, IG/TikTok-Captions,
  Cover, Pinned Comment, Checkliste). `work/upload.json`, `work/post-release.json`
  und `work/cover.jpg` (Shot 01, 1080×1920) angelegt.
- **Release 2026-12-20 (G5 „ok es wird zeit release jona"):** eigene
  Chrome-Instanz dieser Session (Port 9223, Profil `%TEMP%\pumper-release-profile`,
  Kanal Pumper Papst) statt geteiltem 9222.
  - YouTube: https://www.youtube.com/shorts/63X-kmDJxes — oEmbed 200, API
    `public`/`processed` (Landete zuerst als „Entwurf"; über „Entwurf
    bearbeiten" → Sichtbarkeit → Öffentlich → Veröffentlichen fertiggestellt).
    Post-Release 4/4: Playlist „Die Fibel", angepinnter Kommentar, Cover.
  - Instagram: https://www.instagram.com/pumperpapst/reel/DhLSSh7o7rv/
  - TikTok: https://www.tiktok.com/@pumperpapst/video/7721397399364619542
  - `comments:list` danach: 0 offene Threads.
- **Erfolgs-Messplan:** `work/success.md` + `work/success.json`; Prüfung mit
  `npm run episode:success -- 007` (Logik in `src/stats/success.ts`, 5 Tests).
- **Wiki:** `channels/pumper-papst/docs/wiki/factory/growth-007.md` (Analyse + Kurs), Einträge in
  `wiki/index.md`, `wiki/lessons.md`,
  `channels/pumper-papst/docs/wiki/index.md`, `channels/pumper-papst/docs/wiki/log.md`.

## Nächste Schritte

1. Nach 72 h (ab 2026-12-20 ~14:07 UTC): `npm run episode:success -- 007` →
   PASS/FAIL pro Ziel; Ursachenregel in `work/success.md` anwenden.
2. Offene Kommentare auf eigenen Videos prüfen: `npm run comments:list`.

## Vorab festgelegte Erfolgsziele (72 h, alle sechs müssen PASS sein)

- TikTok: Views > 400 und Like-Rate ≥ 6,0 %
- Instagram: Views ≥ 260 und Shares ≥ 10
- YouTube: Views ≥ 100 und Likes ≥ 5
- Qualitativ (von Hand): ≥ 1 organischer Kommentar mit Bezug auf Cardio/Beine
  oder Vorschlag für Predigt 008.

Baseline 004/005: TikTok 254–256 Views / 2,4–3,5 % Likes; Instagram 124–131
Views / 0 Shares; YouTube 12–15 Views (Stand 2026-12-19).
