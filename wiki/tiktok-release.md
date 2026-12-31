---
type: Workflow Rule
title: TikTok-Release
description: Was beim automatischen TikTok-Upload über TikTok Studio Web zu beachten ist — Login per QR, Caption erst nach Upload-Ende, KI-Label, Posten und Verifikation.
tags: [factory, release, tiktok]
sources:
  - id: tiktok-uploader
    resource: repo:packages/platforms/tools/tiktok-upload/upload.mjs
  - id: tiktok-readme
    resource: repo:packages/platforms/tools/tiktok-upload/README.md
  - id: tiktok-schedule
    resource: repo:packages/platforms/tools/tiktok-upload/schedule.mjs
  - id: tiktok-config
    resource: repo:channels/pumper-papst/content/tiktok/config.json
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-25T19:24:03Z"
status: draft
---

# TikTok-Release

Konto: **@pumperpapst** („Pumper Papst", Bio „Keine Pose. Nur Hingabe. |
Bibelparodie. Bodybuilding. Predigten.", Profilbild
`content/channel/pumper-papst-profile.png`, öffentlich). Konfiguration in
`content/tiktok/config.json`, Publish-Log in `content/tiktok/history.jsonl`.

Clanker Studio (**@clankerstudio**) und Deep Build Lab (**@deepbuildlab**) sind seit 25.12.2026 auch auf TikTok.

## Vor jedem Upload (28.12.2026)

- **Freigabe:** Neue Clanker-Filme gehen immer auch auf TikTok (Mensch, 28.12.2026), andere Kanäle nur auf Ansage. Die Nutzungsbedingungen ändern sich am 14.01.2027; dann die neue Fassung samt
  „Zusatzbedingungen Deutschland“ lesen. Sicherer Weg bis dahin: von Hand in der App.
- **Inhaltsprüfung:** Solange „Überprüfung läuft“ dasteht, tut ein Klick auf „Veröffentlichen“ nichts. Das Tool wartet jetzt darauf. Danach
  steht der Film einige Minuten auf „Nur ich“ und „Inhalt wird überprüft“, bevor er öffentlich wird.

## Planen (seit 25.12.2026)

`node ../../packages/platforms/tools/tiktok-upload/upload.mjs 004 --at 2026-12-27T19:00:00+01:00` nutzt TikToks
eigenen „Zeitplan“. TikTok veröffentlicht selbst, der Computer darf aus sein.

- **Zeit:** nur 5-Minuten-Schritte; unser Tool verlangt 30 Minuten Vorlauf. Zeitversatz ist Pflicht.
- **Freigabe:** G5 gilt auch hier, für Folge, Tag und Uhrzeit.
- **Schutz:** Das Tool liest Datum, Uhrzeit, Zeitzone und den Knopf „Planen“ zurück und prüft danach die
  Studio-Liste. Stimmt etwas nicht, wird nichts gepostet.
- **Zeit-Rad:** Ein echter Mausklick verschiebt das Rad (20 wurde 23); das Tool klickt deshalb per DOM.
- **Pop-ups eines neuen Kontos:** Speichern geplanter Videos „Erlauben“, KI-Label „Aktivieren“, automatische
  Inhaltsprüfung „Abbrechen“, Cookies ablehnen. Bei unbekannten Pop-ups bricht das Tool mit deren Text ab.
- **Ändern:** in TikTok Studio unter „Beiträge“. Nicht erneut hochladen; `history.jsonl` sperrt Duplikate.

## Gelernte Fakten

- **0 Aufrufe (geprüft 30.12.2026):** Alle zehn Filme vom Abend des 25.12. (je fünf von Clanker Studio und Deep Build Lab) stehen auf „Alle“ und haben
  0 Aufrufe. Uploads ab dem 28.12. werden gezeigt, auch 010 von Deep Build Lab (31.12.): Konto und Tool sind in Ordnung. Ursache nicht bewiesen: neue Konten, zehn Uploads in etwa 15 Minuten, das Tool wartete noch nicht auf die
  Inhaltsprüfung. Deshalb: neue Konten langsam starten und nach einem Tag prüfen, ob überhaupt Aufrufe kommen.

- **Konto prüfen:** Das Tool fragt TikTok vor jedem Upload, wer angemeldet ist, und bricht ab, wenn es ein
  anderes Konto ist oder keines erkennbar ist. Anlass: Clanker war im Fenster von Deep Build Lab angemeldet.
- **Vertauschte Fenster:** `tiktok.chromeOf` in `channel.json` nennt den Kanal, in dessen Chrome das
  TikTok-Konto angemeldet ist. Clanker Studio und Deep Build Lab sind so getauscht.
