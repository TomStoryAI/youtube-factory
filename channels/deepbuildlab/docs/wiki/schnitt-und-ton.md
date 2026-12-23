---
type: Workflow Rule
title: Schnitt und Ton
description: Was beim Fertigstellen von Folge 001 gelernt wurde; Untertitel, Länge, Sounds, Prüfung und Upload.
tags: [deepbuildlab, captions, sound, upload]
sources:
  - id: ep001
    resource: repo:channels/deepbuildlab/episodes/001-stop-running-opus-56-on-max/script.md
  - id: feedback
    resource: chat:2026-12-23
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-23T13:21:03Z"
status: draft
---

# Schnitt und Ton

- **Untertitel aus ElevenLabs nehmen:** Der Status-Aufruf liefert exakte Wortzeiten (`words`).
  Whisper lag bis zu einer halben Sekunde daneben und mischte Sätze („max. We gave it“). Seiten
  enden am Satzende und haben höchstens vier bis fünf Wörter.
- **Länge für die Schleife:** `targetDuration` = Länge der Stimme plus 0,2 s. Sonst entsteht am
  Ende Stille vor dem Neustart.
- **Sounds:** nie über ElevenLabs. CC0-Aufnahmen aus den Schwesterkanälen plus selbst erzeugte
  Blasen. Etwa ein Sound pro Szene, passend zur Bewegung, zwei Überraschungen pro Folge.
- **Verständlichkeit prüfen:** Spracherkennung über das fertige Video laufen lassen und mit
  `spoken.md` vergleichen.
- **Upload:** Das Tool setzt die Kategorie nicht. Danach in Studio auf „Wissenschaft & Technik“
  stellen. oEmbed liefert direkt nach dem Upload kurz 403, obwohl das Video öffentlich ist.
