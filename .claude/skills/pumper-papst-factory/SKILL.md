---
name: pumper-papst-factory
description: Use when producing a Pumper Papst YouTube Short from script to a QA-passing MP4. Runs scaffold, plan, character refs, images, voice, captions, timeline, build, and upload with mandatory human gates.
---

# Pumper Papst — Episode Factory

**Auf YouTube stillgelegt seit 2026-12-26** (`channels/pumper-papst/docs/wiki/log.md`): keine neuen Folgen
vorschlagen oder anfangen, außer der Mensch wünscht es ausdrücklich.

Alle Befehle im Kanalordner `channels/pumper-papst/` ausführen (alle Pfade in diesem
Skill sind relativ dazu). Vorher lesen: `content/bible/look.md`, das Episoden-Skript,
`content/voice.md` und `docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md`.
Geteiltes Wissen über alle Kanäle liegt im Repo-Root unter `wiki/` — erst
`wiki/index.md` öffnen und nur die nötigen Seiten lesen (Context sparen).
Geteilte Hilfswerkzeuge liegen unter `../../packages/platforms/tools/` (Upload, Channel) und
`../../packages/pipeline/tools/` (Gemini-CDP, Skript-Tools; siehe
`../../packages/pipeline/tools/gemini-cdp/README.md`).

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

`episodes/<id>-<slug>/work/plan.json` mit 14–26 Shots aus Skript und Look-Bible schreiben.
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
2. **Chrome/Gemini-Web-Automation** über `../../packages/pipeline/tools/gemini-cdp/shotgen.mjs`, wenn
   Chrome mit `--remote-debugging-port=9222` läuft und bei Gemini angemeldet ist
   (Setup in `../../packages/pipeline/tools/gemini-cdp/README.md`).
3. **Manueller Fallback:** `npm run episode:images -- <id> --manual`, die
   Prompts in `episodes/<id>-<slug>/prompts.md` zeigen; der Mensch speichert die Dateien.

```bash
node ../../packages/pipeline/tools/gemini-cdp/shotgen.mjs <id> <shotId> a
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
node ../../packages/pipeline/tools/build-picked-html.mjs <id>  # nur akzeptierte: episodes/<id>-<slug>/work/shots/picked.html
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
  node ../../packages/pipeline/tools/captions-from-elevenlabs.mjs <id>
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
Hashtags und Tags: nur Gym-/Humor-/Marken-Begriffe, keine religiösen oder
bibelbezogenen Suchbegriffe — siehe `docs/wiki/rules/hashtags-und-tags.md`.

```bash
npm run episode:upload -- <id> --force
```

`episode:new` hat `episodes/<id>-<slug>/upload.md` angelegt, daher braucht der erste Refresh
`--force`. Das Sheet ist ein Markdown-Upload-Sheet und darf direkt bearbeitet werden.

### Upload-Vorbereitung (vor G5)

Vor dem Upload-Trigger alles bereitlegen, damit der Trigger autonom durchläuft:

- `upload.md`: **`## Instagram Reel`** und **`## TikTok`** mit Captions füllen
  (deutsch, Predigerstimme, Hashtags; TikTok max. 2200 Zeichen; fehlt
  `## TikTok`, nutzt das Tool die Instagram-Caption als Fallback).
- `episodes/<id>-<slug>/work/upload.json` für YouTube anlegen (Titel,
  Beschreibung, Tags, `language: "Deutsch"`, `category: "Comedy"`,
  `alteredContent: true`, `visibility: "public"`).
- Dry-Runs zeigen: `npm run episode:instagram:web -- <id> --dry-run` und
  `npm run episode:tiktok -- <id> --dry-run`.
- Chrome mit CDP-Port `9231` und dem **pumper-papst-Release-Profil**
  `%TEMP%\pumper-release-profile` ist eingeloggt: YouTube-Markenkanal **Pumper Papst**,
  Instagram **@pumperpapst**, TikTok **@pumperpapst** (`content/tiktok/config.json`
  mit `{ "account": "pumperpapst" }`; falls TikTok abgemeldet ist:
  `npm run episode:tiktok -- --login`). Die Tools defaulten auf Port `9231` und
  dieses Profil (`channel.json`: `cdpPort`/`profileDir`; Env-Overrides
  `YT_CDP_PORT`/`IG_CDP_PORT`/`TT_CDP_PORT` + `*_CDP_PROFILE` bleiben).
  **Profil exklusiv:** Chrome kann ein Profil nur einmal öffnen — Port `9222` /
  `%TEMP%\gemini-cdp-profile` gehört anderen Sessions (z. B. Wissens-Walter) und
  ist **nicht** für den Release zu verwenden. Vor dem Release prüfen, ob ein
  stale Chrome aus einer beendeten Session das Release-Profil noch hält
  (`Get-NetTCPConnection -State Listen -LocalPort 9231`); beenden nur nach
  menschlichem OK. Eigene Chrome-Instanz nach dem Release offen lassen (Login
  bleibt), nicht mit anderen Sessions teilen.

