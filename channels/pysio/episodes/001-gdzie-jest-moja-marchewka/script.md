# Pysio — Episode 001: Gdzie jest moja marchewka?

**Production script — V7 (playroom, bathroom, back to bed; no kitchen) — 2026-12-22**
**Titles:** PL *Gdzie jest moja marchewka?* · DE *Wo ist meine Möhre?* · EN *Where Is My Carrot?*
**Format:** 1920×1080 (16:9) · ca. **3 min** · 11 beats · **PL + DE for v1** (EN text kept for later)
**Voices:** PYSIO (bright, curious, playful) and NARRATOR (a warm, funny grandma)
**Look:** built in Blender — see `content/bible/look.md`, `pysio.md`, `tree-house.md`
**Storyboard:** `storyboard.html` (German, with 3-level floor plans, reference images, exact timings)
**On screen:** no text inside the picture except the hand-lettered title card. Subtitles are separate tracks.

---

## How to read this script

- **House (3 floors):** EG = hallway (Diele) + **bathroom (west)** (+ kitchen, not in this episode) · **1. OG = bedroom** ·
  **Dachgeschoss (top) = playroom**. One spiral staircase connects all three floors. Pysio **never goes
  outside**; the tree exterior appears only in Beat 01 (slow zoom in) and Beat 12 (slow zoom out). No yard,
  no outdoor fire engine.
- **Playroom:** no bobby car — a **red toy fire engine** sits on the rug; Pysio lifts it and the green dino
  is underneath.
- Every **beat** is one calm story unit. Inside a beat, **shots** are short clips of 4–9 s with **one
  continuous action** each. Times are **planned timecodes**, refined against the real PL / DE voice
  recordings before video generation.
- **PYSIO** speaks directly to the viewer. **NARRATOR** carries the story and names the rooms. Pysio moves
  his mouth only on PYSIO lines.
- **The carrot:** peeks from under the pillow in Beat 02 (sleeping scene). It is **not visible anywhere
  in Beats 03–09** (in particular NOT in Beat 05 when he leaves the bedroom). In Beat 10 he says it must
  be here, lifts the pillow and finds it under the pillow — just as in Beat 02.
- **Hands never appear out of nowhere.** Every hand contact shows the mitten gripping the object first,
  then the object moving with it.
- Nothing is loud, fast, flashing or scary. No villains, no peril; no siren.

---

## Scenes

The text, shots and times of every scene are in its own folder.

| Scene | Beats | Planned |
|---|---|---|
| [00-weihnachtsbaum](scenes/00-weihnachtsbaum/script.md) — Der Weihnachtsbaum | 01 | 0:00–0:14 |
| [01-schlafzimmer](scenes/01-schlafzimmer/script.md) — Im Schlafzimmer | 02, 03, 04, 05 | 0:14–1:28 |
| [02-spielzimmer](scenes/02-spielzimmer/script.md) — Im Spielzimmer | 06, 07 | 1:28–2:15 |
| [03-badezimmer](scenes/03-badezimmer/script.md) — Im Badezimmer | 08 | 2:15–2:40 |
| [04-karotte-gefunden](scenes/04-karotte-gefunden/script.md) — Die Möhre ist da | 10 | after the bathroom |
| [05-abspann](scenes/05-abspann/script.md) — Abspann, aus dem Fenster hinaus | 12 | last 12 s |

The planned times are from version V6; what counts is `scene.py`. **Spoken lines: only the tables count** (rewritten with the user on
2026-12-29 and 2026-12-30: the snowman is called Tuli and talks to the children, the narrator is a grandma who teases him and asks the children for help; German says Möhre, never Karotte). Lines quoted inside older shot descriptions are history. Beat 09 (kitchen) is out: [`later/kueche.md`](later/kueche.md).

---

## Production notes

- **Runtime:** about 3 minutes (11 beats). Every beat tolerates ±1–2 s; timing is locked against the
  real PL / DE voice recordings before clips are generated.
- **Language versions for v1:** Polish and German only. Polish is the original master; German is written
  to the same beats. English lines are kept in the files for a later version.
- **Subtitles:** PL video with PL subtitles, DE video with DE subtitles (additional cross-language tracks
  optional later).
- **Pysio's lip sync:** Pysio moves his mouth only on PYSIO lines; NARRATOR lines never move his mouth.
- **Refrain rhythm:** „Marchewko, gdzie jesteś?" / „Möhre, wo bist du?" — identical intonation and pause
  in Beats 06 and 08.
- **Möhre:** visible only in Beat 02 (tip under pillow) and Beat 10 (revealed on the sheet); on the nose
  again in Beat 12, behind the window. **No carrot visible in Beat 05.**
- **Motivation bridges:** Beat 07: Pysio remembers he was in the bathroom yesterday — maybe the carrot
  stayed there. Beat 08 end: he realises he hasn't looked in his bed yet, which motivates Beat 10.
- **Exterior:** tree only in Beat 01 (zoom in) and Beat 12 (zoom out). Pysio never goes outside. No yard,
  no outdoor fire engine, no siren.
- **No ElevenLabs generation / no spend** until the storyboard HTML and script are approved.
