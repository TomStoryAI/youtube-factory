---
type: Comment Rule
title: Keine Wiederholungen
description: Kein Kommentar-Text wird zweimal gepostet; keine Fast-Kopien früherer Kommentare und keine Massen-Wiederholung desselben Gags.
tags: [rule, repetition]
sources:
  - id: promo-playbook
    resource: repo:channels/pumper-papst/content/channel/promo-gratis.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-15T09:50:00Z"
status: draft
---

# Keine Wiederholungen

Ein Witz zündet beim ersten Mal. Unter jedem zweiten Video derselbe Spruch
wirkt wie ein Bot.

## Regeln

- Kein Text aus `content/promo/history.jsonl` erneut verwenden — auch nicht
  leicht umformuliert (Wortüberlappung ab etwa 70 % gilt als Duplikat).
- Denselben Running Gag nicht unter mehreren Videos derselben Woche
  wiederholen; lieber verschiedene Muster (Dekret, Auslegung, Zustimmung).
- Jeder Kommentar bezieht sich auf das konkrete Video, unter dem er steht.
- Der Guard von `promo:post` blockt Duplikate und Fast-Duplikate; das Wiki
  soll es gar nicht erst so weit kommen lassen.
