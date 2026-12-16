---
type: Workflow Rule
title: Factory-Lessons pflegen
description: Jede Release-Runde und jedes menschliche Feedback zur Factory wird im Wiki festgehalten, damit Skill und Werkzeuge von Episode zu Episode besser werden.
tags: [factory, process, feedback]
sources:
  - id: factory-skill
    resource: repo:.claude/skills/pumper-papst-factory/SKILL.md
  - id: feedback-rule
    resource: repo:docs/wiki/rules/feedback-pflege.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-16T15:32:09Z"
status: draft
---

# Factory-Lessons pflegen

Der Mensch erwartet, dass die Factory von Mal zu Mal besser wird und der Agent
seine Bedürfnisse besser versteht. Dafür wird Gelerntes zentral im Wiki
festgehalten — nicht nur im Chat.

## Regeln

- **Nach jeder Release-Runde** und nach jedem menschlichen Feedback zur
  Produktion: Lessons unter `docs/wiki/factory/` anlegen oder patchen,
  `docs/wiki/log.md` ergänzen und den Skill (`.claude/skills/pumper-papst-factory/SKILL.md`)
  synchron halten.
- **Menschliches Feedback im Originalwortlaut** festhalten (z. B. „when i say
  go for upload i want links for alle 3 sources"); keine Begründungen
  erfinden.
- **Neue Konzepte starten als `draft`** mit `generated.by` und
  `generated.at` (RFC 3339 UTC); `verified`/`stable` nur nach ausdrücklichem
  menschlichem „ok".
- **Vor dem Weitergehen `npm run promo:wiki-check`** ausführen.
- **Werkzeug-Fakten statt Vermutungen:** Was ein Tool wirklich tut (z. B.
  Uploader setzt Caption erst nach Upload-Ende), gehört hierher, damit die
  nächste Episode es nicht neu erraten muss.

## Bisherige Factory-Konzepte

- [Ein Go für alle Plattformen](/factory/multi-platform-release.md)
- [TikTok-Release](/factory/tiktok-release.md)
- [Kommentare auf eigenen Videos](/factory/own-comments.md)

Siehe auch [Feedback-Pflege](/rules/feedback-pflege.md).
