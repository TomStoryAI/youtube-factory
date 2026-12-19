---
type: Workflow Rule
title: Ein Go für alle Plattformen
description: Ein einziges menschliches „go“/„release“ bei G5 gibt YouTube, Instagram und TikTok gemeinsam frei; der Skill lädt nacheinander hoch und berichtet Links für alle drei.
tags: [factory, release, workflow]
sources:
  - id: factory-skill
    resource: repo:.claude/skills/pumper-papst-factory/SKILL.md
  - id: tiktok-uploader
    resource: repo:tools/tiktok-upload/upload.mjs
  - id: tiktok-history
    resource: repo:content/tiktok/history.jsonl
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-16T15:32:09Z"
status: draft
---

# Ein Go für alle Plattformen

Vorgabe des Menschen vom 2026-12-16: „when i say go for upload i want links for
alle 3 sources."

## Regeln

- **Ein Trigger für alle drei:** „go", „release", „veröffentlichen" oder
  „hochladen" bei G5 lädt **YouTube, Instagram und TikTok** gemeinsam hoch.
  Nicht nach jeder Plattform nachfragen.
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

## Vorbereitung vor dem Trigger

- `upload.md` enthält gefüllte `## Instagram Reel`- und `## TikTok`-Captions
  (TikTok fällt sonst auf die Instagram-Caption zurück).
- `work/upload.json` für YouTube ist angelegt.
- Dry-Runs von Instagram und TikTok wurden gezeigt.
- CDP-Chrome (Port 9222) ist auf YouTube-Markenkanal, `@pumperpapst` auf
  Instagram und `@pumperpapst` auf TikTok eingeloggt.

Siehe auch [TikTok-Release](/factory/tiktok-release.md) und
[Factory-Lessons pflegen](/factory/lessons.md).
