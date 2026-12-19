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
  `docs/wiki/log.md` ergänzen und `npm run promo:wiki-check` ausführen.
- **Lessons gehören ins Wiki, nicht in den Skill.** Der Skill
  (`.claude/skills/pumper-papst-factory/SKILL.md`) bleibt die reine
  Arbeitsanweisung und wird dafür nicht umgeschrieben. Mensch 2026-12-17:
  „du hast dinge im skill hinterlegt anstatt sie einfach ins wiki zu legen".
- **Freigabe markieren:** Sagt der Mensch ausdrücklich „ok" / „perfection" zu
  einer Produktion, das zugehörige Wiki-Konzept auf `status: stable` setzen
  und `verified: { by: "human:<name>", at: <RFC-3339> }` ergänzen.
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
- **Kontaktbogen immer im Browser öffnen:** Sobald der Kontaktbogen fertig
  ist (`npm run contact -- <id>` → `episodes/<id>-<slug>/work/shots/contact.html`),
  ihn in jedem Episodenlauf sofort im Browser öffnen, damit der Mensch den
  Review-Stand direkt sehen kann. Mensch 2026-12-19 (Originalwortlaut):
  „feedback to save into all episodes when contact is ready always open in
  browser".

## Bisherige Factory-Konzepte

- [Ein Go für alle Plattformen](/factory/multi-platform-release.md)
- [TikTok-Release](/factory/tiktok-release.md)
- [Kommentare auf eigenen Videos](/factory/own-comments.md)
- [Hook-Recherche und Hook-Bau](/factory/hooks.md)
- [Zuschauerwachstum — Predigt 007](/factory/growth-007.md)
- [Sounddesign in der Factory](/factory/sound-design.md)
- [Gemini-Bilder über Nano Banana (CDP)](/factory/gemini-bilder.md)
- [Timeline, Overlays und episode.json](/factory/timeline-und-overlays.md)

Siehe auch [Feedback-Pflege](/rules/feedback-pflege.md).
