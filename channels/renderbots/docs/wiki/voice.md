---
type: Voice Bible
title: "Clanker Studio: Stimme"
description: Vorgeschlagene Stimme Hope und Untertitel aus den ElevenLabs-Wortzeiten.
tags: [renderbots, voice, captions]
sources:
  - id: voice
    resource: repo:channels/renderbots/content/voice.md
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T19:10:00Z"
status: draft
---

# Clanker Studio: Stimme

- Vorschlag: Hope, siehe `channels/renderbots/content/voice.md`. Der Mensch hat noch nicht entschieden.
- **Untertitel:** Wortzeiten aus dem Status-Aufruf in `work/words.txt` ablegen, dann
  `node tools/audio/captions.mjs <Folgenordner>`. `episode:voice` kürzt die Pausen; das Werkzeug gleicht
  beide Dateien Pause für Pause ab. Nicht `episode:captions` nehmen, das hört mit Whisper ungenau.
