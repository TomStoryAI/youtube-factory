# Handoff — Predigt 006 „Gain & Able" (Stand 2026-12-19, 15:10 UTC)

## Fertig & veröffentlicht

- **Ordner:** `episodes/006-gain-able/` — eigenständige Predigt, 21 Shots.
- **Skript V8:** `spoken.md` 160 Wörter, Hook „Geschichten aus der Fibel." → „Gain und Able."; Payoff „Der erste Mord. Er geschah beim Bankdrücken. Wegen Salat." → Engelchen/Paradym → Gainsmal → „Wheymen."
- **Bilder:** Alle 21 Rohshots 01a–21a gesichtet und gepickt (`work/shots/picked/01.png`–`21.png`). Refs `content/bible/gain/` (01-front, 02-double-biceps) und `content/bible/able/` (01-front). Abgelehnte Vorgänger in `work/shots/raw/rejected/`.
- **Voice:** ElevenLabs `eleven_v4`, Voice `2HmIg4yvRgcH2ZDgiwGz` (Elderbark), 1 Take, 89,92 s roh → `vo.mp3` 82,07 s (`episode:voice -- 006 --force --max-pause 0.5 --atempo 1.00`), 492 Credits. Quelldoku `work/audio/vo/SOURCES.md`.
- **Wortzeiten:** ElevenLabs Scribe v1 (`eleven_scribe_v1`) auf `vo.mp3` → `work/elevenlabs-words.json` (160 Wörter), `work/captions.json` (160 Wörter, 79 Seiten). Scribe hörte „Abel"/„Waymon" und teilte „Gainsmal" in zwei Wörter (gemergt); Captions nutzen den Skripttext „Able"/„Wheymen". „Wheymen." bei 81,30–81,80 s.
- **Timeline/Build:** letzter Shot auf 85,4 s gesetzt; `final.mp4` 85,4 s, 1080×1920, 30 fps, −14,2 LUFS, True Peak −1,3 dBFS, `npm run qa -- 006` → QA ok.
- **SFX (8 Cues, je einmal):** 01 `slap`, 05 `sizzle`, 06 `choir`, 12 `strain-groan` + `iron-clank`, 17 `thunder`, 21 `bass-drop` (−6 dB, 82,05 s). **`shimmer` auf Shot 14 entfernt** (menschliches Feedback 2026-12-19: „ok bei ca sekunde 40 is son nerviges ringring mach das noch weg son klingeln oder so."), Musik −16 dB.

## Veröffentlichung (2026-12-19)

| Plattform | Status | Link |
|---|---|---|
| YouTube | public, processed, oEmbed 200, KI-Kennzeichnung Ja | https://www.youtube.com/shorts/aiA_6kW2thQ |
| Instagram | Reel geteilt, KI-Label an | https://www.instagram.com/pumperpapst/reel/DhIeqn7ojDD/ |
| TikTok | veröffentlicht, KI-Kennzeichnung an, oEmbed 200 | https://www.tiktok.com/@pumperpapst/video/7721014340132064534 |

- **YouTube-Titel:** „Der erste Mord? Geschah beim Bankdrücken. Wegen Salat. | Predigt 006" (`work/upload.json`, `work/release.json`). Kategorie Comedy (23), Sprache de, Tags gesetzt. Vorabprüfungs-Dialog „Trotzdem veröffentlichen" manuell per Playwright bestätigt (gleiches Muster wie 005).
- **Hinweis:** npm hat `--dry-run` bei `npm run episode:instagram:web -- 006 --dry-run` und `npm run episode:tiktok -- 006 --dry-run` geschluckt → die echten Uploads liefen direkt los (Instagram und TikTok vor YouTube). Für echte Dry-Runs `node tools/instagram-upload/upload.mjs 006 --dry-run` bzw. `node tools/tiktok-upload/upload.mjs 006 --dry-run` nutzen.
- `comments:list` direkt nach Release: 0 offene Threads.

## Post-Release (automatisiert, Stand 2026-12-19)

- Neues Tool `tools/youtube-upload/post-release.mjs` (`npm run episode:postrelease -- <id>`) + `work/post-release.json`:
  Playlist **„Die Fibel"** (einzige Kanal-Playlist; „Pumper Papst – Predigten" existiert nicht) via Data API,
  Kommentar mit Link zur vorherigen Predigt 005 via Data API + Anpinnen in Studio („Aktionsmenü" → „Anpinnen"),
  Shorts-Cover `work/cover.jpg` (1080×1920, aus Shot 13) im Desktop-Studio (Videodetails → Thumbnail → „Datei hochladen").
- Ablauf in `.claude/skills/pumper-papst-factory/SKILL.md` (Stage 9) und `tools/youtube-upload/README.md` dokumentiert.
- Offen bis zur Freigabe der Schreibaktionen: `node tools/youtube-upload/post-release.mjs 006` ausführen (Dry-Run ok).
