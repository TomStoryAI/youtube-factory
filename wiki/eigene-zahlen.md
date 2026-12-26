---
type: Workflow Rule
title: Eigene Zahlen vor jeder Folge
description: Vor dem Trend-Check nachsehen, welche eigenen Videos liefen und bei welchem Satz die Leute gingen; Befehl, Lesehilfe und Messfallen.
tags: [factory, analytics, retention, hook, research]
sources:
  - id: feedback
    resource: chat:2026-12-26
  - id: tool
    resource: repo:packages/platforms/cli/analytics.ts
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-26T15:00:00Z"
status: draft
---

# Eigene Zahlen vor jeder Folge

Wunsch des Menschen: Die Recherche beginnt mit den eigenen Videos. Was lief, und **wo sind die Leute
abgesprungen**? Danach kommt der [Trend-Check](trend-check.md).

- **Befehl:** `npm run analytics` in der Repo-Wurzel. Er liest alle verbundenen Kanäle, nur lesend.
  Neuer Kanal: `npm run analytics:connect`, ein Google-Login pro Kanal.
- **Die Zahlen bleiben lokal** (`packages/platforms/.cache/analytics/`). Das Repo ist öffentlich, ins Wiki
  gehören nur die Schlüsse daraus.

## Richtig lesen

- **`rank at 5s` zuerst:** Fast jedes Short verliert um Sekunde 5 Leute. Der Rang vergleicht mit ähnlich
  langen Videos auf YouTube; 50 ist die Mitte.
- **Über 100 %** heißt, dass Stellen mehrfach liefen.
- **`engaged`** ist nur ein Ersatz für „nicht weggewischt“. Den echten Wert zeigt nur YouTube Studio.
- **„-“ heißt unbekannt,** nie null. Neue Videos haben erst nach einigen Tagen Zahlen.
- **Unter 100 engaged views** ist eine Kurve ein Hinweis, kein Beweis.
- **Messfalle:** `startedWatching` und `stoppedWatching` in derselben Abfrage liefern eine leere Antwort ohne Fehler.

## Stand 2026-12-26

- **Die Schwachstelle ist Sekunde 4 bis 8.** Dort endet der Hook und die Erklärung beginnt: wer jemand
  ist, wie getestet wurde, was man gerade fühlt. Der größte Abfall liegt in mehreren Kanälen genau dort.
- **Vermutung, noch zu testen:** [Sekunde 3 bis 8](sekunde-3-bis-8.md) braucht laufende Handlung und eine
  Wendung. Erklären kommt danach.

## Warum es bis dahin keine Lehren gab

- „Zahlen nach 48 Stunden“ stand nur als Notiz in Logs und `success.md`. Kein Befehl und kein Skill-Schritt
  hat daran erinnert, die Felder blieben auf _pending_.
- 48 Stunden sind für YouTube Analytics zu früh. **Der Befehl meldet eine Folge nach 72 Stunden** unter
  „Reviews due“, sobald Zahlen da sind. Die Lehre steht dann in `work/review.md` der Folge.
