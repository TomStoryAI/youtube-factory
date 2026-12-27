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
  at: "2026-12-23T19:07:55Z"
status: draft
---

# Schnitt und Ton

- **Untertitel aus ElevenLabs nehmen:** Der Status-Aufruf liefert exakte Wortzeiten (`words`).
  Whisper lag bis zu einer halben Sekunde daneben und mischte Sätze („max. We gave it“). Seiten
  enden am Satzende und haben höchstens vier bis fünf Wörter.
- **Pausen verschieben die Wortzeiten:** `episode:voice` kürzt lange Pausen (Folge 002: vier Stellen,
  zusammen 0,25 s). Vor den Untertiteln den Versatz zwischen `raw.mp3` und `vo.mp3` messen und die
  Wortzeiten verschieben.
- **Fehlende Stimme wiederfinden:** `raw.mp3` liegt nur lokal. Auf einem anderen Rechner steht die Originalaufnahme
  noch im ElevenLabs-Verlauf (Flow nach Datum suchen, Text mit `spoken.md` vergleichen). Danach muss `vo.mp3` so lang
  sein wie `targetDuration` minus 0,2 s: Folge 005 brauchte `episode:voice -- 005 --max-pause 1`, mit der
  Voreinstellung wäre die Stimme 0,5 s zu kurz und liefe den Untertiteln davon.
- **Länge für die Schleife:** `targetDuration` = Länge der Stimme plus 0,2 s. Sonst entsteht am
  Ende Stille vor dem Neustart.
- **Sounds:** nie über ElevenLabs. CC0-Aufnahmen aus den Schwesterkanälen plus selbst erzeugte
  Blasen.
- **Wenig und leise:** höchstens etwa vier Sounds pro Folge, nur passend zur Bewegung, rund 15–20 dB
  unter Vollpegel. Keine Gags, nie Körpergeräusche wie Rülpsen oder Schlucken. Mensch zu Folge 002 mit
  22 Sounds: „you overdid it with the sounds and the barf JUST NO THIS IS DISGUSTING“. Die Regel
  „immer neue lustige Sounds“ gilt für Pumper Papst, nicht für diesen Kanal.
- **Sounds selbst erzeugen:** Openverse sperrt anonyme Suchen nach wenigen Anfragen für Stunden (429).
  Geräusche, die exakt zur Bewegung passen müssen (Münzturm, Tagesmelodie, Stift), gehen als Synthese
  besser. Aufnahmen der Schwesterkanäle sind für Zuschauer dieses Kanals neu.
- **Letztes Wort prüfen:** Spracherkennung verschluckt das Wort vor der Schleife. Ende und Anfang
  aneinanderhängen und noch einmal erkennen lassen.
- **Verständlichkeit prüfen:** Spracherkennung über das fertige Video laufen lassen und mit
  `spoken.md` vergleichen.
- **Upload:** Das Tool setzt die Kategorie nicht. Danach in Studio auf „Wissenschaft & Technik“
  stellen. oEmbed liefert direkt nach dem Upload kurz 403, obwohl das Video öffentlich ist.
