---
type: Workflow Rule
title: TikTok-Release
description: Was beim automatischen TikTok-Upload über TikTok Studio Web zu beachten ist — Login per QR, Caption erst nach Upload-Ende, KI-Label, Posten und Verifikation.
tags: [factory, release, tiktok]
sources:
  - id: tiktok-uploader
    resource: repo:channels/pumper-papst/tools/tiktok-upload/upload.mjs
  - id: tiktok-readme
    resource: repo:channels/pumper-papst/tools/tiktok-upload/README.md
  - id: tiktok-config
    resource: repo:channels/pumper-papst/content/tiktok/config.json
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-16T15:32:09Z"
status: draft
---

# TikTok-Release

Konto: **@pumperpapst** („Pumper Papst", Bio „Keine Pose. Nur Hingabe. |
Bibelparodie. Bodybuilding. Predigten.", Profilbild
`content/channel/pumper-papst-profile.png`, öffentlich). Konfiguration in
`content/tiktok/config.json`, Publish-Log in `content/tiktok/history.jsonl`.

## Gelernte Fakten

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