### Autonomer Multi-Plattform-Release (G5)

Der menschliche Upload-Trigger („go", „release", „veröffentlichen", „hochladen")
gibt **alle drei Plattformen zusammen** frei. Danach nicht nach jeder Plattform
stoppen und nicht erneut nachfragen: nacheinander **YouTube → Instagram → TikTok**
hochladen (Uploads laufen lange, jeweils bis zum Abschluss warten), Fehler pro
Plattform sammeln und mit den übrigen Plattformen weitermachen.

1. **YouTube:** `npm run episode:release -- <id>` → Link aus
   `episodes/<id>-<slug>/work/release.json` (`url`) plus oEmbed-/API-Status.
2. **Instagram:** `npm run episode:instagram:web -- <id>` → `[done] <permalink>`
   bzw. neuester `publish`-Record in `content/instagram/history.jsonl`.
3. **TikTok:** `npm run episode:tiktok -- <id>` → `[done] <permalink>` bzw.
   neuester `publish`-Record in `content/tiktok/history.jsonl`.

Schlägt eine Plattform fehl: Grund und Output-Tail notieren, die anderen
Plattformen trotzdem hochladen und am Ende den Fehler samt Retry-Befehl nennen
(z. B. `npm run episode:tiktok -- <id>`). Die Tools verweigern Doppel-Uploads;
`--force` nur auf ausdrückliche Anweisung. Wenn ein Playwright-Prozess nach
`[done]`/`release.json`/History-Eintrag nicht von selbst endet, Eintrag prüfen
und den Prozess beenden, statt auf die Plattform zu warten.

**Abschlussbericht (Pflicht):** Eine Tabelle mit Plattform, Status und
vollständigem Link für **alle drei** – YouTube, Instagram, TikTok. Keine
Plattform weglassen; bei Fehlern Status „fehlgeschlagen", Grund und Retry-Befehl
nennen. Nach dem Release mit `npm run comments:list` prüfen, ob neue Kommentare
auf eigenen Videos offen sind.

**YouTube (automatisch via Playwright):** Die gewählten Metadaten zusätzlich als
`episodes/<id>-<slug>/work/upload.json` ablegen (Titel, Beschreibung, Tags,
`language: "Deutsch"`, `category: "Comedy"`, `alteredContent: true`,
`visibility: "public"`):

```json
{
  "title": "Broses und die 10 Kraftakte | Predigt 003",
  "description": "…",
  "tags": ["Pumper Papst", "Broses", "Predigt", "Shorts"],
  "category": "Comedy",
  "language": "Deutsch",
  "madeForKids": false,
  "paidPromotion": false,
  "alteredContent": true,
  "visibility": "public"
}
```

Dann hochladen und veröffentlichen:

```bash
npm run episode:release -- <id>
```

- Nutzt `../../packages/platforms/tools/youtube-upload/upload.mjs` mit `playwright-core` über
  `chromium.connectOverCDP('http://127.0.0.1:9231')` (Setup und Details:
  `../../packages/platforms/tools/youtube-upload/README.md`). Chrome läuft mit dem pumper-papst-Release-Profil
  (`%TEMP%\pumper-release-profile`) und ist bei Google mit Zugriff auf die
  Markenkanal-Seite **Pumper Papst** (`UCDYuYD2jEMrWHX7BQssVc0w`, aus
  `content/promo/config.json`) angemeldet; das Tool startet Chrome bei Bedarf
  selbst und prüft die Kanal-ID. Die Markenkanal-Seite in Studio direkt öffnen
  (`/channel/<id>/videos/upload`) — das Profil steht sonst auf dem privaten
  Kanal „Tom Story".
- Große Dateien (> 50 MB) werden per CDP `DOM.setFileInputFiles` übergeben,
  weil Playwrights `setInputFiles` über CDP bei > 50 MB abbricht.
