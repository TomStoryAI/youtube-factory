---
type: Research
title: "Opus 5.6: Effort messen"
description: Neun Läufe derselben Aufgabe auf low, medium und max; Ergebnis, Methode und zwei Messfallen.
tags: [deepbuildlab, evidence, opus, effort]
sources:
  - id: runs
    resource: repo:channels/deepbuildlab/episodes/001-stop-running-opus-56-on-max/work/evidence/effort-runs.json
  - id: guide
    resource: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T12:52:37Z"
status: draft
---

# Opus 5.6: Effort messen

Eine kleine Tower-Defense-Aufgabe mit eingebauten Fehlern, drei Läufe pro Stufe:

| Effort | Zeit (Median) | Kosten (Median) | Output-Tokens | Versteckte Checks |
|---|---|---|---|---|
| low | 71 s | $0.39 | 8,901 | 11/11, 11/11, 11/11 |
| medium | 71 s | $0.41 | 9,001 | 11/11, 11/11, 11/11 |
| max | 8:19 min | $1.97 | 62,664 | 11/11, 11/11, 11/11 |

Max brauchte 7-mal so lange wie medium und kostete 4,8-mal so viel, ohne besseres Ergebnis. Das gilt
für diese kleine Aufgabe, nicht für jede.

## Messfallen

- **Vererbte Umgebung:** `CLAUDE_CODE_EFFORT_LEVEL` und die Modell-Aliase dieser Sessions gehen
  an Kindprozesse über. Vor dem Messen entfernen und das Modell mit voller ID angeben.
- **Kostendeckel:** `--max-budget-usd` bricht den Lauf mittendrin ab. Das sieht aus wie ein
  schlechtes Ergebnis (3 von 11). Läufe mit `is_error: true` verwerfen und wiederholen.
