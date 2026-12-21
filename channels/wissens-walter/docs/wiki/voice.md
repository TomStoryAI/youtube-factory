---
type: Voice Bible
title: Wissens-Walter — Stimme
description: Voice-ID, ElevenLabs-Modell, Stilprofil und Tempo für den Walross-Professor Wissens-Walter.
tags: [wissens-walter, stimme, voice, elevenlabs]
sources:
  - id: voice-bible
    resource: repo:channels/wissens-walter/content/voice.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-21T12:12:27Z"
status: draft
---

# Wissens-Walter — Stimme

- **Besetzung (Gate G3, 2026-12-20, vom User bestätigt):** „Rainer Dubois – Knowledge Transfer",
  Voice-ID `1R5QO3JCMyxptmE5d2S1`; Model `eleven_v4`, `language_code: de`, ein Take pro Skript.
  **Nicht** die Pumper-Papst-Stimme „Elderbark" verwenden; der erste Test-Take mit Lorenz Beck
  wurde abgelehnt.
- **Profil:** deutscher männlicher Bariton, 50+, warm, leicht schnurrig, trocken-humorvoll,
  selbstsicher und verschmitzt — ein Besserwisser, den man mag. Kein Lachen, kein Schreien,
  keine Werbe- oder Nachrichtenstimme.
- **Tempo und Parameter:** 155–165 Wörter/Min (nicht schneller als 175); Stability ~0,45,
  Style/Expressivität niedrig-mittel, Speaker-Boost an.
- **`eleven_v4`-Steuerung:** Stil-Prompt als Audio-Tags umsetzen (`[casually]`, `[mischievously]`,
  `[warmly]`, `[curious]`, `[confidently]`, `[explaining]`, `[proudly]`, `[slowly]`,
  `[deep voice]`); die Tags steuern die Lieferung, der gesprochene Text bleibt identisch mit
  `spoken.md`.
- **Normalisierung (001):** `npm run episode:voice -- 001 --force --max-pause 0.35 --atempo 0.92`
  → ≈162 Wörter/Min; letzte Zeile langsam, tiefer und bestimmt.
- Vollständige Fassung mit Stil-Prompt: `channels/wissens-walter/content/voice.md`.
