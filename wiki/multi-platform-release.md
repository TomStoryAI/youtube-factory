---
type: Workflow Rule
title: Ein Go für alle Plattformen
description: Ein einziges menschliches „go“/„release“ bei G5 gibt YouTube, Instagram und TikTok gemeinsam frei; der Skill lädt nacheinander hoch und berichtet Links für alle drei.
tags: [factory, release, workflow]
sources:
  - id: factory-skill
    resource: repo:.claude/skills/pumper-papst-factory/SKILL.md
  - id: tiktok-uploader
    resource: repo:packages/platforms/tools/tiktok-upload/upload.mjs
  - id: tiktok-config
    resource: repo:channels/pumper-papst/content/tiktok/config.json
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-22T13:50:00Z"
status: draft
---

# Ein Go für alle Plattformen

Vorgabe des Menschen vom 2026-12-16: „when i say go for upload i want links for
alle 3 sources."

## Regeln

- **Ein Trigger für alle drei:** „go", „release", „veröffentlichen" oder
  „hochladen" bei G5 lädt **YouTube, Instagram und TikTok** gemeinsam hoch.
  Nicht nach jeder Plattform nachfragen.
- **720p auf Instagram ist kein Fehler im Upload.** Am 31.12.2026 geprüft: Auch eine Datei mit 32 MB landete auf einem kleinen Konto in 720p und 30 fps,
  Clanker Studio behält mit demselben Skript 1080p und 60 fps. Instagram gibt Konten mit mehr Aufrufen die bessere Qualität
  ([TechCrunch, 27.10.2024](https://techcrunch.com/2024/10/27/instagram-is-lowering-video-quality-for-unpopular-videos)). Kleinere Kopien helfen nicht.
- **Reihenfolge:** YouTube → Instagram → TikTok, jeweils bis zum Abschluss
  warten.
- **Abschlussbericht Pflicht:** Tabelle mit Plattform, Status und vollständigem
  Link für **alle drei** Quellen. Keine Plattform weglassen.
- **Fehler isolieren:** Fällt eine Plattform aus, Grund und Output-Tail
  notieren, die anderen trotzdem hochladen und am Ende Fehler samt
  Retry-Befehl nennen.
- **Links aus den Quellen:** YouTube aus
  `episodes/<id>-<slug>/work/release.json` (`url`), Instagram aus
  `content/instagram/history.jsonl`, TikTok aus `content/tiktok/history.jsonl`.
- **Später heißt: auf der Plattform planen, nie mit einem wartenden Programm auf dem Computer** (Mensch, 29.12.2026: „you can just
  schedule them in youtube"). YouTube: in `work/upload.json` `"visibility": "scheduled"` und `"publishAt"` mit Zeitzone, mindestens
  30 Minuten voraus. TikTok: `npm run episode:tiktok -- <id> --at <ISO-Zeit>`, Minuten in Fünferschritten. Instagram: nicht auf
  instagram.com, aber in der **Meta Business Suite** (`business.facebook.com/latest/reels_composer`, einmal „Weiter mit Instagram“ anmelden):
  Video, Text, „Weiter“ bis „Teilen“, „Planen“, Datum und Uhrzeit, „Plan“; danach die Liste „Geplant“ neu laden. Ein **KI-Label gibt es dort
  nicht**; es wird nach dem Erscheinen auf instagram.com über „…“ > „Bearbeiten“ nachgetragen. In der Bildunterschrift steht es von Anfang an.
- **Keine Doppel-Uploads:** Die Tools verweigern erneute Uploads; `--force`
  nur auf ausdrückliche Anweisung.

## Gelernte Fakten

- **YouTube (2026-12-17, Predigt 004):** Der Uploader meldete `[publish]
  confirmed`, aber der Studio-Dialog hing noch auf „Sichtbarkeit" mit „Als
  ‚Privat' gespeichert"; die Data API zeigte `privacyStatus: private`, oEmbed
  403. Lösung: im offenen Studio-Tab „Veröffentlichen" klicken und danach per
  API/oEmbed prüfen (public + oEmbed 200). Wichtig: Titel-/Tag-Änderungen, die
  per Data API gemacht wurden, während der Dialog noch offen war, werden beim
  Klick auf „Veröffentlichen" auf den alten Formularstand zurückgesetzt — Titel
  erst nach dem Veröffentlichen setzen (oder im Dialog selbst ändern).
  `videos.update?part=snippet` mit dem `youtube.force-ssl`-Token funktioniert
  für Titel/Tags, `videos.update?part=status` wurde nicht gebraucht.
- **YouTube (2026-12-18, Predigt 005):** `episode:release` meldete `[publish]
  confirmed` + Shorts-Link, aber die Data API zeigte `private`/`processing` und
  oEmbed 403. Grund: Nach dem Klick auf „Veröffentlichen" öffnete Studio den
  Vorabprüfungs-Dialog („Vorabprüfung läuft noch … Trotzdem veröffentlichen").
  Der Uploader klickt den nicht. Lösung: Studio-Tab offen lassen, per Playwright
  `Trotzdem veröffentlichen` klicken; danach erscheint „Video ist veröffentlicht"
  und die API meldet `public`/`processed`, oEmbed 200. Danach `release.json`
  mit `apiStatus`/`oembedTitle` aktualisieren und prüfen, bevor man „öffentlich"
  meldet. Instagram (235 s Wartezeit auf „Dein Reel wurde geteilt") und TikTok
  liefen normal durch; `comments:list` direkt danach: 0 offene Threads.

- **Dry-Run-Falle bei npm (2026-12-19, Predigt 006):** `npm run
  episode:instagram:web -- 006 --dry-run` bzw. `npm run episode:tiktok -- 006
  --dry-run` erreichen das Tool **nicht** als Dry-Run — npm schluckt
  `--dry-run` als eigenes Flag (im npm-Header fehlt es, der Upload startet
  echt). Für einen echten Dry-Run direkt aufrufen:
  `node tools/instagram-upload/upload.mjs 006 --dry-run` bzw.
  `node tools/tiktok-upload/upload.mjs 006 --dry-run`. Ist der Upload ohnehin
  freigegeben, ist der npm-Aufruf ein normaler Release (bei 006 wurden so
  Instagram und TikTok vor YouTube veröffentlicht — funktionierte, aber die
  Reihenfolge YouTube → Instagram → TikTok nur mit dem direkten Dry-Run
  einhalten).

- **Eigene Chrome-Instanz pro Claude-Session (2026-12-20, Predigt 007):**
  Mensch (Originalwortlaut): „es ist wichtig dass pro claude session nur eine
  chrome instanz aktiv ist, ansonsten klaut ihr euch das alle." und „speicher
  das für wissenswalter und hier ab dass das sich nie in die quere kommt."
  Ursache: pumper-papst und wissens-walter teilten sich Chrome auf Port 9222;
  die andere Session schaltete den aktiven YouTube-Kanal auf „Wissens-Walter"
  zurück, während der Pumper-Papst-Upload lief → Studio „Du bist nicht
  berechtigt" / Upload-Timeout durch wechselnde Kanalzustände. Regeln:
  - Vor dem Release prüfen, ob eine andere Session/Node-Prozess Port 9222
    benutzt; wenn ja, **eine eigene** Chrome-Instanz für diese Session mit
    eigenem Profil und eigenem Port starten (z. B. `--remote-debugging-port=9223
    --user-data-dir=%TEMP%\pumper-release-profile`) und die Tools per Env
    umlenken: `YT_CDP_PORT` (YouTube-Upload **und** post-release),
    `IG_CDP_PORT` (Instagram), `TT_CDP_PORT` (TikTok).
  - Ein frisches Profil ist nicht eingeloggt: YouTube/Google, Instagram und
    TikTok einmal von Hand anmelden lassen. Instagram zeigt im neuen Profil
    erst ein Meta-reCAPTCHA („Ich bin kein Roboter"), dann das Login.
  - Nach dem Google-Login im Kanalwechsler (`youtube.com/account` → „Kanäle
    hinzufügen oder verwalten") den aktiven Kanal auf **Pumper Papst** stellen;
    sonst liefert die Studio-URL `/channel/<id>/videos/upload` „Hoppla – Du
    bist nicht berechtigt" (die URL selbst bleibt gleich, der Tool-Check
    „channel page ready" reicht also nicht als Beweis).
  - Der Login-Check des Instagram-Tools ist schwach: Eine abgemeldete Session
    lädt das öffentliche Profil ohne Redirect und meldet trotzdem „logged in".
    Zuverlässig: `sessionid`-Cookie vorhanden bzw. der Sidebar-Eintrag
    „Neuer Beitrag / Erstellen" (`a[href="#"]`) sichtbar.
- **Eigenes pumper-papst-Release-Profil (2026-12-21, Predigt 008):** Der
  Release nutzt ein **eigenes, dauerhaftes Chrome-Profil** `%TEMP%\pumper-release-profile`
  auf **Port 9231** (eingeloggt: Google/Kanal Pumper Papst, `@pumperpapst` IG,
  `@pumperpapst` TikTok). Die Tools (`youtube-upload`, `instagram-upload`,
  `tiktok-upload`, `post-release`) defaulten jetzt auf `9231` + dieses Profil;
  `channel.json` führt `cdpPort: 9231` und `profileDir`. Port `9222` /
  `%TEMP%\gemini-cdp-profile` ist **nicht** mehr der Release-Port (dort sitzt
  inzwischen z. B. Wissens-Walter). Ein Profil kann nur **eine** Chrome-Instanz
  öffnen: hält ein stale Chrome aus einer beendeten Session das Profil
  (`Get-NetTCPConnection -State Listen -LocalPort 9231` leer, aber Chrome auf
  dem Profil), startet ein zweiter Chrome auf demselben `--user-data-dir`
  nicht mit neuem Port. Lösung: den stale Chrome (mit menschlichem OK) beenden
  und neu starten: `chrome.exe --remote-debugging-port=9231
  --user-data-dir="%TEMP%\pumper-release-profile"`. Lektion aus dem Vorfall:
  Release-Profile nicht an `9222`/Gemini hängen und keine fremden Chrome-Profile
  für den Release „ausleihen".

- **YouTube wieder als „Entwurf" gespeichert (2026-12-20, Predigt 007):**
  `episode:release` meldete `[publish] confirmed` und schrieb `release.json`,
  Studio zeigte das Short aber unter „Shorts" als **Entwurf** (API `private` /
  `processing`, oEmbed 403; auch nach 5 Minuten nicht public). Lösung: Video
  öffnen → „Entwurf bearbeiten" → dreimal „Weiter" (Details → Video-Elemente →
  Vorabprüfung → Sichtbarkeit) → „Öffentlich" wählen (Button wechselt von
  „Speichern" zu „Veröffentlichen") → „Veröffentlichen" → „Video ist
  veröffentlicht". Danach oEmbed 200 und API `public`/`processed`. Vor dem
  Post-Release immer oEmbed 200 prüfen; solange das Video privat/Entwurf ist,
  scheitert `post-release` bei `commentThreads.list` mit 403. `release.json`
  danach mit frischem `apiStatus`/`oembedTitle`/`oembedStatus`/`checkedAt`
  aktualisieren.

- **YouTube-Upload-Tool hängt auf verstecktem „Wird hochgeladen…" (2026-12-22,
  Predigt 009):** Das Video ist bereits vollständig hochgeladen (Fortschritt
  100 %, in Studio „Als ‚Privat' gespeichert", Videolink vorhanden), aber
  `youtube-upload/upload.mjs` wartet weiter, weil `ytcp-uploads-dialog.textContent`
  ein **unsichtbares** `<span>Wird hochgeladen…</span>` enthält und die
  Busy-Erkennung `/Wird hochgeladen|Wird geprüft/` auf `textContent` statt auf
  sichtbaren Text prüft. Dazu zeigt Studio „Die Verarbeitung des Videos dauert
  länger als erwartet. Bitte warten." — trotzdem sind Vorabprüfung (Urheberrecht
  + Community-Richtlinien „Keine Probleme gefunden") und Sichtbarkeit sofort
  weiterklickbar. **Nicht auf den 40-min-Timeout warten:** Tool-Prozess
  stoppen, im offenen Studio-Dialog `Weiter` (Video-Elemente) → `Weiter`
  (Vorabprüfung) → `Weiter` (Sichtbarkeit) → Radio `Öffentlich` →
  `Veröffentlichen` klicken; danach per oEmbed + Data API prüfen
  (`privacyStatus: public`, `uploadStatus: processed`,
  `processingStatus: succeeded`) und `work/release.json` schreiben, dann normal
  mit Instagram → TikTok → Post-Release weitermachen. Menschliches Feedback:
  „mach einfach trotzdem veröffentlichen. immer einfach weiter und los gehts."
  Fix im Tool (2026-12-23): Die Busy-Erkennung liest jetzt nur sichtbaren Text; der Upload
  von Deep Build Lab 001 lief damit ohne Hänger durch.
  Tritt auch bei Predigt 010 (2026-12-23) wieder auf: Progress 100 %, Schritt
  DETAILS, `Weiter` → Vorabprüfung → Sichtbarkeit (Öffentlich war vorausgewählt)
  → `Veröffentlichen`; danach lief das Tool selbst zu Ende und schrieb
  `release.json` (public/processed/succeeded).

## Vorbereitung vor dem Trigger

- `upload.md` enthält gefüllte `## Instagram Reel`- und `## TikTok`-Captions
  (TikTok fällt sonst auf die Instagram-Caption zurück).
- `work/upload.json` für YouTube ist angelegt.
- Dry-Runs von Instagram und TikTok wurden gezeigt.
- Die pumper-papst-Chrome-Instanz (`--user-data-dir="%TEMP%\pumper-release-profile"`,
  `--remote-debugging-port=9231`) läuft und ist auf den YouTube-Markenkanal
  Pumper Papst aktiv geschaltet, `@pumperpapst` auf Instagram und
  `@pumperpapst` auf TikTok eingeloggt. Port 9222 nicht mit einer anderen
  Claude-Session teilen. Ist Port 9231 von einem stale Chrome blockiert,
  siehe Lektion „Eigenes pumper-papst-Release-Profil".
- **Chrome-Fenster nach Gebrauch beenden (2026-12-23).** Mensch: „wichtig ist,
  dass für wissenswalter und für pumperpapst - sobald wir fertig mit den chrome
  fenstern sind beende sie auch!!" — Nach dem Release die eigene
  Release-Chrome-Instanz (`%TEMP%\pumper-release-profile`, Port 9231) und alle
  eigenen Gemini-Fenster schließen statt offen zu lassen; die Logins bleiben
  im Profil gespeichert und das nächste Tool startet Chrome bei Bedarf neu.
  Nur die eigenen Fenster beenden, keine fremden Sessions.

Siehe auch [TikTok-Release](/tiktok-release.md) und
[Factory-Lessons pflegen](/lessons.md).
