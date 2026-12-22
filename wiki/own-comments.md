---
type: Comment Rule
title: Kommentare auf eigenen Videos
description: Auf Kommentare unter eigenen Predigten wird im trockenen Prediger-Ton geantwortet — nur auf dem eigenen Kanal und über die Kommentar-CLIs.
tags: [factory, comments, youtube]
sources:
  - id: comments-cli
    resource: repo:channels/pumper-papst/src/cli/comments-reply.ts
  - id: youtube-client
    resource: repo:channels/pumper-papst/src/promo/youtube.ts
  - id: reply-history
    resource: repo:packages/platforms/comments/history.ts
  - id: wiki-voice
    resource: repo:channels/pumper-papst/docs/wiki/voice/tone.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-22T10:48:20Z"
status: draft
---

# Kommentare auf eigenen Videos

Vorgabe des Menschen vom 2026-12-16: „you should also respond to comments."

## Regeln

- **Nur eigene Videos:** `npm run comments:reply` prüft die Kanal-ID des
  Kommentars und verweigert fremde Kanäle (die Promo-Regel „nicht auf
  Kommentare fremder Videos antworten" bleibt).
- **Ablauf:** `npm run comments:list` zeigt alle Threads mit `OPEN` /
  `ANSWERED`; `npm run comments:reply -- <commentId> "Antworttext"` postet
  (vorher `--dry-run` möglich).
- **Ton:** trockener Prediger-Ton aus `channels/pumper-papst/docs/wiki/voice/`, kurz, kein Link,
  keine Eigenwerbung, keine Emojis. Bezug auf das Motiv des Kommentars, nicht
  auf Standard-Gags.
- **Nach jedem Release:** `npm run comments:list` laufen lassen und offene
  Kommentare beantworten.

## Antworten über das Dashboard

- **Vorschläge:** Das Dashboard (`npm run dashboard`) schlägt pro offenem
  Kommentar eine Antwort im Prediger-Ton vor. Die Vorschläge werden gebündelt
  über die lokale `claude`-CLI erzeugt (günstigstes Modell, ein Aufruf für
  alle noch nicht gecachten Kommentare) und in
  `content/comments/suggestions.json` zwischengespeichert; „New suggestion“
  erzeugt nur für diesen einen Kommentar neu. Kosten stehen in
  `content/comments/cost.jsonl`.
- **Senden:** Die Antwortbox neben dem Kommentar postet direkt über
  `POST /api/comments/reply` (YouTube: `comments.insert`, Instagram:
  `/{comment-id}/replies`). Vorher wird geprüft, dass der Kommentar im
  aktuellen Lauf noch offen ist; auf YouTube zusätzlich die eigene Kanal-ID.
- **Feedback-Log:** Jede Aktion landet roh in `content/comments/history.jsonl`
  (`sent` = Vorschlag unverändert gesendet, `edited` = geändert gesendet mit
  Vorschlag und Endtext, `rejected` = „New suggestion“ verworfen).
  `npm run comments:history` zeigt die Einträge.
- **Lernrunden:** Wenn der Mensch eine Lernrunde anstößt, destilliert der
  Agent das Roh-Log in ein kleines Decision Log
  `channels/pumper-papst/docs/wiki/decisions/<YYYY-MM-DD>-comments-<nn>.md`, arbeitet wiederkehrende
  Lessons in `voice/` und `rules/` ein und hält sich an die Feedback-Regeln
  (Originalwortlaut erhalten, keine Gründe erfinden, `verified` erst nach
  ausdrücklichem „ok“). Das Dashboard schreibt nie selbst Wiki-Markdown.

## Beispiele aus der Praxis (2026-12-16)

- Auf „Spargel ❤️" (Predigt 002): „Spargel vergeht. Rind bleibt."
- Auf „Genesis 1337 - Broses 67: ‚Muss nicht schmecke, muss wirke'":
  „So steht es geschrieben. Genesis 1337, Vers 67."

Siehe auch [Ton](../channels/pumper-papst/docs/wiki/voice/tone.md) und [Kommentar-Form](../channels/pumper-papst/docs/wiki/voice/comment-format.md).
