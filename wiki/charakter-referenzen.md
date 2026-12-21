---
type: Workflow Rule
title: Charakter-Referenzen für kurze Geschichten
description: Für kurze Einzelgeschichten (wie Gain & Able) reichen maximal 2 Referenzbilder pro Charakter — kein 8-Posen-Bogen.
tags: [factory, referenzen, chars, chars-referenzen]
sources:
  - id: human-2026-12-18
    resource: chat:2026-12-18
  - id: plan-006
    resource: repo:channels/pumper-papst/episodes/006-gain-able/work/plan.json
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-18T11:50:00Z"
status: draft
---

# Charakter-Referenzen für kurze Geschichten

Menschliches Feedback vom 2026-12-18 (Originalwortlaut):

> „stop wir brauchen hier nich viele referenzen. lass uns unterschiedlich handeln.
> wenn es kurze geschichten sind wie gain und able reichen MAXIMAL 2
> referenzbilder pro char!!!"

## Regeln

- **Kurze Einzelgeschichte (standalone, ~60–100 s, Figur tritt einmal auf):**
  **maximal 2 Referenzbilder pro Charakter** — `01-front.png` und
  `02-double-biceps.png`. Kein 8-Posen-Bogen, keine weiteren Posen generieren
  oder hochladen. `plan.refs.<char>` enthält genau diese 2 Dateien.
- **Wiederkehrende Serien-Figuren / Arcs** (z. B. Broses über mehrere
  Episoden): weiterhin bis zu 8 Posen (`content/bible/<char>/01-front.png` …
  `08-hero.png`), weil sie über viele Shots und Episoden konsistent bleiben
  müssen.
- **Erst das Frontporträt**, vom Menschen freigeben lassen; nur wenn ein
  zweites Bild gebraucht wird, `02-double-biceps.png` mit `01-front.png` als
  Referenz erzeugen.
- **Shot-Generierung:** `SHOT_REFS_MAX=1` (nur Front) ist Standard; wo das
  zweite Referenzbild hilft, `SHOT_REFS_MAX=2`. Bei zwei Charakteren im Bild
  nicht die vollen Sätze hochladen, sondern die Fronts (plus höchstens eine
  Pose pro Figur).
- Felder in `content/bible/<char>/character-sheet-prompts.md` können als
  Vorrat bleiben; für kurze Geschichten werden nur die ersten beiden Posen
  erzeugt.

## Beispiel Predigt 006 — Gain & Able

- `gain`: `content/bible/gain/01-front.png`, `content/bible/gain/02-double-biceps.png`
- `able`: `content/bible/able/01-front.png`, `content/bible/able/02-double-biceps.png`

Siehe auch [Gemini-Bilder über Nano Banana (CDP)](/gemini-bilder.md).
