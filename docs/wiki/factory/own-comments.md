---
type: Comment Rule
title: Kommentare auf eigenen Videos
description: Auf Kommentare unter eigenen Predigten wird im trockenen Prediger-Ton geantwortet — nur auf dem eigenen Kanal und über die Kommentar-CLIs.
tags: [factory, comments, youtube]
sources:
  - id: comments-cli
    resource: repo:src/cli/comments-reply.ts
  - id: youtube-client
    resource: repo:src/promo/youtube.ts
  - id: wiki-voice
    resource: repo:docs/wiki/voice/tone.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-16T15:32:09Z"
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
- **Ton:** trockener Prediger-Ton aus `docs/wiki/voice/`, kurz, kein Link,
  keine Eigenwerbung, keine Emojis. Bezug auf das Motiv des Kommentars, nicht
  auf Standard-Gags.
- **Nach jedem Release:** `npm run comments:list` laufen lassen und offene
  Kommentare beantworten.

## Beispiele aus der Praxis (2026-12-16)

- Auf „Spargel ❤️" (Predigt 002): „Spargel vergeht. Rind bleibt."
- Auf „Genesis 1337 - Broses 67: ‚Muss nicht schmecke, muss wirke'":
  „So steht es geschrieben. Genesis 1337, Vers 67."

Siehe auch [Ton](/voice/tone.md) und [Kommentar-Form](/voice/comment-format.md).
