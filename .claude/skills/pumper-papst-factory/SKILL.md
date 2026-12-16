---
name: pumper-papst-factory
description: Use when producing a Pumper Papst YouTube Short from script to a QA-passing MP4. Runs scaffold, plan, character refs, images, voice, captions, timeline, build, and upload with mandatory human gates.
---

# Pumper Papst — Episode Factory

Alle Befehle im Repo-Root ausführen. Vorher lesen: `content/bible/look.md`, das
Episoden-Skript, `content/voice.md` und `docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md`.
Hilfswerkzeuge liegen unter `tools/` (siehe `tools/gemini-cdp/README.md`).

Ablage: Jede Episode liegt in `episodes/<id>-<slug>/`. Oben stehen die Dateien für den
Menschen (`script.md`, `spoken.md`, `prompts.md`, `upload.md`, `final.mp4`),
alles Maschinelle liegt in `work/`. Kanalweite Inhalte liegen unter `content/`
(`bible/`, `voice.md`, `channel/`, `library/audio/`), Ableitungen unter
`build/`. `npm run episodes` zeigt alle Episoden mit nächstem Schritt.

## Nicht verhandelbare Gates

G1 Skript/Look inkl. Charakter-Referenzen · G2 Bilder · G3 Voice · G4 Cut · G5 Upload.

An jedem Gate stoppen und auf eine ausdrückliche menschliche Antwort warten.
Nie Bilder generieren (auch keine Charakter-Referenzen), bevor G1 steht. Nie
behaupten, eine Stufe sei durchgelaufen, ohne den Befehl ausgeführt und die
Ausgabe gelesen zu haben.

## Stage 0 — Scaffold

```bash
npm run episode:new -- <id> "<Titel>"
```

Erstellte Pfade zeigen. Existiert die Episode schon, vor `--force` fragen.
`--force` legt nur fehlende Dateien an; es löscht und überschreibt nichts.

## Stage 1 — Skript, Look und Charakter-Referenzen (G1)

Beide Dateien füllen:

- `episodes/<id>-<slug>/script.md` — Produktionsskript; Regieanweisungen und Shot-Notizen erlaubt.
- `episodes/<id>-<slug>/spoken.md` — nur Sprechtext: eine Zeile pro gelesener Zeile, keine
  Regie, keine Sprecherlabels. Der Mensch bearbeitet diese Datei oft direkt; danach
  Produktionsskript und Plan-Keywords synchronisieren. Für ~60–69 s mit `eleven_v4`
  etwa 125–136 Wörter; der Mensch entscheidet über Kürzungen.

**Charakter-Referenzen (vor G2):**

- Niemals die Referenzbilder einer früheren Episode wiederverwenden (Broses ≠ Noah).
- Für jede neue Figur `content/bible/<character>/character-sheet-prompts.md` mit 8 Posen
  anlegen (Front, Dreiviertel-Doppelbizeps, Profil, Rücken, Ganzkörper, Lachen,
  Zorn, Hero) und die freigegebenen Bilder als `content/bible/<character>/01-front.png`
  usw. speichern. `plan.refs` zeigt auf diese Dateien.
- Zuerst nur das Frontporträt generieren und vom Menschen freigeben lassen. Erst
  wenn das Gesicht merklich anders als bei allen früheren Charakteren ist, die
  restlichen 7 Posen mit `01-front.png` als Referenz erzeugen. Typische Merkmale
  und Requisiten klar beschreiben (z. B. Broses: langes offenes graues Haar,
  dunkler grauer Bart, olivbraune Haut, Narbe, massiv, Stab mit Bronzekappe).
- Skript + Referenzen zeigen; auf ausdrückliches **„script ok"** warten.

## Stage 2 — Shot-Plan

`episodes/<id>-<slug>/work/plan.json` mit 14–18 Shots aus Skript und Look-Bible schreiben.
Jeder Shot braucht `id`, `beat`, `scriptLine`, `keywords`, `prompt`, `refs`,
`motion`, optional `sfx`/`durationHint`. Jeder Prompt enthält den `styleSuffix`
des Plans wörtlich; Prompts auf Deutsch, der Suffix bleibt englisch.