- Das Tool füllt Titel, Beschreibung, Zielgruppe „nicht für Kinder",
  erweiterte Einstellungen (Tags, keine bezahlte Werbung, KI-Kennzeichnung
  „Ja", Videosprache Deutsch), wartet Upload/Verarbeitung/Vorabprüfung ab,
  wählt die Sichtbarkeit und klickt „Veröffentlichen"/„Speichern".
- Danach verifiziert es per oEmbed und (mit `.secrets/youtube-oauth.json`)
  per YouTube Data API (`privacyStatus`/`processingStatus`) und schreibt
  `work/release.json`. Den finalen Link (Shorts-URL) und die oEmbed-/API-
  Bestätigung berichten.
- Existiert `work/release.json`, verweigert das Tool einen erneuten Upload
  (Schutz vor Duplikaten); `--force` nur, wenn wirklich ein neues Video
  hochgeladen werden soll.
- Warum nicht YouTube Data API? Der bestehende OAuth-Token hat nur
  `youtube.force-ssl`; `videos.insert` bräuchte `youtube.upload` und ein
  auditiertes Google-Cloud-Projekt (unverifizierte Projekte werden von
  YouTube auf „privat" gesperrt). Die Data API bleibt für Verifikation und Promo.
- **Post-Release (nach dem YouTube-Upload, automatisch):** Playlist,
  angepinnten Kommentar zur vorherigen Predigt und Shorts-Cover setzt
  `node ../../packages/platforms/tools/youtube-upload/post-release.mjs <id>` (Dry-Run mit `--dry-run`,
  npm: `npm run episode:postrelease -- <id>`). Pro Episode
  `episodes/<id>-<slug>/work/post-release.json` anlegen:

  ```json
  {
    "playlist": "Die Fibel",
    "pinnedComment": "<Hook-Zeile>\n<Pointe> 💪\nPredigt <id-1> (<Titel>): https://www.youtube.com/shorts/<videoId>",
    "cover": "episodes/<id>-<slug>/work/cover.jpg"
  }
  ```

  Alternativ `"coverAuto": 1|2|3` statt `"cover"`. Cover-Datei: 1080×1920
  JPEG/PNG, < 2 MB, aus einem gepickten Shot (z. B. per `sharp`:
  `.resize(1080,1920,{fit:'cover'}).jpeg({quality:86})`). Das Tool macht:
  1. **Playlist** über die YouTube Data API (`playlistItems.insert`, Scope
     `youtube.force-ssl`); Playlist wird per Name aufgelöst
     (`playlists.list?mine=true`). Die Kanal-Playlist heißt **„Die Fibel"**
     (Stand 2026-12-19; „Pumper Papst – Predigten" existiert nicht, auch wenn
     alte Upload-Sheets das behaupten).
  2. **Kommentar** über die Data API posten (`commentThreads.insert`, als
     Kanal) und in Studio anheften: `/video/<videoId>/comments` öffnen, den
     Standardfilter „Antwortstatus: Unbeantwortet" per „Entfernen"-Icon am Chip
     löschen (sonst sind beantwortete/eigene Kommentare unsichtbar), am
     `ytcp-comment` das „Aktionsmenü" (aria-label) öffnen → „Anpinnen". Die
     Data API kann Kommentare **nicht** anheften.
  3. **Shorts-Cover** im Desktop-Studio setzen — geht inzwischen dort (der alte
     Hinweis „nur im Handy" ist überholt): `/video/<videoId>/edit` →
     Thumbnail → „Datei hochladen" (verstecktes `input#file-loader[type=file]`
     per CDP `DOM.setFileInputFiles`, akzeptiert `image/jpeg,image/png`) oder
     „Aus Video auswählen" (Dialog „Wähle einen Frame aus deinem Video aus" mit
     3 automatischen Frames „Automatisch generiertes Thumbnail (n)") → „Fertig"
     → Seiten-Button „Speichern". Weitere Optionen dort: „KI-generiertes
     Thumbnail", „Vorschläge abrufen".
  Danach `comments:list` prüfen und Cover/Playlist/Kommentar im
  Abschlussbericht nennen. Das Tool verweigert nichts doppelt: Playlist-Eintrag
  und identischer Kommentar werden erkannt und übersprungen.
- Fallback ohne Automation: In YouTube Studio (Kanal Pumper Papst) manuell
  hochladen; `upload.md` als Copy-Paste-Vorlage nutzen.

**Instagram Reel (automatisch via Playwright, Standardweg):** Nutzt dasselbe
pumper-papst-Release-Profil wie YouTube (`--remote-debugging-port=9231`,
`%TEMP%\pumper-release-profile`), das als `@pumperpapst` eingeloggt sein muss.
Pro Episode:

1. Im `upload.md` den Abschnitt `## Instagram Reel` mit der Caption füllen
   (deutsch, Predigerstimme, Hashtags).
2. Dry-Run: `node ../../packages/platforms/tools/instagram-upload/upload.mjs <id> --dry-run` bzw.
   `npm run episode:instagram:web -- <id> --dry-run` und dem Menschen zeigen.
3. Bei G5-Trigger (einmal für YouTube, Instagram und TikTok, siehe oben):
   `npm run episode:instagram:web -- <id>`.

Das Tool öffnet den Instagram-Web-Composer, übergibt `final.mp4` per CDP,
setzt die Caption, aktiviert das **KI-Label**, lässt „Auf Facebook teilen" aus,
wartet auf die echte Bestätigung „Dein Reel wurde geteilt" (Transcoding dauert
ggf. Minuten — Seite nicht neu laden) und schreibt den Permalink in
`content/instagram/history.jsonl`. Doppel-Uploads werden verweigert
(`--force` nur bewusst). Setup/Details: `../../packages/platforms/tools/instagram-upload/README.md`.
Die API-Variante `episode:instagram` (Instagram Login + cloudflared) ist
weiterhin im Repo, passt aber nicht zur aktuellen Unified-Login-App
„PumperPapst Publisher" und ist nicht der Standardweg.

**TikTok (automatisch via Playwright):** Nutzt dasselbe pumper-papst-Release-Profil
wie YouTube/Instagram (`--remote-debugging-port=9231`, `%TEMP%\pumper-release-profile`),
das bei TikTok eingeloggt sein muss. Einmalig anmelden:

```bash
npm run episode:tiktok -- --login
```

Öffnet `https://www.tiktok.com/login` im CDP-Chrome (QR-Code mit der App,
„Weiter mit Google" oder E-Mail/Telefon) und wartet bis zu 10 Minuten auf die
Anmeldung. Danach pro Episode:

1. Im `upload.md` den Abschnitt `## TikTok` mit der Caption füllen (Fallback:
   `## Instagram Reel`), max. 2200 Zeichen.
2. Dry-Run: `npm run episode:tiktok -- <id> --dry-run` und dem Menschen zeigen.
3. Bei G5-Trigger (einmal für YouTube, Instagram und TikTok, siehe oben):
   `npm run episode:tiktok -- <id>`.

Das Tool übergibt `final.mp4` per CDP an TikTok Studio Web, wartet den Upload
ab, setzt die Caption, aktiviert die **KI-Kennzeichnung** („Mehr anzeigen" →
„KI-generierter Inhalt" → „Aktivieren"), klickt **Veröffentlichen**, löst den
Permalink auf, prüft oEmbed und schreibt `content/tiktok/history.jsonl`.
Doppel-Uploads werden verweigert (`--force` nur bewusst). Setup/Details:
`../../packages/platforms/tools/tiktok-upload/README.md`. Handle optional in
`content/tiktok/config.json` (`{ "account": "pumperpapst" }`).

**Kommentare auf eigenen Videos beantworten (YouTube):**

```bash
npm run comments:list
npm run comments:reply -- <commentId> "Antworttext"
```

`comments:list` zeigt alle Threads der eigenen YouTube-Videos mit `OPEN` /
`ANSWERED`; `comments:reply` antwortet auf einen Top-Level-Kommentar (verweigert
Kommentare auf fremden Kanälen). Antworten im trockenen Prediger-Ton aus
`docs/wiki/voice/`; keine Links, keine Eigenwerbung.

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
- Nach jeder Release-Runde und jedem menschlichen Feedback zur Produktion
  Lessons festhalten: geteiltes Wissen im Repo-Root unter `wiki/` (dort auch
  `wiki/log.md` ergänzen), kanalspezifisches im Kanal-Wiki `docs/wiki/`
  (`docs/wiki/log.md`); danach im Repo-Root `npm run wiki:check` ausführen
  (prüft alle Kanal-Wikis und `wiki/`; neue Konzepte `draft`, `verified` nur
  nach ausdrücklichem menschlichem „ok").
