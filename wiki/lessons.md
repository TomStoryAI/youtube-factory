---
type: Workflow Rule
title: Factory-Lessons pflegen
description: Jede Release-Runde und jedes menschliche Feedback zur Factory wird im Wiki festgehalten, damit Skill und Werkzeuge von Episode zu Episode besser werden.
tags: [factory, process, feedback]
sources:
  - id: factory-skill
    resource: repo:.claude/skills/pumper-papst-factory/SKILL.md
  - id: feedback-rule
    resource: repo:channels/pumper-papst/docs/wiki/rules/feedback-pflege.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-22T11:10:44Z"
status: draft
---

# Factory-Lessons pflegen

Der Mensch erwartet, dass die Factory von Mal zu Mal besser wird und der Agent
seine Bedürfnisse besser versteht. Dafür wird Gelerntes zentral im Wiki
festgehalten — nicht nur im Chat.

## Regeln

- **Nach jeder Release-Runde** und nach jedem menschlichen Feedback zur
  Produktion: geteilte Lessons unter `wiki/` anlegen oder patchen (und
  `wiki/log.md` ergänzen), kanalspezifische unter `channels/<slug>/docs/wiki/`
  (und dortiges `log.md`), danach `npm run wiki:check` ausführen — prüft alle
  Kanal-Wikis und `wiki/` gegen OKF v0.3.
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
- **Vor dem Weitergehen `npm run wiki:check`** (im Repo-Root) ausführen.
- **Werkzeug-Fakten statt Vermutungen:** Was ein Tool wirklich tut (z. B.
  Uploader setzt Caption erst nach Upload-Ende), gehört hierher, damit die
  nächste Episode es nicht neu erraten muss.
- **Kontaktbogen immer im Browser öffnen:** Sobald der Kontaktbogen fertig
  ist (`npm run contact -- <id>` → `episodes/<id>-<slug>/work/shots/contact.html`),
  ihn in jedem Episodenlauf sofort im Browser öffnen, damit der Mensch den
  Review-Stand direkt sehen kann. Mensch 2026-12-19 (Originalwortlaut):
  „feedback to save into all episodes when contact is ready always open in
  browser".
- **Witz-Hygiene:** Rind und andere Gags nicht endlos wiederholen; „Und siehe:"
  nie wieder verwenden. Details und Originalwortlaut in
  [Witz-Hygiene — keine Dauer-Running-Gags, kein „Und siehe:"](/skript-wiederholungen.md)
  (Mensch 2026-12-20).
- **Context sparen:** Gezielt lesen (Grep/Read-Ausschnitt), Bilder per
  Thumbnail-Montage prüfen, Charakter-Sheets auf die gebrauchten Posen kürzen,
  Tool-Outputs begrenzen. Analyse und Regeln in
  [Context und Token sparen](/context-und-token-sparen.md)
  (Mensch 2026-12-20).
- **Eigene Chrome-Instanz pro Claude-Session:** Port 9222 nie mit einer anderen
  Session (z. B. wissens-walter) teilen — sonst klauen sich die Sessions den
  Chrome und den aktiven Kanal. Eigene Instanz mit eigenem Profil/Port starten
  und `YT_CDP_PORT`/`IG_CDP_PORT`/`TT_CDP_PORT` setzen. Details und
  Originalwortlaut in [Ein Go für alle Plattformen](/multi-platform-release.md)
  (Mensch 2026-12-20).

## Bisherige Factory-Konzepte

- [Ein Go für alle Plattformen](/multi-platform-release.md)
- [TikTok-Release](/tiktok-release.md)
- [Kommentare auf eigenen Videos](../channels/pumper-papst/docs/wiki/factory/own-comments.md)
- [Hook-Recherche und Hook-Bau](/hooks.md)
- [Zuschauerwachstum — Predigt 007](../channels/pumper-papst/docs/wiki/factory/growth-007.md)
- [Sounddesign in der Factory](/sound-design.md)
- [Gemini-Bilder über Nano Banana (CDP)](/gemini-bilder.md)
- [Timeline, Overlays und episode.json](/timeline-und-overlays.md)
- [Witz-Hygiene — keine Dauer-Running-Gags, kein „Und siehe:"](/skript-wiederholungen.md)
- [Context und Token sparen](/context-und-token-sparen.md)

Siehe auch [Feedback-Pflege](../channels/pumper-papst/docs/wiki/rules/feedback-pflege.md).