- **`imageOptions: 1`** ist Standard (eine Option pro Shot, um Bild-Credits zu sparen).
  Nur erhöhen, wenn der Mensch ausdrücklich mehrere Optionen will.
- **`targetDuration` 55–180 s** ist erlaubt (YouTube Shorts bis 3 Minuten; der alte
  60-s-Cap ist entfernt). `audio.musicGainDb` setzen (Standard `-40` für die Orgel).
- **Sounddesign:** 6–9 Cues pro Episode, **jede Datei höchstens einmal** verwenden.
  Keine Wiederholungen von footsteps/choir/flood. Die meisten Shots bleiben ohne
  SFX; die Musik trägt. `flood.mp3` nicht verwenden (zu laut, vom Menschen abgelehnt).
  Gain sparsam (-6 bis -10 dB).

Prompt-Blatt für den Menschen erzeugen:

```bash
npm run episode:prompts -- <id>
```

Das schreibt `episodes/<id>-<slug>/prompts.md`. Der Mensch prüft und bearbeitet
die Prompt-Absätze direkt in `prompts.md` (das ist die Quelle für den Prompt-Text);
`episode:check` und `episode:images` synchronisieren Änderungen zurück in
`plan.json`. Nach Änderungen an Metadaten im Plan (Bewegung, Refs, Shots) das
Blatt mit `npm run episode:prompts -- <id> --force` aktualisieren — bearbeiteter
Prompt-Text bleibt erhalten. Prompts zeigen und auf Freigabe warten.

Prüfen:

```bash
npm run episode:check -- <id>
```

Erwartet: `plan ok: <id> (<n> shots)` plus Tabelle. Bei Fehlern nicht weitergehen.

## Stage 3 — Bilder (G2)

Provider-Reihenfolge:

1. **`agy`** nur, wenn der Spike aufgezeichnet ist und die Bildgenerierung
   funktioniert. Bei HTTP 500 einmal probieren, dann stoppen — nicht mehrfach
   wiederholen (kostet Credits/Quota).
2. **Chrome/Gemini-Web-Automation** über `tools/gemini-cdp/shotgen.mjs`, wenn
   Chrome mit `--remote-debugging-port=9222` läuft und bei Gemini angemeldet ist
   (Setup in `tools/gemini-cdp/README.md`).
3. **Manueller Fallback:** `npm run episode:images -- <id> --manual`, die
   Prompts in `episodes/<id>-<slug>/prompts.md` zeigen; der Mensch speichert die Dateien.

```bash
node tools/gemini-cdp/shotgen.mjs <id> <shotId> a
```

- Generiert genau eine Option pro Shot, lädt die Referenzen hoch (Standard:
  nur die Front-Referenz, `SHOT_REFS_MAX=1`, weil 5 Refs sehr langsam sind) und
  speichert echtes PNG unter `episodes/<id>-<slug>/work/shots/raw/<shotId><option>.png`.
  Der Prompt-Text kommt aus `prompts.md`, wenn die Datei existiert.
- Jedes erzeugte Bild vor dem Zeigen prüfen (Identität, Szene passt zum Text, kein
  Text im Bild, 9:16). Abgelehnte Dateien nach `episodes/<id>-<slug>/work/shots/raw/rejected/`
  verschieben und nur kritisierte Shots neu generieren.
- Häufige Korrekturen: „Gummihanteln" müssen schlaff/rissig/bröselig sein, kein
  Metall; Begleiter müssen zur Welt passen (Hippie-Spargel mit Karotten in den
  Taschen, keine Zombies); keine Figur aus einer früheren Episode im Bild;
  manchmal explizit „kein Wasser / nur das Gym" fordern.
