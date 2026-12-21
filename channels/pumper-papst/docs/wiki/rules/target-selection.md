---
type: Comment Rule
title: Zielauswahl
description: Nur deutschsprachige Videos; Mix aus Gym/Bodybuilding und allgemeiner deutscher Comedy (Comedians), mit festem Gym-Anteil; Erfolg geposteter Kommentare laufend prüfen.
tags: [rule, targets, language, mix]
sources:
  - id: promo-config
    resource: repo:channels/pumper-papst/content/promo/config.json
  - id: promo-history
    resource: repo:channels/pumper-papst/content/promo/history.jsonl
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-16T08:22:00Z"
status: draft
---

# Zielauswahl

Vorgaben des Menschen für die Auswahl der Videos, unter denen kommentiert
wird (2026-12-16).

## Regeln

- **Nur deutschsprachige Videos.** Englischsprachige Ziele sind unerwünscht,
  auch wenn der Witz dort passen würde. Der Sucher (`promo:find`) liefert
  trotz `relevanceLanguage: de` englische Treffer — bei der Auswahl filtern.
- **Nicht nur Gym und Fitness.** Der Kanal ist allgemein Humor; Videos von
  deutschen Comedians, Stand-up-Acts und Comedy-Kanälen sind ausdrücklich
  willkommen. Die Suchqueries in `content/promo/config.json` decken beides ab.
- **Gym-Anteil bleibt.** In jeder Runde sollen auch Gym-/Bodybuilding-Videos
  dabei sein — aber nicht ausschließlich.
- **Erfolg messen.** Zu geposteten Kommentaren regelmäßig `npm run promo:stats`
  ausführen und Likes/Antworten in `content/promo/history.jsonl` festhalten;
  die Ergebnisse fließen in die Lessons der nächsten Runde ein.

Siehe auch: [Erst das Video, dann der Witz](/rules/erst-das-video.md)
