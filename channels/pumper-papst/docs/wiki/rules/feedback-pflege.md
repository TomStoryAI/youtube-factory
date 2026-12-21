---
type: Comment Rule
title: Feedback-Pflege
description: Alles Feedback zu den Promos — Urteile, Begründungen, Chat-Rückmeldungen und Meta-Vorgaben — wird im Wiki dokumentiert.
tags: [rule, process, feedback]
sources:
  - id: promo-history
    resource: repo:channels/pumper-papst/content/promo/history.jsonl
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-17T16:08:16Z"
status: draft
---

# Feedback-Pflege

Vorgabe des Menschen vom 2026-12-16: „merke dir alles feedback zu den promos
im wiki zu hinterlegen."

## Regeln

- **Jede Runde bekommt ein Decision Log** unter `docs/wiki/decisions/` mit
  allen Kandidaten, Urteilen und Ergebnissen.
- **Menschliches Feedback wird mit Originalwortlaut festgehalten** — auch
  wenn es im Chat statt in der Queue kommt (z. B. „passte nicht", „passen die
  witze nicht ganz so geil zu unseren skripten", „englischsprachige Videos
  sind schlecht"). Keine Begründungen erfinden.
- **Wiederkehrende Lessons** aus dem Feedback werden in den Regeln unter
  `rules/`, `voice/` oder `gags/` eingearbeitet und von dort auf das
  Decision Log verlinkt.
- **Meta-Vorgaben zum Prozess** (Zielauswahl, Sprache, Stats-Prüfung,
  Wiki-Pflege) gehören ebenfalls ins Wiki, nicht nur in den Chat.
- **Statistiken** (Likes/Replies geposteter Kommentare über `promo:stats`)
  fließen in die Decision Logs ein.
- **Kommentar-Antworten auf eigenen Videos:** Das Roh-Log
  `content/comments/history.jsonl` (Vorschlag, Endtext, `sent` / `edited` /
  `rejected`) wird nach denselben Regeln in Decision Logs
  `docs/wiki/decisions/<YYYY-MM-DD>-comments-<nn>.md` und Lessons in
  `voice/` / `rules/` verarbeitet.

## Bisherige Decision Logs

- [2026-12-15 — Batch 01](/decisions/2026-12-15-batch-01.md)
- [2026-12-16 — Batch 01](/decisions/2026-12-16-batch-01.md)
- [2026-12-16 — Batch 02](/decisions/2026-12-16-batch-02.md)
