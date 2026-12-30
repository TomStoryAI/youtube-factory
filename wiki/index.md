---
okf_version: "0.3"
title: YouTube Factory — Geteiltes Wissen
description: Was wir über YouTube-Shorts, Hooks, Produktion, Release und Plattformen gelernt haben — geteilt über alle Kanäle in diesem Repo.
---

# YouTube Factory — Geteiltes Wissen

Dieses Wiki ist das gemeinsame Gedächtnis aller Kanäle in diesem Repo: Hooks, was
funktioniert, Produktion, Release und Plattformwissen. Jeder Kanal hat zusätzlich sein
eigenes Wiki:

* [Pumper Papst — Humor-Wiki](../channels/pumper-papst/docs/wiki/index.md) - auf YouTube stillgelegt seit 2026-12-26
* [Wissens-Walter](../channels/wissens-walter/docs/wiki/index.md) - auf YouTube stillgelegt seit 2026-12-27
* [Pysio](../channels/pysio/docs/wiki/index.md)
* [Clanker Studio](../channels/renderbots/docs/wiki/index.md)
* [Stupid What If](../channels/stupidwhatif/docs/wiki/index.md) - auf YouTube stillgelegt seit 2026-12-27

**Sparsam lesen:** Erst diese Seite, dann gezielt nur die Seiten, die du wirklich
brauchst — siehe [Context und Token sparen](context-und-token-sparen.md). Neues
Gelerntes gehört hierher (geteilt) bzw. ins Kanal-Wiki, nicht in Skills oder Prompts —
siehe [Factory-Lessons pflegen](lessons.md).

## Strategie

* [Geld verdienen: Regeln, Weg und Kanäle](geld-verdienen.md) - Was das Partnerprogramm verlangt, warum lange Videos, welcher Kanal weiterläuft
* [Die Formel, auf die wir hinarbeiten](formel.md) - Bleiben mal Gesehen, was das an Aufrufen verspricht, wie sicher es ist, Regeln für blinde Tests
* [Film-Pipeline und Vermutungen](film-pipeline.md) - Ein Befehl für 13 Schritte, feste Marken, werden wir besser?, blinde Jury

## Hooks & Reichweite

* [Eigene Zahlen vor jeder Folge](eigene-zahlen.md) - Welche eigenen Videos liefen und bei welchem Satz die Leute gingen; kommt vor dem Trend-Check
* [Sekunde 3 bis 8](sekunde-3-bis-8.md) - Nach dem Hook läuft die Sache selbst, erklärt wird danach; drei umgeschriebene Beispiele
* [Trend-Check vor jeder Folge](trend-check.md) - Zuerst schauen, was gerade Views bekommt, dann drei Themen im festen Kanalthema empfehlen
* [Hook-Recherche und Hook-Bau](hooks.md) - Hook vor dem Skript recherchieren: View-Analyse 004, Hook-Muster, Trendwörter/News 2026, Checkliste vor G1

Kanal-Analysen und Marketing-Strategie liegen in den Kanal-Wikis (siehe oben).

## Produktion

* [Animations-Engine und 60 fps](animation-engine.md) - Engine je Kanal wechseln, eine Folge zum Testen, flüssige Bewegung, Fallen
* [Look auswählen](look-auswahl.md) - Acht getestete Looks, welche schon wählbar sind, und erst ein Prototyp vor der Folge
* [Sounddesign in der Factory](sound-design.md) - Hook-Sound muss witzig sein, Sound trifft die Handlung
* [Gemini-Bilder über Nano Banana (CDP)](gemini-bilder.md) - Limit, hängender Lade-Schimmer in shotgen.mjs, manueller Download
* [Timeline, Overlays und episode.json](timeline-und-overlays.md) - Endcard-Overlays nur in episode.json, targetDuration 55, SFX-Patches
* [Charakter-Referenzen für kurze Geschichten](charakter-referenzen.md) - Kurze Einzelgeschichten: maximal 2 Referenzbilder pro Charakter
* [Witz-Hygiene — keine Dauer-Running-Gags, kein „Und siehe:"](skript-wiederholungen.md) - Rind ist tabu, Gags nicht endlos wiederholen, „Und siehe:" nie wieder verwenden
* [Context und Token sparen](context-und-token-sparen.md) - Gezielt lesen, Thumbnail-Montage statt Einzelbilder, kurze Charakter-Sheets, Outputs kürzen

## Release & Plattformen

* [Agenten, die fremde Texte lesen](sichere-agenten.md) - Kommentar-Agent: lesen ohne Rechte, Regeln im Code, ein Klick pro Antwort
* [Vorschaubilder für Shorts](vorschaubild.md) - Ein großes Gesicht, ein Ding, zwei Zeilen; warum YouTube Bilder ignoriert und wie `--covers` das löst
* [Ein Go für alle Plattformen](multi-platform-release.md) - Ein „go“ gibt YouTube, Instagram und TikTok frei; Links für alle drei berichten
* [YouTube-Videos planen](youtube-planen.md) - Vorab hochladen, YouTube startet zur festen Uhrzeit; Einstellung, Prüfung, Fallen
* [Instagram-Reels planen und Konto einrichten](instagram-planen.md) - Neues Konto, Zuschnitt 9:16, Planen über die Meta Business Suite, KI-Label
* [TikTok-Release](tiktok-release.md) - Sofort posten oder planen, QR-Login, Konto-Prüfung, KI-Label, Pop-ups und Prüfstatus
* [Kanal-Automatisierung: YouTube, Instagram & TikTok](channel-automation.md) - Was sich bei Kanal-/Konto-Anlage automatisieren lässt und was nicht (Human-in-the-loop)

## Lernen & Pflege

* [Factory-Lessons pflegen](lessons.md) - Nach jeder Runde Gelerntes im Wiki festhalten (nicht im Skill)
* [Architektur & NFR](../docs/architecture/overview.md) - Systemüberblick, nicht-funktionale Eigenschaften, Security-Modell und ADRs (Engineering-Doku, kein Wiki-Konzept)
* [Log](log.md) - Chronik des geteilten Wikis (neueste Einträge oben)