- **QR-Anmeldung:** Dem Menschen nie Ports nennen, sondern das Konto groß auf die Seite schreiben.
- **Login-Tool nicht abbrechen:** Das beendet auch das Chrome-Fenster, das es gestartet hat, samt fremder Tabs.
- **Zwei Sessions in einem Fenster:** Der andere Tab kann den Fokus nehmen, dann bleibt die Beschreibung leer.
  Das Tool holt seinen Tab nach vorn und versucht es bis zu viermal.
- **Profilbild:** „Profil bearbeiten“, Datei wählen, „Anwenden“, „Speichern“. Das neue Bild erscheint erst nach etwa einer Minute; nicht gleich
  noch einmal hochladen (28.12.2026).
- **Profil:** Biografie höchstens 80 Zeichen; der Anzeigename ist nach einer Änderung 7 Tage gesperrt.

- **Web-Registrierung blockiert:** Nach dem Geburtsdatum verlangt TikTok
  „Fahre bitte aus Sicherheitsgründen bei der TikTok-App fort." Ein neues Konto
  muss in der App entstehen; auf Wunsch des Menschen wurde stattdessen das
  bestehende Konto umgewandelt.
- **Login im CDP-Chrome:** `npm run episode:tiktok -- --login` öffnet
  `https://www.tiktok.com/login` und klickt „QR-Code nutzen". Der QR-Code wird
  mit der TikTok-App auf dem Handy gescannt (aktives Konto in der App
  beachten). „Weiter mit Google" führt bei nicht verknüpftem Google-Konto in
  eine neue Registrierung.
- **Profil-Captcha:** Beim Öffnen der eigenen Profilseite kann ein Puzzle
  („Drag the puzzle piece into place") erscheinen. Das löst der Mensch einmal
  im Chrome; danach funktioniert „Profil bearbeiten".
- **Caption erst nach Upload-Ende:** TikTok Studio überschreibt die
  Beschreibung während des Uploads mit dem Dateinamen („final"); erst wenn
  „Hochgeladen" erscheint, bleibt die Caption stehen.
- **KI-Kennzeichnung:** Sitzt unter „Mehr anzeigen" → Zeile
  „KI-generierter Inhalt" → Schalter → Dialog „Aktivieren". Schieber
  anschließend auf `checked` prüfen.
- **Veröffentlichen:** Button `[data-e2e="post_video_button"]` braucht einen
  DOM-Klick; danach wechselt die URL auf `/tiktokstudio/content`.
- **Prüfstatus:** Direkt nach dem Posten steht „Inhalt wird überprüft" und
  „Nur ich"; nach kurzer Prüfung springt die Sichtbarkeit auf „Alle".
  oEmbed (200) bestätigt die öffentliche Verfügbarkeit.
- **Tool-Ende:** Der Uploader beendet sich nach `[done]` explizit, weil die
  offene CDP-Verbindung den Node-Prozess sonst am Leben hält.
- **Kommentare lesen:** Die öffentliche Web-API liefert Kommentare ohne Login:
  `GET https://www.tiktok.com/api/comment/list/?aweme_id=<videoId>&count=20&cursor=0&aid=1988`
  (Antworten: `/api/comment/list/reply/?aweme_id=<videoId>&comment_id=<cid>&count=20&cursor=0&aid=1988`).
  `aid=1988` ist Pflicht — ohne `aid` kommt `status_code: 5`. Antworten auf
  Antworten stehen in `reply_to_reply_id`; eigene Kommentare erkennt man an
  `user.unique_id`. Gesammelt in `src/stats/tiktok-comments.ts` für das
  Dashboard.
- **Kommentare beantworten:** Die offizielle API hat keine Kommentar-Endpunkte.
  Das Dashboard antwortet über die eingeloggte TikTok-Studio-Seite
  (`/tiktokstudio/comment`) per Playwright-CDP im selben Chrome-Profil wie der
  Uploader (`src/comments/tiktok-reply.ts`). `/api/comment/publish/` wird von
  TikToks eigenem Studio-JS signiert, deshalb läuft das Absenden über die
  Studio-Oberfläche (Antworten → Textfeld → Senden). TikTok-Kommentare sind auf
  150 Zeichen begrenzt.

## Ablauf pro Episode

```bash
npm run episode:tiktok -- <id> --dry-run
npm run episode:tiktok -- <id>
```

Das Tool wartet den Upload ab, setzt die Caption, aktiviert die
KI-Kennzeichnung, klickt „Veröffentlichen", löst den Permalink auf, prüft per
oEmbed und schreibt den `publish`-Record.

Siehe auch [Ein Go für alle Plattformen](/multi-platform-release.md).