- Gemini-Limit („Limit erreicht. Wird am HH:MM zurückgesetzt"): nicht hämmern;
  Watcher setzen oder bis zum Reset warten, dann weiter.

Kontaktbogen und Auswahl:

```bash
npm run contact -- <id>            # alle Rohoptionen: episodes/<id>-<slug>/work/shots/contact.html
node tools/build-picked-html.mjs <id>  # nur akzeptierte: episodes/<id>-<slug>/work/shots/picked.html
npm run pick -- <id> 01a 02b ...
```

- Bilder anschauen, bei Bedarf eine Shortlist mit Begründung zeigen, dann die
  Picks des Menschen abwarten und anwenden.
- Wenn der Mensch mit Platzhaltern weiterarbeiten will: für fehlende Shots
  beschriftete PNG-Platzhalter in `episodes/<id>-<slug>/work/shots/picked/` anlegen; spätere Picks
  überschreiben sie.

## Stage 4 — Voice (G3)

Stimme und Modell stehen in `content/voice.md`:

- Voice ID `2HmIg4yvRgcH2ZDgiwGz` („Elderbark – Rooted and Deep")
- Modell **`eleven_v4`** — niemals `eleven_multilingual_v2` (diese Stimme ist
  „slow, thoughtful" und brauchte damit 175 s statt ~67 s).

Wenn der ElevenLabs-MCP autorisiert ist:

1. `creative_generate_speech` mit `voice_id`, `model_id: eleven_v4` und dem
   bereinigten Sprechtext aufrufen. Standard sind 2 Takes (~430 Credits/Take).
2. `creative_get_flow_run_status` pollen, bis `all_completed`; den kürzeren/besseren
   Take per `content_url` nach `episodes/<id>-<slug>/work/audio/vo/raw.mp3` laden.
3. Die Wort-Zeitstempel aus `media[0].words` als kompakte Liste
   `[[text, startSec, endSec], ...]` in `episodes/<id>-<slug>/work/elevenlabs-words.json`
   speichern (für die Captions).
4. `episodes/<id>-<slug>/work/audio/vo/SOURCES.md` mit Voice, Modell, Dauer, Flags und Lizenzhinweis
   (Free Tier = testing/non-commercial) schreiben.
5. Nicht ein zweites Mal generieren, um zu „retryen" — das kostet erneut Credits.

Ohne MCP speichert der Mensch den ElevenLabs-Download als `episodes/<id>-<slug>/work/audio/vo/raw.mp3`.

Normalisieren mit natürlichen Pausen:

```bash
npm run episode:voice -- <id> --force --max-pause 0.5 --atempo 1.00
```

- Keine 0,2-s-Pausenschnitte und kein `atempo > 1`, außer der Mensch will es
  ausdrücklich. Die Pause vor dem letzten „Wheymen." und ~2 s Ausklang bleiben.
- Ist die VO länger als `targetDuration`: lieber `targetDuration` (bis 180 s)
  erhöhen oder den Text kürzen als beschleunigen; nie stillschweigend schneller
  machen. Der alte 60-s-Cap ist bewusst entfernt.
- Vorher/Nachher-Dauer und erste/letzte Zeile des Sprechtexts zeigen; auf
  ausdrückliches **„voice ok"** warten.

## Stage 5 — Captions

- Bevorzugt, wenn `episodes/<id>-<slug>/work/elevenlabs-words.json` existiert:

  ```bash
  node tools/captions-from-elevenlabs.mjs <id>
  ```

  Nutzt die exakten ElevenLabs-Wortzeiten, sprechtextbasierten Text und trennt
  Seiten an Pausen > 150 ms. Whisper (small) driftet 0,2–0,6 s und zeigt Wörter
  zu früh — nur als Fallback:

  ```bash
  npm run episode:captions -- <id>
  ```

  `--force` nur beim Regenerieren. Wort- und Seitenzahl berichten und die Seiten
  stichprobenartig gegen das Audio prüfen.

## Stage 6 — Timeline

```bash
npm run episode:timeline -- <id>
```

`--force`, wenn `episodes/<id>-<slug>/work/episode.json` existiert. Tabelle und Endzeit
zeigen. Nach Änderungen an Captions, `sfx` oder `musicGainDb` im Plan die
Timeline mit `--force` neu bauen, weil `episode.json` diese Werte trägt.

## Stage 7 — Build

```bash
npm run episode:build -- <id>
```

`--force` zum Neu-Bauen eines vorhandenen Finals. Jede Stufe berichten. Bei
Fehler `[stage] failed` und den Output-Tail zeigen, dann stoppen. Nach dem Build
Musikpegel und SFX prüfen; ist die Orgel zu laut, `audio.musicGainDb` weiter
senken (z. B. auf -40) und Timeline/Build neu bauen. Der Mix nutzt den
Manifest-Wert (`musicGainDb`), nicht mehr den alten festen -12-dB-Wert.

## Stage 8 — Cut (G4)

MP4-Pfad (`episodes/<id>-<slug>/final.mp4`) und QA-Ergebnis zeigen. Auf Freigabe oder Änderungsliste warten.
Einzelne Bilder neu generieren (Shot -> `shotgen`, `pick`, `build --force`),
ohne den ganzen Rest neu zu würfeln.

## Stage 9 — Upload (G5)

`episodes/<id>-<slug>/upload.md` füllen: Titeloptionen, Beschreibung, Hashtags, Tags,
Cover-Frames, empfohlener Titel, Einstellungen inkl. KI-Kennzeichnung.

```bash
npm run episode:upload -- <id> --force
```

`episode:new` hat `episodes/<id>-<slug>/upload.md` angelegt, daher braucht der erste Refresh
`--force`. Wenn der CLI-Aufruf von der Umgebung blockiert wird: Die Datei ist
nur ein Markdown-Upload-Sheet und darf direkt bearbeitet werden — der Mensch
lädt manuell in YouTube Studio hoch, es gibt keinen API-Upload. Schritt-für-
Schritt-Anleitung mit Copy-Paste-Texte liefern; Shorts-Cover im Handy wählen,
deutsche Primetime planen, Playlist und angepinnten Kommentar zur vorherigen
Predigt vorschlagen.

**Instagram Reel (automatisch):** Einmalig `npm run instagram:auth` (Meta-App
mit Instagram Login für `@pumperpapst`, App-ID/Secret/Redirect-URI in
`.secrets/instagram-client.json`) und `cloudflared` installieren
(`winget install Cloudflare.cloudflared`). Pro Episode:

1. Im `upload.md` den Abschnitt `## Instagram Reel` mit der Caption füllen
   (deutsch, Predigerstimme, Hashtags).
2. `npm run episode:instagram -- <id>` (Dry-Run) ausführen und dem Menschen zeigen.
3. Erst nach ausdrücklicher Freigabe (G5): `npm run episode:instagram -- <id> -- --send`.

Der Befehl lädt `final.mp4` per lokalem Server + Cloudflare-Quick-Tunnel als
Reel hoch, setzt `is_ai_generated=true`, prüft die Veröffentlichung und verweigert
Doppel-Uploads über `content/instagram/history.jsonl`. Bei unklarem
Publish-Status zuerst `@pumperpapst` prüfen, `--allow-repost` nur dann bewusst
einsetzen.

Kanal-Assets liegen unter `content/channel/`: Banner-JPG (2560×1440, < 6 MB),
Profilbild-PNG (800×800) und 98×98-Icon.

## Regeln

- Ein Gate pro Schritt; auf den Menschen warten.
- `--force` nur, wenn der Mensch die Neuerzeugung dieses Artefakts verlangt.
- Bei jedem Fehler die fehlgeschlagene Stufe und den Output-Tail zeigen, dann stoppen.
- Kein Text in generierten Bildern; alle Schrift kommt aus Remotion (oder einem
  späteren Overlay für Kanal-Artwork). Der `styleSuffix` bleibt wörtlich englisch.
- Antworten und Artefakte auf Deutsch; der Mensch bearbeitet den Sprechtext selbst.
- Das Gemini-Chrome-Fenster offen lassen; bei Limit-Reset einen Watcher setzen
  und dann weitermachen, nicht wiederholt anfragen.
