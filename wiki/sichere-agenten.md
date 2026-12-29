---
type: Workflow Rule
title: Agenten, die fremde Texte lesen
description: Wie unser Kommentar-Agent gegen Angriffe gebaut ist und warum die kleine Lösung sicherer war als der große Entwurf.
tags: [sicherheit, agenten, kommentare, haiku, dashboard]
sources:
  - id: spec
    resource: repo:docs/superpowers/specs/2026-12-29-secure-comment-agent-design.md
  - id: regeln
    resource: repo:packages/platforms/tools/comments/rules.mjs
generated:
  by: claude-code/claude-opus-5-6
---

# Agenten, die fremde Texte lesen

- **Grundregel:** Wer fremde Texte liest, darf nichts tun können. Haiku liest den Kommentar und gibt nur Text zurück, ohne Werkzeuge,
  Dateien oder Zugänge. Senden kann nur geprüfter Code nach einem Klick. [^spec]
- **Der Prompt ist kein Schutz.** Die Persona bestimmt den Ton. Links, @Namen, Telefonnummern und Doppelantworten verhindert Code. [^regeln]
- **Zweimal prüfen:** beim Entwurf und direkt vor dem Senden. Vorher gab es die Regeln, aber der Senden-Knopf benutzte sie nicht.
- **Ein Aufruf pro Kommentar,** sonst kann ein Kommentar die Antwort auf einen anderen verändern.
- **Mit dem schlimmsten Modell testen:** Ein falsches Haiku liefert Links, 10.000 Zeichen und kaputte Daten. Nichts davon darf sendbar sein.
- **Nach Stille nie wiederholen.** Kommt keine Bestätigung, schaut ein Mensch nach. Sonst steht die Antwort doppelt da.
- **Erst nachsehen, was es schon gibt.** Der erste Entwurf hatte vier Programme, Datenbank und Docker, für einen Kanal mit einem offenen
  Kommentar. Gebaut wurde die Reparatur der vorhandenen Funktion.

[^spec]: Entwurf mit Tests und offenen Punkten
[^regeln]: Regeln, Angriffe in `attacks.json` daneben
