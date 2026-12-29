---
type: Workflow Rule
title: Context und Token sparen
description: Analyse 2026-12-20 (Predigt 008) — wo im Factory-Flow unnötig Kontext-Tokens verbraucht werden und welche Regeln den nächsten Lauf schlanker machen.
tags: [factory, prozess, context, token, optimierung]
sources:
  - id: human-2026-12-20
    resource: chat:2026-12-20
  - id: ep008-flow
    resource: repo:channels/pumper-papst/episodes/008-bresus-die-wahre-weihnachtsgeschichte/
  - id: gemini-bilder
    resource: repo:wiki/gemini-bilder.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-20T14:30:00Z"
status: draft
---

# Context und Token sparen

Menschliches Feedback vom 2026-12-20 (Originalwortlaut):

> „analysiere für nächstes Mal auch wo wir token sparen können und optimiere
> den flow auf den context."

## Wo im Lauf zu Predigt 008 Tokens verloren gingen

1. **Große Wiki-Seiten komplett gelesen.** `hooks.md`, `analyse-2026-12-20.md`,
   `growth-007.md`, `marketing-100k.md`, `sound-design.md`, `gemini-bilder.md`
   wurden mit `cat`/`Read` ganz in den Kontext geladen — jeweils mehrere
   tausend Tokens, obwohl nur einzelne Abschnitte gebraucht wurden.
2. **Jedes Bild in voller Auflösung angesehen.** 5 Charakter-Referenzen + die
   Shots wurden einzeln per `Read` geprüft (1512×2688, je ein großes Bild im
   Kontext). Die Prüfung ist Pflicht, aber 1 Montage-/Kontaktbogen mit
   Thumbnails reicht für den Erstcheck; Einzelbild nur bei Verdacht.
3. **Charakter-Sheets mit 8 Posen geschrieben.** Für eine kurze
   Einzelgeschichte werden laut
   [Charakter-Referenzen](/charakter-referenzen.md) höchstens 2
   Referenzen gebraucht (hier reichte `01-front.png`). Trotzdem wurden 5 × 8
   lange Prompt-Blöcke als „Vorrat" geschrieben — das sind tausende
   Output-Tokens für Text, der nie generiert wird.
4. **Shell-Quoting-Fehler.** Umlaute/typografische Anführungszeichen in
   Bash-/PowerShell-Kommandos (z. B. `„`, `ß`, `—`) führten zu mehreren
   Fehlversuchen (Exit 127, kaputte Node-Einzeiler). Jeder Fehlversuch kostet
   einen Tool-Call plus Fehlermeldung.
5. **Gemini-Download-Fallback kostete Probeläufe.** Nach `gemini.mjs gen`-Fehler
   „download did not produce a file" folgten mehrere `state`/`eval`-Proben, bis
   der Weg über die Lichtbox gefunden war.
6. **Große Tool-Outputs.** `cat` langer Dateien und volle JSON-Dumps (z. B.
   `plan.json` von 007) landeten ungefiltert im Kontext.
7. **Plan-Builder als großes Zwischenskript.** `.cache/build-plan-008.mjs` ist
   nützlich, aber lang; Prompt-Texte werden dort einmal geschrieben und danach
   noch einmal in `prompts.md`/`plan.json` gespiegelt.

## Regeln für die nächsten Läufe

- **Gezielt lesen statt alles laden:** Zuerst `Grep` nach dem Begriff; große
  Wiki-/Doku-Dateien nur mit `Read offset/limit` oder `sed -n 'a,bp'` lesen.
  Zusammenfassungen aus dem Gedächtnis/Hook-Brief reichen, wenn sie schon im
  Kontext stehen.
- **Bilder-Ping-Pong vermeiden:** Nach der Generierung zuerst eine
  Thumbnail-Montage (z. B. `sharp` auf ~320–400 px Breite, 4×5-Raster, ein
  PNG) per `Read` prüfen; nur auffällige Shots (Identität, Text im Bild,
  falsche Szene) einzeln in voller Auflösung öffnen. Der Kontaktbogen
  (`npm run contact -- <id>`) wird weiterhin gebaut und im Browser geöffnet
  (Mensch-Regel), die Montage ist nur für den eigenen QA-Blick.
- **Charakter-Sheets kurz halten:** Bei kurzen Einzelgeschichten nur die
  Posen schreiben, die als Referenz erzeugt werden (`01-front`, bei Bedarf
  `02-double-biceps`) — keine 6 ungenutzten Vorratsposen. Wenn ein Sheet schon
  existiert, nur die Front-Prompt extrahieren.
- **Keine non-ASCII-Zeichen in Shell-Kommandos:** Dateiinhalte mit
  `Write`/`Edit` ändern; Ersetzungen per kleinem ASCII-Node-Skript
  (`.cache/*.mjs`) oder `sed` mit reinen ASCII-Mustern. Keine
  PowerShell-Here-Strings mit Sonderzeichen.
- **Tool-Outputs kürzen:** Immer `tail -n 3` / `head -n 20` bzw. nur
  ausgewählte JSON-Felder ausgeben; niemals ganze Pläne/Logs dumpen.
- **Einmal gefundene Helfer wiederverwenden:** Download-/Extraktionsskripte
  unter `.cache/` (z. B. `.cache/dl-lightbox-008.mjs`, `.cache/blob-download.mjs`)
  statt jedes Mal neu probieren. `shotgen.mjs` lädt selbst herunter
  (`recovered: true` ist normal); nur `gemini.mjs gen` scheitert manchmal am
  Download — dann ist das Bild trotzdem fertig: Bild-Button anklicken
  (Lichtbox), „Weitere Optionen" → „Herunterladen" (`[role=menuitem]`),
  Download-Datei nach PNG konvertieren.
- **Prompts nur einmal pflegen:** Plan-Builder schlank halten (Variablen für
  Figur/Layout/Suffix), keine doppelten Prompt-Varianten; `prompts.md` bleibt
  die editierbare Quelle.
- **Antworten knapp halten:** Zwischenmeldungen nur als Fortschritt
  („Shots x/17 fertig"), keine langen Wiederholungen bereits gezeigter
  Inhalte.

## Messung vom 29.12.2026: eine Sitzung für alles

Eine Sitzung über zwei Tage mit acht Filmen, gewichtet nach Preis:

| Posten | Anteil |
| --- | --- |
| Verlauf bei jedem Schritt neu lesen | 50 % |
| Verlauf in den Zwischenspeicher schreiben | 30 % |
| Schreiben (Code, Texte, Denken) | 20 % |

Im Mittel hingen 265.000 Token an jedem einzelnen Schritt, bei über 1.000 Schritten. Der Preis entsteht also durch die Länge der Sitzung,
nicht durch die Filme. Rund 130 Ausgaben über 10.000 Zeichen waren zusammen fast die Hälfte aller gelesenen Zeichen, meist ganze
`film.js`-Dateien.

- **Ein Film, eine Sitzung.** Danach neu anfangen; Wiki, `bet.json` und `npm run loop` tragen den Stand. Größte Ersparnis.
- **Nie ein ganzes `film.js` ausgeben.** `grep -n` nach der Stelle, dann `sed -n` mit höchstens 80 Zeilen.
- **Mehrere Schritte in einem Aufruf** bündeln, und beim Warten auf ein Rendern nicht nachsehen: Es meldet sich selbst.
- **Bilder als ein Kontaktbogen** statt einzeln.
- **Rat zweimal je Film**, kurz gefragt, mit Wortgrenze.

Siehe auch [Gemini-Bilder über Nano Banana (CDP)](/gemini-bilder.md) und
[Factory-Lessons pflegen](/lessons.md).
