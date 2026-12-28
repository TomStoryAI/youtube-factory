---
type: Workflow Rule
title: YouTube-Videos planen
description: Ein Video hochladen und zu fester Uhrzeit automatisch veröffentlichen lassen; Einstellung, Prüfung, Fallen.
tags: [factory, release, youtube, schedule]
sources:
  - id: feedback
    resource: chat:2026-12-24
  - id: tool
    resource: repo:packages/platforms/tools/youtube-upload/studio-schedule.mjs
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-24T08:15:00Z"
status: draft
---

# YouTube-Videos planen

Wunsch des Menschen: Folgen vorab hochladen und zu fester Uhrzeit starten lassen. Zuerst genutzt bei
Deep Build Lab 002 (24.12.2026, 13:00).

- **Einstellen:** in `work/upload.json` `"visibility": "scheduled"` und
  `"publishAt": "2026-12-25T19:00:00+01:00"`. Der Zeitversatz ist Pflicht: `+01:00` im Winter,
  `+02:00` im Sommer. Danach wie immer `npm run episode:release -- <id>`.
- **Vorlauf:** mindestens 30 Minuten, sonst bricht das Tool vor dem Upload ab.
- **Freigabe:** G5 gilt auch hier. Das „go“ muss Folge, Tag und Uhrzeit umfassen.
- **Schutz:** Das Tool liest Datum, Uhrzeit und Zeitzone aus Studio zurück und klickt nur, wenn alles
  stimmt. Sonst bleibt das Video als privater Entwurf in Studio.
- **Prüfen:** In der Studio-Liste steht „Geplant“ mit Datum. oEmbed kann nicht 200 liefern, weil das
  Video bis zum Start privat ist. Nach dem Start einmal oEmbed prüfen.
- **„NOT CONFIRMED“ mit „Ausstehend“:** Studio verarbeitet das Video noch. Nicht neu hochladen, sondern
  nach einer Minute die Studio-Liste erneut lesen; dann steht dort „Geplant“.
  Das Tool wartet seit 2026-12-27 selbst bis zu zwei Minuten darauf.
- **Hinweis der Vorabprüfung:** Nach dem Klick auf „Veröffentlichungszeitpunkt festlegen“ kann Studio
  „Die Vorabprüfung deiner Inhalte läuft noch“ mit „OK“ zeigen; erst nach OK erscheint die Bestätigung
  („Veröffentlichungszeitpunkt festgelegt …“). Das Tool klickt solche Hinweise („OK“, „Trotzdem
  veröffentlichen“) jetzt selbst weg (`dismissPrecheckNotice`); beobachtet bei Predigt 011 (24.12.2026).
- **Kanalwechsel macht das Upload-Tool seit 2026-12-27 selbst** (`switch.mjs`, Handle aus `channel.json`). Nach einem Wechsel lehnt
  Studio direkte Links zum neuen Kanal ab, bis einmal die Startseite `studio.youtube.com` offen war. Ist noch ein Upload-Fenster
  offen, bricht das Tool ab, statt es zu stören.
  Ein direkter Link auf ein Video (`/video/<id>/edit`) öffnet als zuletzt gewählter Kanal: zuerst die Seite des Kanals öffnen.
- **Sofort öffentlich:** `visibility: "public"` in `upload.json`; das Tool wartet, bis die Vorabprüfung wirklich fertig ist, und glaubt
  erst der öffentlichen Abfrage. Vorher meldete es einmal „veröffentlicht“, obwohl Studio noch nachfragte.
- **Geplantes sofort veröffentlichen:** `node ../../packages/platforms/tools/youtube-upload/go-live.mjs <Folge> …` im Kanalordner.
- **„Ähnliches Video“ setzen:** `link-short.mjs <langer Film> <Short> …`, ebenda. Nur öffentliche Videos stehen zur Wahl.
- **Upload-Grenze zählt wohl je Kanal:** Am 2026-12-28 meldete Last One Running nach zwei Uploads in 24 Stunden „Tägliches Upload-Limit
  erreicht“, Clanker Studio nahm kurz darauf weitere an. Studio bietet eine einmalige Bestätigung der Identität an, die das Limit anhebt;
  das kann nur der Mensch. Das Tool erkennt die Meldung und bricht sauber ab.
- **Geteiltes Chrome (Clanker Studio, Stupid What If):** Vor dem Start prüfen, ob ein anderer `upload.mjs`
  läuft; das Tool übernimmt sonst dessen Studio-Tab und bricht den Upload ab. Meldet Studio nach dem
  Kanalwechsel weiter „nicht berechtigt“, merkt sich der alte Tab den vorigen Kanal: neuen Tab über
  `studio.youtube.com` öffnen und den alten schließen.
- **Kein Knopf „Videos hochladen“:** Den großen Knopf zeigt Studio nur bei leerer Videoliste, sonst steht er im Menü
  „Erstellen“. Das Tool kennt beide Wege. Kommt keiner von beiden, ist das Chrome auf einem anderen Kanal: in
  `youtube.com/channel_switcher` umstellen.
- **Lange Videos:** Ein Film mit 8 Minuten und 0,9 GB ist erprobt (Clanker Studio 009, 27.12.2026), der Upload dauert
  rund 5 Minuten.
- **Tägliches Upload-Limit:** Bricht das Tool beim Feld für die Tags ab, unten im Studio-Dialog nachsehen.
  Steht dort „Tägliches Upload-Limit erreicht“, hilft nur Warten (24 Stunden) oder die einmalige Bestätigung
  der Identität („Überprüfung starten“). Die macht nur der Mensch. Beobachtet bei Clanker Studio 003
  (24.12.2026); nach der Bestätigung lief der Upload. Folgen deshalb nicht erst am Tag des Starts hochladen.
  Vermutung vom 26.12.2026: Das Limit zählt über alle Kanäle des Kontos. Ein neuer Kanal ohne Video war gesperrt, nachdem in
  24 Stunden zehn Videos auf anderen Kanälen hochgeladen wurden. Uploads deshalb über die Tage verteilen; eine Nummer
  bestätigt höchstens zwei Kanäle pro Jahr.
- **Fehler nach dem Klick:** Zuerst in Studio nachsehen. Der Klick kann trotzdem gewirkt haben, ein
  zweiter Upload wäre ein Duplikat.
- **Erst nach dem Start:** Kommentar schreiben und anpinnen. `post-release.mjs` bricht vorher ab. Auch das „Ähnliche
  Video“ eines Shorts geht erst dann: Studio bietet dort nur öffentliche Videos an.
- **Thumbnail schon vorher:** `post-release.mjs <id> --cover <bild> --skip-playlist --skip-comment` geht auch bei geplanten
  Videos und braucht keinen Token.
- **Der Computer darf aus sein:** Den Start übernimmt YouTube.
- **Zeit ändern:** in Studio beim Video unter „Sichtbarkeit“. Kein zweiter Upload.

Instagram: siehe [Instagram-Reels planen](/instagram-planen.md). TikTok: siehe [TikTok-Release](/tiktok-release.md).

Siehe auch [Ein Go für alle Plattformen](/multi-platform-release.md).
