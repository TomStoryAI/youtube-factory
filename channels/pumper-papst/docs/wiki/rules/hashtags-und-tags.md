---
type: Upload Rule
title: Keine religiösen Hashtags und Tags
description: Pumper Papst nutzt nur Gym-, Humor- und Marken-Hashtags/-Tags; keine religiösen oder bibelbezogenen Suchbegriffe, damit gläubige Zuschauer den Kanal nicht versehentlich finden.
tags: [rule, upload, hashtags, seo]
sources:
  - id: human-feedback-2026-12-21
    resource: chat:2026-12-21
  - id: channel-description
    resource: repo:channels/pumper-papst/content/channel/description.txt
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-21T11:55:00Z"
status: draft
---

# Keine religiösen Hashtags und Tags

Menschliches Feedback 2026-12-21 (Originalwortlaut): „gucken dass für
pumperpapst kein #predigt oder so kommt damit keine gläubigen menschen
versehentlich den kanal finden. Das ist gymhumor mit bible humor es sollen aber
keine tiefgläubigen katholiken hier reinfinden."

Pumper Papst ist Gym-Humor mit Bibel-Humor. Die Bibel bleibt Inhalt und Witz —
aber sie darf **nicht** als Hashtag oder Tag als Suchtür für gläubige Zuschauer
dienen.

## Regeln

- **Nur diese Hashtags/Tags:** Gym, Fitness, Bodybuilding, Humor, Comedy, Meme,
  Shorts, Workout, Krafttraining, Gains, Kreatin, Wheymen/Wheynachten,
  Episoden- und Charakter-Gags (z. B. Broses, Bresus, Bizepsar, Magerquark,
  Wheyrauch, Fitland, Paradym, Gainsmal), Marke (`#PumperPapst`).
  Standard-Set: `#PumperPapst #Bodybuilding #GymHumor #GymTok #FitnessHumor #Shorts`.
- **Verboten als Hashtag/Tag:** `#Predigt`, `#Predigten`, `#Bibel`,
  `#Bibelparodie`, `#Gott`, `#Jesus`, `#Christus`, `#Glaube`, `#Kirche`,
  `#ZehnGebote`/`#10Gebote`, `#Heilige`, `#Engel`, `#Weihnachten`,
  `#Weihnachtsgeschichte`, `#Jona`, `#Noah`, `#Moses` und alle ähnlichen
  religiösen oder bibelbezogenen Suchbegriffe — auf YouTube (Beschreibung +
  Tags-Feld), Instagram, TikTok und in der Kanalbeschreibung.
- **Inhalts-Text vs. Metadaten:** Die Serien-Marke „Predigt 00X", der Satz
  „Predigt 00X des Pumper Papstes." und die Bibel-Handlung im Titel/Beschreibungs-
  text bleiben (Stand 2026-12-21). Bereinigt werden Hashtags und das YouTube-
  Tags-Feld. Wenn auch Titel/Beschreibungstext ohne „Predigt"/Bibel-Begriffe
  sein sollen, ist das eine eigene menschliche Entscheidung.
- **Wo prüfen:** `episodes/<id>-<slug>/upload.md` (Description-Hashtags,
  Instagram/TikTok-Captions, Tags-Zeile), `work/upload.json` (`tags` und
  Beschreibungs-Hashtags), `content/channel/description.txt`, Promo-Caption-
  Vorlagen (`content/channel/promo-*.md`). Der Upload-Sheet-Template in
  `src/upload/sheet.ts` enthält den Hinweis als Kommentar.
- **Erste 3 YouTube-Hashtags** stehen über dem Titel — dort zuerst die
  sauberen Marken-/Gym-Hashtags (`#PumperPapst #Bodybuilding #GymHumor`).

## Umsetzung 2026-12-21

- Kanalbeschreibung (`content/channel/description.txt`): `#Bibelparodie #Predigt`
  entfernt. Die live auf YouTube gesetzte Kanalbeschreibung war zu diesem
  Zeitpunkt leer (Data API `channels.list` → `description: ""`), es gab dort
  also nichts zu ändern.
- YouTube-Videos 001–007 per Data API `videos.update?part=snippet` bereinigt:
  `#Bibelparodie`, `#KircheDesBizeps`, `#Jona`, `#Noah` aus den Beschreibungen
  und `Predigt`, `Bibelparodie`, `10/Zehn Gebote`, `Heilige Steine`,
  `Engelchen`, `Kirche des Bizeps`, `Jona und der Wal` aus den Tags entfernt,
  durch `GymTok`, `Fitness Humor`, `Meme`, `10 Kraftakte`, `Cardio`, `Workout`
  usw. ersetzt; Titel unverändert. Verifiziert per `videos.list`.
- Predigt 008: `upload.md`, `work/upload.json` und `script.md`-SEO-Notiz auf das
  saubere Set umgestellt; `upload.md`/`upload.json` sind befüllt (G5 offen).
- **Offen:** Die bereits veröffentlichten Instagram- und TikTok-Captions von
  001–007 tragen noch `#bibel` (003 zusätzlich `#zehngebote`, 006 `#predigt`,
  007 `#jona`); sie stehen als historischer Log in `content/instagram/history.jsonl`
  und `content/tiktok/history.jsonl`. Captions dort lassen sich nur manuell in
  der App bearbeiten (kein API-Endpunkt).
