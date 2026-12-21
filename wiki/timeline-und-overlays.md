---
type: Workflow Rule
title: Timeline, Overlays und episode.json
description: Wie work/episode.json, Endcard-Overlays, targetDuration und SFX-Patches zusammenspielen — was episode:timeline --force überschreibt und was nur manuell in episode.json steht.
tags: [factory, timeline, overlays, episode-json]
sources:
  - id: timeline-code
    resource: repo:channels/pumper-papst/src/episodes/timeline.ts
  - id: plan-schema
    resource: repo:channels/pumper-papst/src/episodes/plan.ts
  - id: episode-timeline-cli
    resource: repo:channels/pumper-papst/src/cli/episode-timeline.ts
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-17T17:10:00Z"
status: draft
---

# Timeline, Overlays und episode.json

`episodes/<id>-<slug>/work/episode.json` ist das Render-Manifest (Shots mit
Start/Ende, Bild, Motion, SFX, Overlays, VO, Musik, Captions). Es wird von
`npm run episode:timeline -- <id> [--force]` aus `plan.json` + `captions.json`
gebaut und von `episode:build` gelesen.

## Gelernte Fakten

- **Overlays stehen nur in `episode.json`**, nicht im Plan:
  `shot.overlays: [{ text: "TEIL 2: BROSES\nTEIL 3 FOLGT", start, end, style: "cta" }]`.
  `npm run episode:timeline -- <id> --force` überschreibt `episode.json` und
  löscht sie — danach manuell wieder eintragen. (In Predigt 003/004 so
  gemacht: Endcard auf dem letzten Shot.)
- **`plan.targetDuration` muss laut Schema 55–180 s sein** (`plan.ts`). Ein
  kürzeres Final (z. B. nach Feedback: Endcard von 4,8 s auf ~3,3 s kürzen)
  wird in `work/episode.json` gesetzt: `end` des letzten Shots und
  `overlays[].end` verkürzen, `plan.targetDuration` auf 55 lassen;
  `episode:check` prüft nur den Plan und bleibt grün.
- **Reine SFX-/Gain-Änderungen** (Cue tauschen, `gainDb` ändern) lassen sich
  in `plan.json` und `episode.json` patchen, ohne die Timeline neu zu bauen:
  in `episode.json` ist `at` absolut (Shot-Start + Offset), `file` ist
  `public/<sfxDir>/<cue>.mp3`, `gainDb` der Verstärkungswert. Danach
  `npm run episode:build -- <id> --force` + `npm run qa -- <id>`.
- **Voice-/Text-Änderungen:** `elevenlabs-words.json` anpassen →
  `node tools/captions-from-elevenlabs.mjs <id>` → `episode:timeline -- <id> --force`
  → Overlay/Ende wieder manuell setzen → `episode:build -- <id> --force` → QA.
- **Film endet am `end` des letzten Shots**; die Mix-Dauer folgt diesem Wert.
- `episode:voice --force` normalisiert `raw.mp3` → `vo.mp3` neu (schneidet
  führende Stille und kürzt Pausen auf `--max-pause`); manuelle Änderungen an
  `vo.mp3` gehen dabei verloren.
