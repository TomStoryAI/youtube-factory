# Handoff — Predigt 008 „Bresus — Die wahre Weihnachtsgeschichte" (Stand 2026-12-20)

## Status

- **G1–G4 erledigt:** Skript V2, Charakter-Referenzen, 17 Shots, Voice, Captions, Timeline, Build, QA ok.
- **Final:** `episodes/008-bresus-die-wahre-weihnachtsgeschichte/final.mp4`
  — 1080×1920, 30 fps, 91,0 s, 113,9 MB, QA ok (−14 LUFS). Am 2026-12-21 ohne
  Anfangssound neu gebaut (Feedback: „nimm den anfangs sound RAUS aus dem
  finalen video." — `choir` bei Shot 01 entfernt).
- **G5-Upload:** offen (menschlicher Trigger „go"/„release" nötig). `upload.md` und
  `work/upload.json` sind befüllt (2026-12-21, Hashtags/Tags ohne religiöse
  Begriffe laut `channels/pumper-papst/docs/wiki/rules/hashtags-und-tags.md`); danach Multi-Plattform-Release.

## Skript (V2)

- Hook: „Die wahre Weihnachtsgeschichte war anders." — erster Bildtext identisch.
- 39 Zeilen, 139 Wörter; 17 Shots; Ende 91,0 s (Endcard ~3,7 s nach „Wheymen.").
- Kein Rind, kein „Und siehe:" (siehe `wiki/skript-wiederholungen.md`).
- Gaben der Pumperkönige: Erbsen, Wheyrauch, Magerquark.

## Referenzen / Bilder

- `content/bible/maria/01-front.png`, `josef/01-front.png`, `gabriel/01-front.png`,
  `bresus/01-front.png`, `pumperkoenige/01-front.png` (1512×2688).
- 17 Rohbilder `work/shots/raw/01a.png`–`17a.png` (alle 01a), gepickt nach
  `work/shots/picked/01.png`–`17.png`.
- Kontaktbogen `work/shots/contact.html` (im Browser geöffnet).

## Voice / Captions

- Elderbark `2HmIg4yvRgcH2ZDgiwGz`, `eleven_v4`, 1 Take (`PM98sZ7btr2zjz8WoHSC`,
  87,44 s roh, 445 Credits, flow `H55VQCN4JLErjY6Ledo8`, session `T4fdR9XX4Jsvxt1QCXRz`).
- Normalisiert: `episode:voice -- 008 --force --max-pause 0.5 --atempo 1.00` → 87,34 s
  (0,104 s führende Stille entfernt). Doku `work/audio/vo/SOURCES.md`.
- Wortzeiten: `work/elevenlabs-words.json` (139 Wörter, Shift −0,104 s, „Wheymen."
  86,62–87,33 s). Captions: `work/captions.json` (139 Wörter, 87 Seiten).
- Timeline: `work/episode.json` (17 Shots, targetDuration 91).

## Sounddesign (13 Dateien, je einmal; Quellen `work/audio/sfx/SOURCES.md`)

Shot 01 hat seit 2026-12-21 keinen SFX mehr (`choir` entfernt); erster Cue ist
`boxing-bell` auf Shot 02 (3,55 s).

| Shot | Cue(s) |
|---|---|
| 02 | `boxing-bell` (−12) — „letzter Pass" |
| 03 | `strain-groan` (−10) |
| 06 | `thunder` (−12) |
| 07 | `iron-clank` (−14) — Tischler |
| 08 | `footsteps` (−12) |
| 10 | `slap` (−8) |
| 11 | `grunt` (−10) + `shofar` (−10, +4,1 s) |
| 12 | `squeaky-toy` (−12) |
| 14 | `fire-whoosh` (−14) |
| 15 | `sniff` (−12, +2,8 s) — Wheyrauch |
| 17 | `sleigh-bells` (−10) + `bass-drop` (−6, +2,8 s) |

Openverse blieb am 2026-12-20 nach dem ersten Treffer (`sleigh-bells`) auf HTTP 429;
übrige kreative Cues daher aus vorhandenen CC0-Dateien früherer Predigten übernommen.

## Nächste Schritte

1. G4-Review: neues `final.mp4` (ohne Anfangssound) ansehen; bei Änderungen gezielt
   `episode:build -- 008 --force`, danach `npm run qa -- 008`.
2. G5-Vorbereitung: Dry-Runs `node tools/instagram-upload/upload.mjs 008 --dry-run`
   und `node tools/tiktok-upload/upload.mjs 008 --dry-run` zeigen, dann auf „go"
   YouTube → Instagram → TikTok.
