---
type: Workflow Rule
title: Gemini-Bilder über Nano Banana (CDP)
description: Was beim Generieren der Shot-Bilder über Gemini Web / Nano Banana 3 mit shotgen.mjs zu beachten ist — Limit, hängender Lade-Schimmer, manueller Download.
tags: [factory, images, gemini, nano-banana]
sources:
  - id: shotgen
    resource: repo:packages/pipeline/tools/gemini-cdp/shotgen.mjs
  - id: gemini-readme
    resource: repo:packages/pipeline/tools/gemini-cdp/README.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-22T11:09:56Z"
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
- **Chrome-Fenster nach Gebrauch beenden (2026-12-23).** Mensch: „wichtig ist,
  dass für wissenswalter und für pumperpapst - sobald wir fertig mit den chrome
  fenstern sind beende sie auch!!" — Sobald die Bildgenerierung fertig ist,
  die eigenen Gemini-Chrome-Fenster (CDP-Port 9222/`%TEMP%\gemini-cdp-profile`)
  schließen statt offen zu lassen; sonst blockieren sie Port, Profil und
  Rechner-Ressourcen für andere Sessions und Releases. Nur die eigenen Fenster
  schließen (per CDP `Browser.close` oder Prozess mit dem eigenen
  `--user-data-dir`), nicht fremde Sessions.
- **Fortschritt melden (2026-12-18):** Mensch: „merke dir bei der
  bildgenerierung mir immer zu sagen wie weit du bist". Während Watcher/Shot-
  Generierung bei jeder Statusmeldung nennen: wie viele Shots fertig sind
  (z. B. „5/24"), welcher Shot gerade läuft und wie lange, ob ein Retry läuft
  und wo die Rohbilder liegen (`work/shots/raw/`).
- **Parallele Generierung / neues Chrome-Fenster (2026-12-18):** Ein laufender
  Watcher (z. B. 005) und ein neuer Auftrag (z. B. 006-Charakterporträt) dürfen
  sich nicht denselben Gemini-Tab teilen — sonst landen Prompt und Download im
  falschen Chat (ein 006-Porträt-Download hatte versehentlich 005-Shot 10
  geladen). Neu: `tools/gemini-cdp/cdp.mjs` mit `check.mjs`
  (`npm run gemini:check`, `--ensure`), Tab-Locks in
  `%TEMP%\gemini-cdp-locks\<port>-<targetId>.lock`, eigenem Download-Ordner pro
  Tab (`%TEMP%\gemini-dcdl-<port>-<targetId>`) und Auto-Fallback: ist der
  Gemini-Tab besetzt, öffnet das Tool per CDP `Target.createTarget`
  (`newWindow: true`) ein **neues Chrome-Fenster mit eigenem Gemini-Tab** im
  angemeldeten Chrome (Port 9222); läuft gar kein Chrome, startet es Chrome
  mit dem angemeldeten Profil. `shotgen.mjs` und
  `gemini.mjs gen <prompt.txt> <ziel.png> [--ref <bild>]` nutzen das
  automatisch; selbst geöffnete Fenster werden nach der Generierung wieder
  geschlossen. **Zweites Chrome mit kopiertem Profil funktioniert nicht:**
  Chrome sperrt die Cookies-DB, und selbst nach Cookie-Kopie über CDP wertet
  Google den geklonten Browser als abgemeldet — deshalb neues Fenster im
  selben Chrome statt zweitem Prozess. Busy-Erkennung: aktiver Lock,
  „Antwort stoppen"-Button oder laufender Nano-Banana-Schleier ohne fertige
  Antwort-Buttons (ein hängender Schleier bei fertiger Antwort zählt nicht als
  busy). Limit ist kontoweit — ein neues Fenster hilft dagegen nicht.
- **Download-Fehler nach `gemini.mjs gen` (2026-12-20):** Meldet `gen`
  `{"ok":false,"error":"download did not produce a file"}`, ist das Bild im Tab
  trotzdem fertig („Dein Bild ist fertig.", `img alt=", KI-generiert"`).
  Zuverlässiger Weg zur Vollauflösung (1512×2688): Bild-Button anklicken
  (Lichtbox öffnet), dort „Weitere Optionen" → Menüpunkt „Herunterladen"
  (`[role=menuitem]`), mit CDP `Browser.setDownloadBehavior` in einen leeren
  Ordner laden und per `sharp` nach PNG wandeln (Helfer:
  `.cache/dl-lightbox-008.mjs`). `shotgen.mjs` lädt dagegen selbst herunter
  (`recovered: true`); das Blob-`<a download>` liefert nur 756×1344.
