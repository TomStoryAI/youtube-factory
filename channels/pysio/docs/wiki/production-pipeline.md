---
type: Decision Log
title: Pysio — Produktions-Pipeline (Entscheidungslog)
description: Chronologisches Entscheidungslog der Pysio-Produktion — Storyboard- und Pipeline-Entscheidungen (Stand 2026-12-18, V4).
tags: [pysio, produktion, pipeline, decision-log]
sources:
  - id: storyboard
    resource: repo:channels/pysio/episodes/001-gdzie-jest-moja-marchewka/storyboard.html
  - id: script
    resource: repo:channels/pysio/episodes/001-gdzie-jest-moja-marchewka/script.md
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-22T17:10:00Z"
status: draft
---

# Pysio — production pipeline (decision log)

## 2026-12-22 — Pictures come from Blender

The user decided to drop AI-drawn pictures and to try Blender for everything visible. Older entries below that mention
start frames or Seedance clips describe the previous plan. Voices are not affected.

- **First try, rejected the same day:** Pysio as a 3D model in a 3D bedroom, 30.5 s in one shot ("very creepy 3d snowman like
  paw patrol"). Files that still exist: `pysio_rig.py` (figure), `scene_bedroom.py` (acting; it also builds the bedroom set),
  `render.py` (`--build`, `--sheet`, `--at`, `--video`), `render_frames.py`, `rig_test.py`, `look_test.py`, `test_scene.py`.
- **Second try, approved:** Pysio as a flat ink-and-watercolour drawing on a still picture of the room
  ([how it works](blender-animation.md)).
- **Kitchen beat removed** from episode 001; the text is kept in `later/kueche.md` of the episode.

## 2026-12-18 (V4) — Motivation bridges for every room change

User asked whether every room change has a reason; two weak links fixed, no ElevenLabs calls, 0 €:

- **Beat 07 (playroom):** expanded PYSIO line explains the bathroom motive — PL „Aha! Łazienka!
  Wczoraj tam byłem... Może marchewka została w łazience?“ / DE „Aha! Das Badezimmer! Da war ich
  gestern... Vielleicht ist meine Karotte dort geblieben?“ (Beat 07 now 1:50–2:15, 25 s).
- **Beat 09 end (kitchen):** new PYSIO line motivates going back to the bedroom — PL „Czekaj... gdzie
  jeszcze nie szukałem? W moim łóżku!“ / DE „Moment... wo habe ich noch nicht gesucht? In meinem Bett!“
  (with a small bed/pillow thought bubble; Beat 09 now 2:40–3:01, 21 s).
- All following timings shifted (+2 s Beat 08, +3 s Beats 10–12): Beat 08 2:15–2:40, Beat 09 2:40–3:01,
  Beat 10 3:01–3:28, Beat 11 3:28–3:42, Beat 12 3:42–3:53. Total **12 beats, 3:53**.
- Optional extra line in Beat 06 was skipped: the existing line „Pod wozem strażackim? Nie ma!“ already
  explains why he lifts the fire engine. Spoken files V4, script v6, storyboard HTML V4.

## 2026-12-18 (V3) — Kitchen beat added

User: between Beat 08 (bathroom) and the pillow reveal, Pysio goes into the kitchen and looks in the
fridge, because in the bathroom he thinks carrots are normally in the fridge. No ElevenLabs calls, 0 €.

- **House EG:** Diele + Bad (West) + **Küche (Ost)**; 1. OG bedroom; DG playroom.
- **New Beat 08E (bathroom):** PYSIO „Czekaj... marchewki są zwykle w lodówce!“ / „Moment... Karotten
  sind normalerweise im Kühlschrank!“ + small fridge thought bubble.
- **New Beat 09 (kitchen, EG Ost, 2:38–2:58):** Pysio opens the cream-white retro fridge (red handle,
  visible mitten grip), looks inside (milk, butter, cheese, jam, berries — **no carrots**);
  NARRATOR „Pysio zagląda do lodówki... Ale marchewki tam nie ma.“ / „Pysio schaut in den Kühlschrank...
  Aber die Karotte ist nicht drin.“; PYSIO „W lodówce? Też nie ma!“ / „Im Kühlschrank? Auch nicht!“;
  closes fridge, goes upstairs to the bedroom.
- Old Beats 09–11 renumbered to **10 (pillow reveal, 2:58–3:25)**, **11 (nose on/goodbye, 3:25–3:39)**,
  **12 (exterior zoom-out, 3:39–3:50)**. Total **12 beats, 3:50**.
- No kitchen reference exists — start frame must be created and approved. Spoken files V3,
  script v5, storyboard HTML V3, tree-house/look/pysio bibles updated.

## 2026-12-18 (V2) — Story corrections by the user

Second story pass after user dictation feedback (storyboard rebuilt, no ElevenLabs calls, 0 €):

- **House is 3 floors:** EG = hallway (Diele) + bathroom; **1. OG = bedroom**; **attic (top floor) =
  playroom**. One spiral staircase connects all three; the bedroom image shows the stairs leading up.
- **Playroom prop:** no bobby car — a **red toy fire engine** stands on the rug; Pysio lifts it and the
  **green dino** is underneath. No siren / no "Tatü tata".
- **Never outside:** the tree exterior appears only in Beat 01 (slow zoom in) and Beat 11 (slow zoom
  out). The entire yard/outdoor fire-engine scene is removed; no yard exists.
- **Beat 04:** Pysio realises the carrot might be **upstairs in his playroom** (new PYSIO line
  „Może jest na górze? W moim pokoju zabaw!“ / „Vielleicht ist sie oben? In meinem Spielzimmer!“) and
  goes there first.
- **Beat 05:** Pysio climbs **up** from the bedroom to the playroom; camera looks toward the door / up
  the stairs — the bed/pillow/carrot is never in frame (old Spot-it #2 removed).
- **From scene 9:** drawing-corner scene and outdoor scene are removed from Episode 1; back in the
  bedroom Pysio says „Musi tu być... Przecież musi tu być! Gdzie jest moja marchewka?“ / „Die muss hier
  sein... die muss doch hier sein! Wo ist meine Karotte?“ before lifting the pillow and finding the
  carrot under it — same spot as in the sleeping scene (Beat 02).
- **New structure:** 11 beats, **3:27** planned, PL + DE for v1, EN kept in files. Storyboard:
  `episodes/001-gdzie-jest-moja-marchewka/storyboard.html`; script v4 in `script.md`; spoken files V2.
  Tree-house bible rewritten for 3 floors; Pysio prop sheet updated (fire engine instead of autko).
  Look-dev picture `11-firetruck-outside.jpg` kept as fire-engine design reference only; `08-drawing-corner.jpg`
  kept for the attic drawing nook (not visited in Ep. 1).

## 2026-12-18 — Clean ElevenLabs workspace + complete storyboard

- **Cleanup:** all old Remotion / puppet / South Park / motion-test work moved out of the repo to
  the sibling archive `archive/pysio-2026-12-18/` (nothing deleted;
  recoverable). The repo now contains only what the ElevenLabs workflow needs: script, spoken
  texts, character/look/voices/tree-house bibles, the 12 look-dev keyframes (raw refs),
  and the ElevenLabs reference/prototype files.
- **Assets moved into the episode tree:**
  - `episodes/001-gdzie-jest-moja-marchewka/work/art/lookdev/raw/` — 12 look-dev keyframes (keep!)
  - `.../work/references/` — `pysio-ref-1b.jpg` (= `pysio.jpg`), `bedroom-03-ref.jpg` (= `bedroom.jpg`),
    `seedance-frames.jpg`
  - `.../work/prototypes/` — `el-seedance25-beat03.mp4`, `el-kling4-beat03.mp4`
- **New bibles:** `content/bible/tree-house.md` (binding floor plan / room continuity) and updated
  `content/bible/pysio.md` (visual lock from the look-dev keyframes: 4 coal buttons, 6-dot coal mouth,
  carrot rules, hand/blanket rules).
- **Script v3:** slow, calm pacing, 12 beats → **3:59**, PL + DE for v1, planned timecodes and
  shot breakdown (one continuous action per clip). Full German storyboard with tree-house plan,
  reference images, exact PL/DE script and timings: `episodes/001-gdzie-jest-moja-marchewka/storyboard.html`.
- **No ElevenLabs generation, no spend** — storyboard/script await user approval first.

## 2026-12-17 — Seedance video generation is the direction

The Seedance 2.5 start-frame prototype (`out/el-seedance25-beat03.mp4`, archived) nailed the Pysio
look and the Beat 03 wake/pat beat. The user approved it ("exactly the art style I love") and decided:

- **Drop the old Remotion work**: layered puppet rig, motion test, South Park cut-out prototype.
  Don't build on them.
- **Script-first pipeline**: write the full episode script beforehand
  (Polish original + DE + EN, see `episodes/001-gdzie-jest-moja-marchewka/script.md` and `content/`),
  then hand everything to Seedance per beat, **including the voice/dialogue**, in the end.

## Seedance 2.5 learnings (from the Beat 03 prototype)

- **Start-frame-only image-to-video is the reliable mode.** Wire ONE reference image
  (`bedroom-03-ref.jpg` asset `xraEFaGBDtkPCc16OrII`, Pysio asleep in bed) as the start frame.
- **Do NOT feed the standing character ref (`pysio-ref-1b.jpg`) as an ingredient** alongside the
  bedroom. Kling 4.0 with both refs drifted after ~2 s: bed vanished, Pysio stood up, scarf appeared,
  carrot nose came back. Start-frame-only Seedance kept the room, the bed, no scarf, nose missing.
- Prompt style that worked: one continuous action, "keep the exact same room / camera / framing
  unchanged, no cuts", "maintain exact character appearance from the first frame", "he stays in the
  bed under the blanket the whole time", plus a concrete Negative list (no scene change, no
  standing up, no scarf, no morphing, no carrot appearing...).
- Seedance 2.5 cost is real: 5 s 720p listed ≈ $2.80 (charged ≈ $1.40), 1080p listed ≈ $6.27.
  Kling 4.0 5 s 1080p was ≈ $0.71 but drifted with two refs. Estimate before spending.
  (Seedance 2.5 supports 4–30 s clips, start/end frames, up to 10 image/video/audio refs, audio
  reference; see ElevenLabs model guide.)
- Output was 1280×720, 24 fps, with quiet generated audio; no spoken dialogue was requested in the
  prototype — voice is to be added in the end per user's plan.

## 2026-12-16 — First attempts (all given up)

- **Vector puppet in Remotion** (SVG figure, 30 fps): "terrible — not at all like the cuddly Gemini snowman".
- **Painted cut-outs from Gemini, moved in code:** "looks nice but has spasms, flying above bed". Cross-fades between the
  pictures made it smooth, but big changes of pose left ghost images. Room picture and pose sheets cost about 535 ElevenLabs
  credits, about $0.11.
- Look picks of the user from that day: Pysio `01-portrait-b`, tree `02-tree-exterior` (see `content/bible/look.md`).

## Existing ElevenLabs assets

- Workspace refs: `bedroom-03-ref.jpg` (`xraEFaGBDtkPCc16OrII`), `pysio-ref-1b.jpg` (`0VVcjsYWqVblbormnM0Q`)
- Prototype outputs: `episodes/001-gdzie-jest-moja-marchewka/work/prototypes/el-kling4-beat03.mp4`,
  `.../el-seedance25-beat03.mp4`
- Flows: Kling `VAr0MYAFl4EJuqYI7VPL`, Seedance `ISOJvu08sMuo9udXke3Y`
- Reference/prototype copies: `episodes/001-gdzie-jest-moja-marchewka/work/references/`
