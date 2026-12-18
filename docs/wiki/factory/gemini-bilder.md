---
type: Workflow Rule
title: Gemini-Bilder über Nano Banana (CDP)
description: Was beim Generieren der Shot-Bilder über Gemini Web / Nano Banana 3 mit shotgen.mjs zu beachten ist — Limit, hängender Lade-Schimmer, manueller Download.
tags: [factory, images, gemini, nano-banana]
sources:
  - id: shotgen
    resource: repo:tools/gemini-cdp/shotgen.mjs
  - id: gemini-readme
    resource: repo:tools/gemini-cdp/README.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-17T17:10:00Z"
status: draft
---

# Gemini-Bilder über Nano Banana (CDP)

Bilderzeugung läuft über Chrome mit `--remote-debugging-port=9222` und Profil
`%TEMP%\gemini-cdp-profile` (eingeloggt bei Gemini). Pro Shot:
`SHOT_REFS_MAX=1 node tools/gemini-cdp/shotgen.mjs <id> <shotId> a`.

## Gelernte Fakten

- **Limit:** „Limit erreicht. Wird am HH:MM zurückgesetzt" — nicht hämmern.
  Am 2026-12-16 griff der Reset um 17:18 um 17:20 noch nicht (vermutlich
  parallele Gemini-Nutzung im selben Chrome-Profil); am 2026-12-17 war das
  Limit weg, `shotgen.mjs` lief normal durch. Vor erneutem Lauf prüfen, ob
  die Gemini-Seite frei ist (Editor da, kein Limit-Text).
- **Nano-Banana-3-Schimmer bleibt hängen:** Nach dem fertigen Bild kann der
  Lade-Schimmer (`response-element .luma-veil-active`, Text „Bild wird mit
  Nano Banana 3 erstellt") aktiv bleiben, obwohl das Bild schon da ist
  (`<img alt=", KI-generiert">` + Buttons „Weitere Optionen" / „Prompt
  kopieren"). `shotgen.mjs` wurde am 2026-12-17 angepasst: `waitForImage`
  akzeptiert `count >= 1 && !stop && ready` ohne `!busy`. Vorher lief
  `shotgen` in den 360-s-Timeout.
- **Timeout ≠ Limit (2026-12-18):** Ein Bild braucht mit Referenz auch mal
  über 6 Minuten; danach ist es fertig in der Seite, aber `shotgen` hatte
  schon abgebrochen. Außerdem behandelte der Watcher `.cache/gen-005.mjs`
  jeden Fehler mit `/limit/i` als Limit — das Timeout-JSON enthielt aber den
  Schlüssel `"limit":false`, also Fehlalarm. Fixes: `waitForImage`-Timeout
  auf 900 s, Watcher-Child-Timeout auf 20 min, Limit-Erkennung nur noch auf
  `Gemini image limit reached`, und das Feld im Status-JSON heißt jetzt
  `limitShown`. Ein fertiges Bild aus dem offenen Chat per „Weitere
  Optionen" → „Herunterladen" sichern (`.cache/dl-latest.mjs <ziel.png>`),
  statt neu zu generieren.
- **Download trotzdem möglich:** Das Bild kommt über „Weitere Optionen" →
  „Herunterladen" als 1512×2688-JPEG; `shotgen` wandelt es in PNG unter
  `work/shots/raw/<shotId><option>.png`. Hängt der Download: im CDP-Tab
  denselben Menüweg per `Runtime.evaluate` klicken und die Datei aus
  `%TEMP%\gemini-dcdl` nach `raw/` speichern.
- **Bilder prüfen:** 9:16, kein Text im Bild, Szene passt zur Zeile, Figur
  auf Modell. Abgelehnte nach `work/shots/raw/rejected/` verschieben.
- Chrome-Fenster offen lassen; der CDP-Chrome ist dasselbe Profil wie für
  YouTube-/Instagram-/TikTok-Upload.
